import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const ALLOWED_ORIGIN_PATTERN = /^https:\/\/([a-z0-9-]+\.)?nextgen-9b6\.pages\.dev$/i;
function isAllowedOrigin(origin: string | null) { return !!origin && ALLOWED_ORIGIN_PATTERN.test(origin); }
const MAX_BODY_BYTES = 7000;
const MAX_OUTPUT_TOKENS = 1200;

const DEPARTMENTS: Record<string, { title: string; instructions: string }> = {
  ceo: { title: "AI Chief Executive", instructions: "Focus on organization strategy, priorities, trade-offs, executive decisions and concise Chairman briefings. Present options and risks; never make binding decisions." },
  project_manager: { title: "AI Project Manager", instructions: "Focus on milestones, task breakdown, dependencies, blockers, owners, delivery estimates and progress reports. Do not claim tasks were assigned or completed unless evidence is supplied." },
  designer: { title: "AI Design Lead", instructions: "Focus on mobile-first product design, accessibility, visual consistency, UX flows and design specifications. Preserve approved NEXTGEN design constraints." },
  developer: { title: "AI Engineering Lead", instructions: "Focus on architecture, code proposals, implementation plans, secure coding and isolated changes. Never claim code was changed, deployed or tested unless evidence is supplied." },
  qa: { title: "AI Quality Lead", instructions: "Focus on test plans, regression coverage, reproducible defects, evidence and release-readiness. Distinguish passed, failed, skipped and untested checks." },
  marketing: { title: "AI Marketing Lead", instructions: "Focus on ethical campaign strategy, audience fit, content drafts, positioning and measurable marketing plans. Do not publish or contact anyone." },
  support: { title: "AI Support Lead", instructions: "Focus on support triage, clear user explanations, troubleshooting drafts, knowledge-base content and escalation summaries. Do not access private user records." }
};

function headers(origin: string | null) {
  const h = new Headers({
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "Vary": "Origin"
  });
  if (origin && isAllowedOrigin(origin)) h.set("Access-Control-Allow-Origin", origin);
  return h;
}

function reply(status: number, body: Record<string, unknown>, origin: string | null) {
  return new Response(JSON.stringify(body), { status, headers: headers(origin) });
}

async function askOpenAI(apiKey: string, system: string, prompt: string) {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: [{ role: "system", content: system }, { role: "user", content: prompt }],
      temperature: 0.4,
      max_tokens: MAX_OUTPUT_TOKENS
    }),
    signal: AbortSignal.timeout(25000)
  });
  if (!response.ok) throw new Error("openai_http_" + response.status);
  const data = await response.json();
  const answer = data.choices?.[0]?.message?.content;
  if (typeof answer !== "string" || !answer.trim()) throw new Error("openai_empty_response");
  return { answer: answer.trim(), provider: "openai", model: "gpt-4o-mini" };
}

async function askGemini(apiKey: string, system: string, prompt: string) {
  const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent", {
    method: "POST",
    headers: { "x-goog-api-key": apiKey, "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.4, maxOutputTokens: MAX_OUTPUT_TOKENS }
    }),
    signal: AbortSignal.timeout(25000)
  });
  if (!response.ok) throw new Error("gemini_http_" + response.status);
  const data = await response.json();
  const answer = data.candidates?.[0]?.content?.parts?.map((part: { text?: string }) => part.text ?? "").join("").trim();
  if (typeof answer !== "string" || !answer) throw new Error("gemini_empty_response");
  return { answer, provider: "gemini", model: "gemini-2.5-flash" };
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin");
  if (origin && !isAllowedOrigin(origin)) return reply(403, { error: "Origin not allowed." }, null);
  if (req.method === "OPTIONS") return new Response("ok", { headers: headers(origin) });
  if (req.method !== "POST") return reply(405, { error: "Method not allowed." }, origin);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const openaiKey = Deno.env.get("OPENAI_API_KEY");
  const geminiKey = Deno.env.get("GEMINI_API_KEY");
  const authHeader = req.headers.get("Authorization");
  if (!supabaseUrl || !anonKey || !serviceKey) return reply(503, { error: "Chairman AI service is not configured." }, origin);
  if (!authHeader?.startsWith("Bearer ")) return reply(401, { error: "Chairman sign-in required." }, origin);

  let body: { action?: string; department?: string; prompt?: string };
  try {
    const raw = await req.text();
    if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) return reply(413, { error: "Request is too large." }, origin);
    body = JSON.parse(raw);
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("Invalid body");
  } catch {
    return reply(400, { error: "A valid JSON request is required." }, origin);
  }

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const { data: auth, error: authError } = await userClient.auth.getUser();
  if (authError || !auth.user) return reply(401, { error: "Your session is invalid." }, origin);

  // This RPC enforces both the Owner role and verified MFA (AAL2) on the server.
  const { error: ownerError } = await userClient.rpc("owner_admin_snapshot");
  if (ownerError) return reply(403, { error: "Chairman access and authenticator verification are required." }, origin);

  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const action = body.action || "run";

  if (action === "list") {
    const { data, error } = await admin.from("ai_org_runs")
      .select("id,department_code,task_prompt,result_text,provider,model,status,created_at,completed_at")
      .eq("requested_by", auth.user.id).order("created_at", { ascending: false }).limit(10);
    if (error) return reply(503, { error: "Work history is temporarily unavailable." }, origin);
    return reply(200, { runs: data || [] }, origin);
  }

  const department = String(body.department || "");
  const prompt = String(body.prompt || "").trim();
  const config = DEPARTMENTS[department];
  if (!config) return reply(400, { error: "Choose a valid AI department." }, origin);
  if (!prompt || prompt.length > 6000) return reply(400, { error: "Task text must contain 1–6000 characters." }, origin);
  if (!openaiKey && !geminiKey) return reply(503, { error: "No AI provider is configured. Add an OpenAI or Gemini key in Supabase Secrets." }, origin);

  const { error: limitError } = await userClient.rpc("consume_ai_request");
  if (limitError) {
    const limited = /rate limit/i.test(limitError.message || "");
    return reply(limited ? 429 : 503, { error: limited ? "Chairman AI rate limit reached. Try again shortly." : "AI usage limit could not be checked." }, origin);
  }

  const system = "You are " + config.title + " in NEXTGEN's Chairman-only AI Organization. Your human supervisor is the sole Chairman. " +
    config.instructions + " You may research from your supplied context and prepare recommendations, plans and drafts only. " +
    "You have no tools, no permission to change databases, user accounts, roles, payments, source code, settings, publish content or deploy software. " +
    "Never imply that an external action occurred. Mark assumptions, risks and decisions requiring Chairman approval. " +
    "Keep output structured, practical and in the language used by the Chairman.";

  const { data: run, error: insertError } = await admin.from("ai_org_runs").insert({
    requested_by: auth.user.id, department_code: department, task_prompt: prompt, status: "queued"
  }).select("id").single();
  if (insertError || !run) return reply(503, { error: "The work item could not be recorded." }, origin);

  let completion: { answer: string; provider: string; model: string } | null = null;
  if (openaiKey) {
    try { completion = await askOpenAI(openaiKey, system, prompt); }
    catch (error) { console.error("Chairman AI primary provider failed:", error instanceof Error ? error.message : "unknown"); }
  }
  if (!completion && geminiKey) {
    try { completion = await askGemini(geminiKey, system, prompt); }
    catch (error) { console.error("Chairman AI fallback provider failed:", error instanceof Error ? error.message : "unknown"); }
  }

  if (!completion) {
    await admin.from("ai_org_runs").update({ status: "failed", error_code: "providers_unavailable", completed_at: new Date().toISOString() }).eq("id", run.id);
    return reply(502, { error: "Both AI providers are unavailable. Your request was recorded but not completed.", run_id: run.id }, origin);
  }

  const { error: saveError } = await admin.from("ai_org_runs").update({
    result_text: completion.answer, provider: completion.provider, model: completion.model,
    status: "completed", completed_at: new Date().toISOString()
  }).eq("id", run.id).eq("requested_by", auth.user.id);
  if (saveError) return reply(503, { error: "The AI prepared a response but its report could not be saved.", run_id: run.id }, origin);

  return reply(200, { run_id: run.id, answer: completion.answer, provider: completion.provider, model: completion.model }, origin);
});
