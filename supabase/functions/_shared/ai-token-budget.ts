export type TokenReservation = { requestId: string; reservedTokens: number; balanceAfterReserve: number };

export function estimatePromptTokens(text: string, hasImage = false) {
  // Conservative preflight estimate; final charge uses provider-reported usage.
  return Math.max(1, Math.ceil(text.length / 3.2) + 180 + (hasImage ? 500 : 0));
}

export async function getTokenBalance(admin: any, userId: string) {
  const { data, error } = await admin.rpc("ai_tokens_get_balance", { p_user_id: userId });
  if (error || !Array.isArray(data) || !data[0]) throw new Error("AI token balance is temporarily unavailable.");
  return data[0] as { balance: number; max_balance: number; refill_per_hour: number; next_refill_at: string | null };
}

export async function reserveTokens(
  admin: any,
  userId: string,
  estimatedInputTokens: number,
  desiredOutputTokens: number,
) {
  const wallet = await getTokenBalance(admin, userId);
  const outputTokens = Math.min(desiredOutputTokens, Math.max(0, wallet.balance - estimatedInputTokens));
  if (outputTokens < 32) {
    return { allowed: false as const, balance: wallet.balance, required: estimatedInputTokens + 32 };
  }
  const amount = estimatedInputTokens + outputTokens;
  const requestId = crypto.randomUUID();
  const { data, error } = await admin.rpc("ai_tokens_reserve", {
    p_user_id: userId, p_request_id: requestId, p_amount: amount,
  });
  if (error || !Array.isArray(data) || !data[0]) throw new Error("AI token reservation could not be completed.");
  if (!data[0].allowed) return { allowed: false as const, balance: data[0].balance, required: amount };
  return {
    allowed: true as const,
    reservation: { requestId, reservedTokens: amount, balanceAfterReserve: data[0].balance },
    outputTokens,
  };
}

export async function settleTokens(admin: any, userId: string, reservation: TokenReservation, actualTokens: number) {
  const safeActual = Math.max(0, Math.min(100000, Math.floor(actualTokens)));
  const { data, error } = await admin.rpc("ai_tokens_settle", {
    p_user_id: userId,
    p_request_id: reservation.requestId,
    p_actual_tokens: safeActual,
  });
  if (error || !Array.isArray(data) || !data[0]) throw new Error("AI token usage could not be settled.");
  return Number(data[0].balance);
}

export async function releaseTokens(admin: any, userId: string, reservation: TokenReservation) {
  return settleTokens(admin, userId, reservation, 0);
}
