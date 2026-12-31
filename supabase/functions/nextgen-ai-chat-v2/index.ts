import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { estimatePromptTokens, reserveTokens, settleTokens, releaseTokens } from "../_shared/ai-token-budget.ts";

const ALLOWED_ORIGINS = new Set(["https://nextgen-9b6.pages.dev"]);
const MAX_IMAGE_BYTES = 1024 * 1024;
const MAX_HISTORY_MESSAGES = 8;
const MAX_MESSAGE_CHARS = 8000;
const MAX_TOTAL_CONTEXT_CHARS = 12000;
const MAX_OUTPUT_TOKENS = 900;

function headers(origin: string | null) {
  const h = new Headers({
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "Vary": "Origin",
  });
  if (origin && ALLOWED_ORIGINS.has(origin)) h.set("Access-Control-Allow-Origin", origin);
  return h;
}

function reply(status: number, body: Record<string, unknown>, origin: string | null) {
  return new Response(JSON.stringify(body), { status, headers: headers(origin) });
}

function hasImageSignature(bytes: Uint8Array, mime: string) {
  if (mime === "image/jpeg") return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (mime === "image/png") return bytes.length >= 8 &&
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a;
  if (mime === "image/webp") return bytes.length >= 12 &&
    String.fromCharCode(...bytes.subarray(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.subarray(8, 12)) === "WEBP";
  return false;
}

function toBase64(bytes: Uint8Array) {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

type ChatMessage = { role: "user" | "assistant"; content: string };

async function callOpenAI(apiKey: string, messages: ChatMessage[], image: { mime: string; base64: string } | undefined, maxOutputTokens: number) {
  const mapped = messages.map((m, index) => {
    if (image && index === messages.length - 1 && m.role === "user") {
      return {
        role: m.role,
        content: [
          { type: "text", text: m.content || "Please inspect the attached image and respond to my request." },
          { type: "image_url", image_url: { url: `data:${image.mime};base64,${image.base64}`, detail: "low" } },
        ],
      };
    }
    return { role: m.role, content: m.content };
  });
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: "You are NEXTGEN AI, the platform-wide text assistant. Reply only with written text. Never generate audio, voice, or images. Users may provide text and existing images. Help with platform use, writing, business and design tasks. Do not claim to have performed actions you did not perform. Do not silently access private Education or Messages data." },
        ...mapped,
      ],
      temperature: 0.5,
      max_tokens: maxOutputTokens,
    }),
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error(`OpenAI provider returned ${response.status}`);
  const data = await response.json();
  const answer = data.choices?.[0]?.message?.content;
  if (typeof answer !== "string" || !answer.trim()) throw new Error("OpenAI returned an empty response");
  const inputTokens = Number(data.usage?.prompt_tokens ?? 0);
  const outputTokens = Number(data.usage?.completion_tokens ?? 0);
  const usageTokens = Number(data.usage?.total_tokens ?? (inputTokens + outputTokens));
  return { answer: answer.trim(), model: "gpt-4o-mini", provider: "openai", inputTokens, outputTokens, usageTokens };
}

async function callGemini(apiKey: string, messages: ChatMessage[], image: { mime: string; base64: string } | undefined, maxOutputTokens: number) {
  const contents = messages.map((m, index) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: image && index === messages.length - 1 && m.role === "user"
      ? [
          { text: m.content || "Please inspect the attached image and respond to my request." },
          { inlineData: { mimeType: image.mime, data: image.base64 } },
        ]
      : [{ text: m.content }],
  }));
  const response = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
    {
      method: "POST",
      headers: { "x-goog-api-key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: "You are NEXTGEN AI, the platform-wide text assistant. Reply only with written text. Never generate audio, voice, or images. Users may provide text and existing images. Help with platform use, writing, business and design tasks. Do not claim to have performed actions you did not perform. Do not silently access private Education or Messages data." }] },
        contents,
        generationConfig: { temperature: 0.5, maxOutputTokens },
      }),
      signal: AbortSignal.timeout(20000),
    },
  );
  if (!response.ok) throw new Error(`Gemini provider returned ${response.status}`);
  const data = await response.json();
  const answer = data.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("").trim();
  if (typeof answer !== "string" || !answer) throw new Error("Gemini returned an empty response");
  const inputTokens = Number(data.usageMetadata?.promptTokenCount ?? 0);
  const outputTokens = Number(data.usageMetadata?.candidatesTokenCount ?? 0);
  const usageTokens = Number(data.usageMetadata?.totalTokenCount ?? (inputTokens + outputTokens));
  return { answer, model: "gemini-2.5-flash", provider: "gemini", inputTokens, outputTokens, usageTokens };
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin");
  if (origin && !ALLOWED_ORIGINS.has(origin)) return reply(403, { error: "Origin not allowed." }, null);
  if (req.method === "OPTIONS") return new Response("ok", { headers: headers(origin) });
  if (req.method !== "POST") return reply(405, { error: "Method not allowed." }, origin);

  const authHeader = req.headers.get("Authorization");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const openaiKey = Deno.env.get("OPENAI_API_KEY");
  const geminiKey = Deno.env.get("GEMINI_API_KEY");
  if (!supabaseUrl || !anonKey) return reply(500, { error: "AI service is not configured." }, origin);
  if (!authHeader?.startsWith("Bearer ")) return reply(401, { error: "Sign-in required." }, origin);
  if (!openaiKey && !geminiKey) return reply(503, { error: "No AI provider is configured." }, origin);

  const supabase = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) return reply(401, { error: "Your session is invalid." }, origin);

  const declaredLength = Number(req.headers.get("Content-Length") ?? "0");
  if (Number.isFinite(declaredLength) && declaredLength > 512) return reply(413, { error: "Request body is too large." }, origin);
  let conversationId = "";
  try {
    const raw = await req.text();
    if (new TextEncoder().encode(raw).byteLength > 512) return reply(413, { error: "Request body is too large." }, origin);
    const body = JSON.parse(raw);
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("Invalid body");
    conversationId = String(body.conversation_id ?? "");
  } catch {
    return reply(400, { error: "A valid JSON body is required." }, origin);
  }
  if (!/^[0-9a-f-]{36}$/i.test(conversationId)) return reply(400, { error: "A valid conversation_id is required." }, origin);

  const { data: conversation, error: conversationError } = await supabase
    .from("ai_conversations").select("id").eq("id", conversationId).eq("user_id", auth.user.id).maybeSingle();
  if (conversationError || !conversation) return reply(404, { error: "Conversation not found." }, origin);

  const { data: history, error: historyError } = await supabase
    .from("ai_messages").select("id,role,content").eq("conversation_id", conversationId)
    .eq("user_id", auth.user.id).order("created_at", { ascending: false }).limit(MAX_HISTORY_MESSAGES);
  if (historyError || !history?.length) return reply(400, { error: "No chat message was found." }, origin);

  const latestRow = history[0]; // Query is newest-first; keep the attachment lookup on the latest user message.
  const chronologicalHistory = history.reverse();
  let remainingContext = MAX_TOTAL_CONTEXT_CHARS;
  const newestFirstMessages: ChatMessage[] = [...chronologicalHistory].reverse().map((item) => {
    const content = String(item.content ?? "").slice(0, MAX_MESSAGE_CHARS).slice(-remainingContext);
    remainingContext = Math.max(0, remainingContext - content.length);
    const role: ChatMessage["role"] = item.role === "assistant" ? "assistant" : "user";
    return { role, content };
  }).filter((item) => item.content.length > 0);
  const messages = newestFirstMessages.reverse();
  const latest = messages[messages.length - 1];
  if (latest.role !== "user") return reply(409, { error: "The latest message is not awaiting an AI response." }, origin);

  // latestRow was captured before reversing history into chronological order.
  const { data: attachment, error: attachmentError } = await supabase
    .from("ai_attachments").select("storage_path,mime_type,byte_size")
    .eq("message_id", latestRow.id).eq("conversation_id", conversationId)
    .eq("user_id", auth.user.id).eq("purpose", "nextgen_chat").maybeSingle();
  if (attachmentError) return reply(503, { error: "Image attachment could not be checked." }, origin);

  let image: { mime: string; base64: string } | undefined;
  if (attachment) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(attachment.mime_type) ||
        attachment.byte_size > MAX_IMAGE_BYTES ||
        !String(attachment.storage_path).startsWith(`${auth.user.id}/`)) {
      return reply(400, { error: "The attached image is not valid." }, origin);
    }
    const { data: file, error: fileError } = await supabase.storage.from("ai-inputs").download(attachment.storage_path);
    if (fileError || !file) return reply(404, { error: "The attached image is unavailable." }, origin);
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (bytes.byteLength === 0 || bytes.byteLength > MAX_IMAGE_BYTES) return reply(413, { error: "The image must be 1 MB or smaller." }, origin);
    if (!hasImageSignature(bytes, attachment.mime_type)) return reply(415, { error: "The uploaded file is not a valid image." }, origin);
    image = { mime: attachment.mime_type, base64: toBase64(bytes) };
  }

  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!serviceKey) return reply(503, { error: "AI token service is not configured." }, origin);
  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const estimatedInput = estimatePromptTokens(messages.map((m) => m.content).join("\n"), !!image);
  const reservationResult = await reserveTokens(admin, auth.user.id, estimatedInput, MAX_OUTPUT_TOKENS);
  if (!reservationResult.allowed) return reply(429, {
    error: "Your AI token balance is too low for this request. Tokens refill by 50 each hour, up to 1,200.",
    token_balance: reservationResult.balance, token_refill_per_hour: 50,
  }, origin);
  const reservation = reservationResult.reservation;

  const { error: limitError } = await supabase.rpc("consume_ai_request");
  if (limitError) {
    const limited = /rate limit/i.test(limitError.message || "");
    await releaseTokens(admin, auth.user.id, reservation);
    return reply(limited ? 429 : 503, {
      error: limited ? "AI rate limit reached. Try again in about one minute." : "AI usage limit could not be checked. Please try again shortly.",
    }, origin);
  }

  let completion: { answer: string; model: string; provider: string; inputTokens: number; outputTokens: number; usageTokens: number } | null = null;
  if (openaiKey) {
    try { completion = await callOpenAI(openaiKey, messages, image, reservationResult.outputTokens); }
    catch (error) { console.error("Primary AI provider failed:", error instanceof Error ? error.message : "unknown error"); }
  }
  if (!completion && geminiKey) {
    try { completion = await callGemini(geminiKey, messages, image, reservationResult.outputTokens); }
    catch (error) { console.error("Fallback AI provider failed:", error instanceof Error ? error.message : "unknown error"); }
  }
  if (!completion) {
    await releaseTokens(admin, auth.user.id, reservation);
    return reply(502, { error: "AI providers are temporarily unavailable. Please try again shortly." }, origin);
  }

  let tokenBalance: number;
  try { tokenBalance = await settleTokens(admin, auth.user.id, reservation, completion.usageTokens || reservation.reservedTokens); }
  catch (error) {
    console.error("AI token settlement failed:", error instanceof Error ? error.message : "unknown error");
    return reply(503, { error: "AI response was generated but token accounting needs a retry. Please check your balance before sending again." }, origin);
  }

  const { error: saveError } = await supabase.from("ai_messages").insert({
    conversation_id: conversationId, user_id: auth.user.id, role: "assistant", content: completion.answer,
  });
  if (saveError) {
    console.error("AI response persistence failed:", saveError.message);
    return reply(500, { error: "The AI response could not be saved. Please reload the chat." }, origin);
  }
  await supabase.from("ai_conversations").update({ updated_at: new Date().toISOString() })
    .eq("id", conversationId).eq("user_id", auth.user.id);

  return reply(200, { answer: completion.answer, model: completion.model, provider: completion.provider, input_tokens: completion.inputTokens, output_tokens: completion.outputTokens, tokens_used: completion.usageTokens || reservation.reservedTokens, token_balance: tokenBalance, token_refill_per_hour: 50, token_max_balance: 1200 }, origin);
});
