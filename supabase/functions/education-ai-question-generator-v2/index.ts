import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { calculateAiCreditCharge, reserveCredits, settleCredits, refundCredits } from "../_shared/ai-token-budget.ts";

const ALLOWED_ORIGINS = new Set(["https://nextgen-9b6.pages.dev"]);
const MAX_IMAGE_BYTES = 1024 * 1024;
const MAX_QUESTIONS = 10;

function respond(status: number, body: Record<string, unknown>, origin: string | null) {
  const h = new Headers({
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  });
  if (origin && ALLOWED_ORIGINS.has(origin)) h.set("Access-Control-Allow-Origin", origin);
  return new Response(JSON.stringify(body), { status, headers: h });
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
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin");
  if (origin && !ALLOWED_ORIGINS.has(origin)) return respond(403, { error: "Origin not allowed." }, null);
  if (req.method === "OPTIONS") {
    const preflight = new Headers({ "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Vary": "Origin" });
    if (origin && ALLOWED_ORIGINS.has(origin)) preflight.set("Access-Control-Allow-Origin", origin);
    return new Response("ok", { headers: preflight });
  }
  if (req.method !== "POST") return respond(405, { error: "Method not allowed." }, origin);

  const authorization = req.headers.get("Authorization");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const apiKey = Deno.env.get("OPENAI_API_KEY");
  if (!authorization?.startsWith("Bearer ") || !supabaseUrl || !anonKey) return respond(401, { error: "A valid NEXTGEN sign-in is required." }, origin);
  if (!apiKey) return respond(503, { error: "Education AI provider is not configured." }, origin);

  const supabase = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) return respond(401, { error: "Your session is invalid." }, origin);

  const declaredLength = Number(req.headers.get("Content-Length") ?? "0");
  if (Number.isFinite(declaredLength) && declaredLength > 2048) return respond(413, { error: "Request body is too large." }, origin);
  let input: Record<string, unknown>;
  try {
    const raw = await req.text();
    if (new TextEncoder().encode(raw).byteLength > 2048) return respond(413, { error: "Request body is too large." }, origin);
    input = JSON.parse(raw);
    if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Invalid JSON");
  } catch { return respond(400, { error: "A valid JSON request is required." }, origin); }

  const topic = String(input.topic ?? "").trim();
  const subject = String(input.subject ?? "").trim();
  const track = String(input.track ?? "").trim();
  const level = String(input.level ?? "").trim();
  const difficulty = String(input.difficulty ?? "mixed");
  const count = Number(input.count ?? 5);
  const rawImageIds = Array.isArray(input.image_attachment_ids) ? input.image_attachment_ids : (input.image_attachment_id ? [input.image_attachment_id] : []);
  const imageIds = rawImageIds.map((value) => String(value));
  if (imageIds.length > 4 || imageIds.some((id) => !/^[0-9a-f-]{36}$/i.test(id))) {
    return respond(400, { error: "Choose no more than four valid images." }, origin);
  }
  if (topic.length < 3 || topic.length > 240 || subject.length < 2 || subject.length > 100 ||
      !["school", "college", "polytechnic", "university", "skills", "courses"].includes(track) ||
      level.length > 80 || !Number.isInteger(count) || count < 1 || count > MAX_QUESTIONS ||
      !["easy", "medium", "hard", "mixed"].includes(difficulty)) {
    return respond(400, { error: "Check topic, subject, track, level, difficulty and question count (1–10)." }, origin);
  }

  const images: { mime: string; base64: string }[] = [];
  const imagePaths: string[] = [];
  if (imageIds.length) {
    const { data: attachments, error } = await supabase.from("ai_attachments")
      .select("id,storage_path,mime_type,byte_size")
      .in("id", imageIds).eq("user_id", auth.user.id).eq("purpose", "education_question_generation");
    if (error || !attachments || attachments.length !== imageIds.length) {
      return respond(404, { error: "One or more uploaded Education images were not found." }, origin);
    }
    for (const attachment of attachments) {
      if (attachment.byte_size > MAX_IMAGE_BYTES || !["image/jpeg", "image/png", "image/webp"].includes(attachment.mime_type) ||
          !String(attachment.storage_path).startsWith(`${auth.user.id}/`)) {
        return respond(404, { error: "An uploaded Education image is invalid." }, origin);
      }
      const { data: file, error: fileError } = await supabase.storage.from("ai-inputs").download(attachment.storage_path);
      if (fileError || !file) return respond(404, { error: "An uploaded image is unavailable." }, origin);
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (bytes.byteLength === 0 || bytes.byteLength > MAX_IMAGE_BYTES) return respond(413, { error: "Each image must be 1 MB or smaller." }, origin);
      if (!hasImageSignature(bytes, attachment.mime_type)) return respond(415, { error: "An uploaded file is not a valid image." }, origin);
      images.push({ mime: attachment.mime_type, base64: toBase64(bytes) });
      imagePaths.push(attachment.storage_path);
    }
  }

  const system = [
    "Generate original educational multiple-choice practice questions only.",
    "If an uploaded image is supplied, use it only as source material for creating new practice questions.",
    "Do not tutor, explain lessons, solve a learner's question, answer an exam question, or provide explanations/rationales.",
    "Do not transcribe long copyrighted text. Use only brief facts needed to create original questions.",
    "Return JSON only with an array named questions.",
    "Each question must have prompt, options (exactly four short strings), and correct_option (zero-based integer 0..3).",
    "Do not include explanations, citations, or source passages. Exactly one option must be correct.",
  ].join(" ");

  const userText = JSON.stringify({ track, subject, level, topic, difficulty, count });
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!serviceKey) return respond(503, { error: "AI token service is not configured." }, origin);
  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const outputBudget = Math.min(700, 100 + count * 60);
  const creditCharge = calculateAiCreditCharge(images.length);
  const reservationResult = await reserveCredits(admin, auth.user.id, creditCharge);
  if (!reservationResult.allowed) return respond(429, {
    error: `Not enough AI credits. This request requires ${creditCharge} credits. Credits refill by 50 per hour, up to 1,200.`,
    token_balance: reservationResult.balance, token_refill_per_hour: 50,
  }, origin);
  const reservation = reservationResult.reservation;

  const { error: limitError } = await supabase.rpc("consume_ai_request");
  if (limitError) {
    await refundCredits(admin, auth.user.id, reservation);
    const limited = /rate limit/i.test(limitError.message || "");
    return respond(limited ? 429 : 503, { error: limited ? "AI rate limit reached. Try again in about one minute." : "AI usage limit could not be checked." }, origin);
  }

  const content: unknown[] = [{ type: "text", text: userText }];
  for (const image of images) content.push({ type: "image_url", image_url: { url: `data:${image.mime};base64,${image.base64}`, detail: "low" } });

  let providerResponse: Response;
  try {
    providerResponse = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: Deno.env.get("OPENAI_MODEL") || "gpt-4o-mini",
        temperature: 0.35,
        max_tokens: outputBudget,
        response_format: { type: "json_object" },
        messages: [{ role: "system", content: system }, { role: "user", content }],
      }),
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    await refundCredits(admin, auth.user.id, reservation);
    return respond(502, { error: "Education AI provider could not be reached. Try again later." }, origin);
  }
  if (!providerResponse.ok) {
    await refundCredits(admin, auth.user.id, reservation);
    return respond(502, { error: "Education AI provider rejected the request. Check provider configuration and usage limits." }, origin);
  }

  let providerData: Record<string, any>;
  try { providerData = await providerResponse.json(); }
  catch {
    await refundCredits(admin, auth.user.id, reservation);
    return respond(502, { error: "Education AI returned an unreadable response." }, origin);
  }
  const inputTokens = Number(providerData.usage?.prompt_tokens ?? 0);
  const outputTokens = Number(providerData.usage?.completion_tokens ?? 0);
  const providerUsage = Number(providerData.usage?.total_tokens ?? (inputTokens + outputTokens));
  let parsed: { questions?: unknown };
  try { parsed = JSON.parse(providerData.choices?.[0]?.message?.content || "{}"); }
  catch { await refundCredits(admin, auth.user.id, reservation); return respond(502, { error: "Education AI returned invalid structured output." }, origin); }
  if (!Array.isArray(parsed.questions) || parsed.questions.length !== count) { await refundCredits(admin, auth.user.id, reservation); return respond(502, { error: "Education AI did not return the requested number of questions." }, origin); }

  const questions = [];
  for (const raw of parsed.questions) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      await refundCredits(admin, auth.user.id, reservation);
      return respond(502, { error: "Education AI returned a question that did not pass validation." }, origin);
    }
    const q = raw as Record<string, unknown>;
    const prompt = String(q.prompt ?? "").trim();
    const options = q.options;
    const correct = Number(q.correct_option);
    if (prompt.length < 5 || prompt.length > 1200 || !Array.isArray(options) || options.length !== 4 ||
        options.some((v) => typeof v !== "string" || !v.trim() || v.length > 240) ||
        !Number.isInteger(correct) || correct < 0 || correct > 3) {
      await refundCredits(admin, auth.user.id, reservation);
      return respond(502, { error: "Education AI returned a question that did not pass validation." }, origin);
    }
    questions.push({ prompt, options: options.map((v: string) => v.trim()), correct_option: correct });
  }

  let tokenBalance: number;
  try { tokenBalance = await settleCredits(admin, auth.user.id, reservation, providerUsage || 0); }
  catch (error) {
    console.error("Education AI token settlement failed:", error instanceof Error ? error.message : "unknown error");
    return respond(503, { error: "Education AI completed generation but token accounting needs a retry. Check your balance before retrying." }, origin);
  }

  if (imagePaths.length) {
    const { error: removeError } = await supabase.storage.from("ai-inputs").remove(imagePaths);
    if (!removeError) await supabase.from("ai_attachments").delete().in("id", imageIds).eq("user_id", auth.user.id);
    else console.error("Could not remove temporary Education AI images.");
  }
  return respond(200, { questions, generated_count: questions.length, modality: "text-and-image-input; text-output-only", input_tokens: inputTokens, output_tokens: outputTokens, credits_charged: reservation.reservedCredits, provider_tokens_used: providerUsage, token_balance: tokenBalance, token_unit: "credits", token_refill_per_hour: 50, token_max_balance: 1200 }, origin);
});
