export function calculateAiCreditCharge(imageCount: number): 20 | 50 | 80 | 110 | 140 {
  if (!Number.isInteger(imageCount) || imageCount < 0 || imageCount > 4) {
    throw new Error("AI requests support zero to four images.");
  }
  if (imageCount === 0) return 20;
  return (50 + (imageCount - 1) * 30) as 50 | 80 | 110 | 140;
}

export type CreditReservation = { requestId: string; reservedCredits: number; balanceAfterReserve: number };

export async function getTokenBalance(admin: any, userId: string) {
  const { data, error } = await admin.rpc("ai_tokens_get_balance", { p_user_id: userId });
  if (error || !Array.isArray(data) || !data[0]) throw new Error("AI credit balance is temporarily unavailable.");
  return data[0] as { balance: number; max_balance: number; refill_per_hour: number; next_refill_at: string | null };
}

export async function reserveCredits(admin: any, userId: string, amount: 20 | 50 | 80 | 110 | 140) {
  const requestId = crypto.randomUUID();
  const { data, error } = await admin.rpc("ai_tokens_reserve", {
    p_user_id: userId, p_request_id: requestId, p_amount: amount,
  });
  if (error || !Array.isArray(data) || !data[0]) throw new Error("AI credit reservation could not be completed.");
  if (!data[0].allowed) return { allowed: false as const, balance: data[0].balance, required: amount };
  return {
    allowed: true as const,
    reservation: { requestId, reservedCredits: amount, balanceAfterReserve: data[0].balance },
  };
}

export async function settleCredits(admin: any, userId: string, reservation: CreditReservation, providerTokens: number) {
  const safeUsage = Number.isFinite(providerTokens) ? Math.max(0, Math.min(1000000, Math.floor(providerTokens))) : 0;
  const { data, error } = await admin.rpc("ai_tokens_settle", {
    p_user_id: userId, p_request_id: reservation.requestId, p_provider_tokens: safeUsage,
  });
  if (error || !Array.isArray(data) || !data[0]) throw new Error("AI credit settlement could not be completed.");
  return Number(data[0].balance);
}

export async function refundCredits(admin: any, userId: string, reservation: CreditReservation) {
  const { data, error } = await admin.rpc("ai_tokens_refund", {
    p_user_id: userId, p_request_id: reservation.requestId,
  });
  if (error || !Array.isArray(data) || !data[0]) throw new Error("AI credit refund could not be completed.");
  return Number(data[0].balance);
}
