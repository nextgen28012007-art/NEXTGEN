/** Load the signed-in user's authoritative token balance from the Edge Function. */
export async function loadAiTokenBalance(supabase) {
  const { data, error } = await supabase.functions.invoke("ai-token-balance-v2");
  if (error || !data || typeof data.balance !== "number") {
    throw new Error("AI credit balance could not be loaded.");
  }
  return data;
}

/** Render a compact text-only balance into a caller-provided element. */
export function renderAiTokenBalance(element, wallet) {
  if (!element || !wallet) return;
  element.textContent = `AI Credits: ${wallet.balance.toLocaleString()} / ${wallet.max_balance.toLocaleString()}`;
  element.setAttribute("aria-label", `${wallet.balance} AI credits available; ${wallet.refill_per_hour} credits refill each hour`);
  element.title = `${wallet.refill_per_hour} credits refill per hour, up to ${wallet.max_balance}`;
}

/** Refresh a visible balance after requests or periodically while the AI screen is open. */
export async function refreshAiTokenBalance(supabase, element) {
  const wallet = await loadAiTokenBalance(supabase);
  renderAiTokenBalance(element, wallet);
  return wallet;
}
