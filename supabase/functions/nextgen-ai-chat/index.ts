import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.120.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

function json(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

type ChatMessage = { role: "user" | "assistant"; content: string };

const SYSTEM_PROMPT =
  "You are NEXTGEN AI, a helpful, accurate assistant. Respond in the language used by the user. Be clear and concise. Never claim to have performed actions you have not performed. Keep responses age-appropriate and non-graphic. Do not provide instructions for self-harm, violence, dangerous substances, or sexual content involving minors. Protect personal information and encourage a trusted adult or qualified professional when a situation needs real-world help.";

async function askOpenAI(apiKey: string, messages: ChatMessage[]) {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: SYSTEM_PROMPT,
        },
        ...messages,
      ],
      temperature: 0.7,
      max_tokens: 1200,
    }),
    signal: AbortSignal.timeout(25000),
  });

  if (!response.ok) {
    const detail = await response.text();
    console.error("OpenAI request failed:", response.status, detail.slice(0, 400));
    throw new Error(`OpenAI provider returned ${response.status}`);
  }

  const result = await response.json();
  const answer = result.choices?.[0]?.message?.content;
  if (typeof answer !== "string" || !answer.trim()) {
    throw new Error("OpenAI returned an empty response");
  }
  return { answer: answer.trim(), model: "gpt-4o-mini", provider: "openai" };
}

async function askGemini(apiKey: string, messages: ChatMessage[]) {
  const contents = messages.map((message) => ({
    role: message.role === "assistant" ? "model" : "user",
    parts: [{ text: message.content }],
  }));

  const response = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
    {
      method: "POST",
      headers: { "x-goog-api-key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: SYSTEM_PROMPT }],
        },
        contents,
        generationConfig: { temperature: 0.7, maxOutputTokens: 1200 },
      }),
      signal: AbortSignal.timeout(25000),
    },
  );

  if (!response.ok) {
    const detail = await response.text();
    console.error("Gemini request failed:", response.status, detail.slice(0, 400));
    throw new Error(`Gemini provider returned ${response.status}`);
  }

  const result = await response.json();
  const answer = result.candidates?.[0]?.content?.parts
    ?.map((part: { text?: string }) => part.text ?? "")
    .join("")
    .trim();
  if (typeof answer !== "string" || !answer) {
    throw new Error("Gemini returned an empty response");
  }
  return { answer, model: "gemini-2.5-flash", provider: "gemini" };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json(405, { error: "Method not allowed." });

  const authHeader = req.headers.get("Authorization");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const openaiKey = Deno.env.get("OPENAI_API_KEY");
  const geminiKey = Deno.env.get("GEMINI_API_KEY");

  if (!supabaseUrl || !anonKey) return json(500, { error: "AI service is not configured." });
  if (!authHeader?.startsWith("Bearer ")) return json(401, { error: "Sign-in required." });
  const supabase = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) return json(401, { error: "Your session is invalid. Please sign in again." });

  let body: { conversation_id?: string; allow_gemini_fallback?: boolean };
  try {
    body = await req.json();
  } catch {
    return json(400, { error: "Invalid JSON request." });
  }

  if (!body || typeof body !== "object") return json(400, { error: "Invalid request body." });
  if (body.allow_gemini_fallback !== undefined && typeof body.allow_gemini_fallback !== "boolean") {
    return json(400, { error: "allow_gemini_fallback must be true or false." });
  }
  const allowGeminiFallback = body.allow_gemini_fallback === true;
  const conversationId = body.conversation_id;
  if (typeof conversationId !== "string" || !/^[0-9a-f-]{36}$/i.test(conversationId)) {
    return json(400, { error: "A valid conversation_id is required." });
  }

  const { data: conversation, error: conversationError } = await supabase
    .from("ai_conversations")
    .select("id,title")
    .eq("id", conversationId)
    .eq("user_id", auth.user.id)
    .maybeSingle();
  if (conversationError || !conversation) return json(404, { error: "Conversation not found." });

  const { data: history, error: historyError } = await supabase
    .from("ai_messages")
    .select("role,content")
    .eq("conversation_id", conversationId)
    .eq("user_id", auth.user.id)
    .order("created_at", { ascending: false })
    .limit(12);
  if (historyError || !history?.length) return json(400, { error: "No chat message was found." });

  const messages = history.reverse().map((item) => ({
    role: item.role === "assistant" ? "assistant" as const : "user" as const,
    content: String(item.content ?? ""),
  })).filter((item) => item.content.trim().length > 0);

  while (messages.length && messages[0].role !== "user") messages.shift();
  if (messages[messages.length - 1]?.role !== "user") {
    return json(409, { error: "The latest message is not awaiting an AI response." });
  }
  if (messages[messages.length - 1].content.length > 8000) {
    return json(413, { error: "Messages are limited to 8,000 characters." });
  }

  let totalChars = messages.reduce((sum, item) => sum + item.content.length, 0);
  while (messages.length > 1 && totalChars > 24000) {
    const removed = messages.shift();
    totalChars -= removed?.content.length ?? 0;
    while (messages.length && messages[0].role !== "user") {
      const leading = messages.shift();
      totalChars -= leading?.content.length ?? 0;
    }
  }

  if (!openaiKey && !geminiKey) {
    return json(503, { error: "AI service is not ready yet. Provider configuration is required." });
  }
  if (!openaiKey && geminiKey && !allowGeminiFallback) {
    return json(200, {
      fallback_approval_required: true,
      error: "ChatGPT is not configured. Gemini can answer this message only after you approve it below.",
    });
  }

  const { error: limitError } = await supabase.rpc("consume_ai_request");
  if (limitError) {
    if (limitError.code === "P0001" || /rate limit/i.test(limitError.message || "")) {
      return json(429, { error: "You have reached the AI request limit. Please wait about one minute and try again." });
    }
    console.error("Could not verify AI request limit:", limitError.message);
    return json(503, { error: "AI service is temporarily unavailable. Please try again shortly." });
  }

  let completion: { answer: string; model: string; provider: string } | null = null;
  let openaiFailure: unknown = null;

  if (openaiKey) {
    try {
      completion = await askOpenAI(openaiKey, messages);
    } catch (error) {
      openaiFailure = error;
      console.error("Primary OpenAI provider failed; checking whether Gemini fallback is approved.");
    }
  }

  if (!completion && geminiKey && !allowGeminiFallback) {
    return json(200, {
      fallback_approval_required: true,
      error: "ChatGPT could not complete this request. Approve Gemini below and send again if you want to use it.",
    });
  }

  if (!completion && geminiKey && allowGeminiFallback) {
    try {
      completion = await askGemini(geminiKey, messages);
    } catch (error) {
      console.error("Gemini fallback failed:", error);
    }
  }

  if (!completion) {
    return json(502, {
      error: openaiFailure
        ? "AI providers are temporarily unavailable. Please try again shortly."
        : "The AI provider could not complete this request. Please try again shortly.",
    });
  }

  const { error: saveError } = await supabase.from("ai_messages").insert({
    conversation_id: conversationId,
    user_id: auth.user.id,
    role: "assistant",
    content: completion.answer,
  });
  if (saveError) {
    console.error("Could not save AI response:", saveError.message);
    return json(500, { error: "The AI answered, but saving the response failed. Please reload the chat." });
  }

  const { error: updateError } = await supabase
    .from("ai_conversations")
    .update({ updated_at: new Date().toISOString() })
    .eq("id", conversationId)
    .eq("user_id", auth.user.id);
  if (updateError) console.error("Could not update conversation timestamp:", updateError.message);

  return json(200, {
    answer: completion.answer,
    model: completion.model,
    provider: completion.provider,
  });
});
