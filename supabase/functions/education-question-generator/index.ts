import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

function reply(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: cors });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply(405, { error: "Method not allowed" });

  const authorization = req.headers.get("Authorization");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const apiKey = Deno.env.get("OPENAI_API_KEY");
  if (!authorization || !supabaseUrl || !anonKey) return reply(401, { error: "Authentication is required." });
  if (!apiKey) return reply(503, { error: "Education AI provider is not configured. Add the OPENAI_API_KEY secret before deployment." });

  const supabase = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) return reply(401, { error: "A valid NEXTGEN session is required." });

  let input: Record<string, unknown>;
  try { input = await req.json(); } catch { return reply(400, { error: "A JSON request body is required." }); }
  const topic = String(input.topic ?? "").trim();
  const subject = String(input.subject ?? "").trim();
  const track = String(input.track ?? "").trim();
  const level = String(input.level ?? "").trim();
  const difficulty = String(input.difficulty ?? "mixed");
  const count = Number(input.count ?? 5);
  if (topic.length < 3 || topic.length > 240 || subject.length < 2 || subject.length > 100 ||
      !["school", "college", "polytechnic", "university", "skills", "courses"].includes(track) ||
      level.length > 80 || !Number.isInteger(count) || count < 1 || count > 20 ||
      !["easy", "medium", "hard", "mixed"].includes(difficulty)) {
    return reply(400, { error: "Check topic, subject, track, level, difficulty and question count (1–20)." });
  }

  const system = [
    "You generate original educational multiple-choice practice questions only.",
    "Do not tutor, explain lessons, solve user-supplied mathematics, answer an exam question, or provide explanations.",
    "Create new questions from the topic supplied by the authenticated learner.",
    "Return JSON only with an array named questions.",
    "Each question must have prompt, options (exactly four short strings), and correct_option (zero-based integer 0..3).",
    "Do not include explanations, answer rationales, citations, copyrighted passages, or source text.",
    "Ensure there is exactly one unambiguously correct option per question.",
  ].join(" ");

  const userPrompt = JSON.stringify({ track, subject, level, topic, difficulty, count });
  let providerResponse: Response;
  try {
    providerResponse = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Authorization": "Bearer " + apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: Deno.env.get("OPENAI_MODEL") || "gpt-4o-mini",
        temperature: 0.4,
        response_format: { type: "json_object" },
        messages: [{ role: "system", content: system }, { role: "user", content: userPrompt }],
      }),
    });
  } catch {
    return reply(502, { error: "Education AI provider could not be reached. Try again later." });
  }
  if (!providerResponse.ok) return reply(502, { error: "Education AI provider rejected the request. Check provider configuration and usage limits." });
  const providerData = await providerResponse.json();
  let parsed: { questions?: unknown };
  try { parsed = JSON.parse(providerData.choices?.[0]?.message?.content || "{}"); }
  catch { return reply(502, { error: "Education AI returned invalid structured output." }); }

  if (!Array.isArray(parsed.questions) || parsed.questions.length !== count) {
    return reply(502, { error: "Education AI did not return the requested number of questions." });
  }
  const questions = [];
  for (const raw of parsed.questions) {
    const q = raw as Record<string, unknown>;
    const prompt = String(q.prompt ?? "").trim();
    const options = q.options;
    const correct = Number(q.correct_option);
    if (prompt.length < 5 || prompt.length > 1500 || !Array.isArray(options) || options.length !== 4 ||
        options.some((v) => typeof v !== "string" || !v.trim() || v.length > 300) ||
        !Number.isInteger(correct) || correct < 0 || correct > 3) {
      return reply(502, { error: "Education AI returned a question that did not pass validation." });
    }
    questions.push({ prompt, options: options.map((v: string) => v.trim()), correct_option: correct });
  }

  // Prompts and generated questions are returned to the caller only; this function writes no chat or question data.
  return reply(200, { questions, generated_count: questions.length });
});
