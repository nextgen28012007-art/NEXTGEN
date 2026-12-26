import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://nextgen-9b6.pages.dev",
]);

function corsHeaders(origin: string | null) {
  const headers = new Headers({
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "Vary": "Origin",
  });
  if (origin && allowedOrigins.has(origin)) headers.set("Access-Control-Allow-Origin", origin);
  return headers;
}

function json(status: number, body: Record<string, unknown>, origin: string | null) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders(origin) });
}

type ChatMessage = { role: "user" | "assistant"; content: string };

// Match the chat composer limit while also bounding UTF-8 bytes and total provider context.
const MAX_MESSAGE_CHARS = 8000;
const MAX_MESSAGE_BYTES = 32_000;
const MAX_HISTORY_BYTES = 64_000;

// Read request data incrementally so oversized bodies are rejected before
// the entire payload is buffered in memory. Returns null when the byte cap is exceeded.
async function readBodyWithinLimit(req: Request, maxBytes: number): Promise<string | null> {
  if (!req.body) return "";
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel().catch(() => undefined);
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const body = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(body);
}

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
          content: "You are NEXTGEN AI, a helpful, accurate assistant. Respond in the language used by the user. Be clear and concise. Never claim to have performed actions you have not performed.",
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
          parts: [{ text: "You are NEXTGEN AI, a helpful, accurate assistant. Respond in the language used by the user. Be clear and concise. Never claim to have performed actions you have not performed." }],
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
  const origin = req.headers.get("Origin");
  if (origin && !allowedOrigins.has(origin)) {
    return new Response(JSON.stringify({ error: "Origin not allowed." }), {
      status: 403,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
        "Vary": "Origin",
      },
    });
  }
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(origin) });
  if (req.method !== "POST") return json(405, { error: "Method not allowed." }, origin);

  const authHeader = req.headers.get("Authorization");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const openaiKey = Deno.env.get("OPENAI_API_KEY");
  const geminiKey = Deno.env.get("GEMINI_API_KEY");

  if (!supabaseUrl || !anonKey) return json(500, { error: "AI service is not configured." }, origin);
  if (!authHeader?.startsWith("Bearer ")) return json(401, { error: "Sign-in required." }, origin);
  if (!openaiKey && !geminiKey) {
    return json(503, { error: "No AI provider key is configured." }, origin);
  }

  const supabase = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) return json(401, { error: "Your session is invalid. Please sign in again." }, origin);

  const contentType = req.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase();
  if (contentType !== "application/json") {
    return json(415, { error: "Content-Type must be application/json." }, origin);
  }

  const declaredLength = Number(req.headers.get("Content-Length") ?? "0");
  if (Number.isFinite(declaredLength) && declaredLength > 1024) {
    return json(413, { error: "Request body is too large." }, origin);
  }

  let body: { conversation_id?: string };
  try {
    const rawBody = await readBodyWithinLimit(req, 1024);
    if (rawBody === null) {
      return json(413, { error: "Request body is too large." }, origin);
    }
    const parsed: unknown = JSON.parse(rawBody);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return json(400, { error: "Invalid JSON request." }, origin);
    }
    body = parsed as { conversation_id?: string };
  } catch {
    return json(400, { error: "Invalid JSON request." }, origin);
  }

  const conversationId = body.conversation_id;
  if (typeof conversationId !== "string" || !/^[0-9a-f-]{36}$/i.test(conversationId)) {
    return json(400, { error: "A valid conversation_id is required." }, origin);
  }

  const { data: conversation, error: conversationError } = await supabase
    .from("ai_conversations")
    .select("id,title")
    .eq("id", conversationId)
    .eq("user_id", auth.user.id)
    .maybeSingle();
  if (conversationError || !conversation) return json(404, { error: "Conversation not found." }, origin);

  const { data: history, error: historyError } = await supabase
    .from("ai_messages")
    .select("role,content")
    .eq("conversation_id", conversationId)
    .eq("user_id", auth.user.id)
    .order("created_at", { ascending: false })
    .limit(12);
  if (historyError || !history?.length) return json(400, { error: "No chat message was found." }, origin);

  const messages = history.reverse().map((item) => ({
    role: item.role === "assistant" ? "assistant" as const : "user" as const,
    content: String(item.content ?? ""),
  }));
  const encoder = new TextEncoder();
  let historyBytes = 0;
  for (const message of messages) {
    const messageBytes = encoder.encode(message.content).byteLength;
    if (message.content.length > MAX_MESSAGE_CHARS || messageBytes > MAX_MESSAGE_BYTES) {
      return json(413, { error: "A saved chat message exceeds the allowed size. Remove or shorten that message and try again." }, origin);
    }
    historyBytes += messageBytes;
    if (historyBytes > MAX_HISTORY_BYTES) {
      return json(413, { error: "This conversation is too large to process. Start a new chat or shorten the conversation." }, origin);
    }
  }
  if (messages[messages.length - 1]?.role !== "user") {
    return json(409, { error: "The latest message is not awaiting an AI response." }, origin);
  }

  const { error: limitError } = await supabase.rpc("consume_ai_request");
  if (limitError) {
    const limited = /rate limit/i.test(limitError.message || "");
    return json(limited ? 429 : 503, {
      error: limited ? "AI rate limit reached. Try again in about one minute." : "AI security limit could not be checked. Please try again shortly.",
    }, origin);
  }

  let completion: { answer: string; model: string; provider: string } | null = null;
  let openaiFailure: unknown = null;

  if (openaiKey) {
    try {
      completion = await askOpenAI(openaiKey, messages);
    } catch (error) {
      openaiFailure = error;
      console.error("Primary OpenAI provider failed; checking Gemini fallback.");
    }
  }

  if (!completion && geminiKey) {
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
    }, origin);
  }

  const { error: saveError } = await supabase.from("ai_messages").insert({
    conversation_id: conversationId,
    user_id: auth.user.id,
    role: "assistant",
    content: completion.answer,
  });
  if (saveError) {
    console.error("Could not save AI response:", saveError.message);
    return json(500, { error: "The AI response could not be saved. Please reload the chat." }, origin);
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
  }, origin);
});
