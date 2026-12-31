import { calculateAiCreditCharge } from "../supabase/functions/_shared/ai-token-budget.ts";

const cases: Array<[number, number]> = [[0,20],[1,50],[2,80],[3,110],[4,140]];
for (const [count, expected] of cases) {
  Deno.test("AI credit charge for " + count + " image(s)", () => {
    const actual = calculateAiCreditCharge(count);
    if (actual !== expected) throw new Error("Expected " + expected + ", received " + actual);
  });
}
Deno.test("AI credit policy rejects more than four images", () => {
  let rejected = false;
  try { calculateAiCreditCharge(5); } catch { rejected = true; }
  if (!rejected) throw new Error("Expected image count 5 to be rejected");
});
