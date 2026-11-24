/** Minimum time between two accepted verification emails (BR-004); fixed, not configurable. */
export const RESEND_COOLDOWN_SECONDS = 60;

const COOLDOWN_MS = RESEND_COOLDOWN_SECONDS * 1000;

export type ResendCooldown =
  { admit: true } | { admit: false; retryAfterSeconds: number };

export function resendCooldown(
  requestedAt: Date | null,
  now: Date,
): ResendCooldown {
  if (requestedAt === null) return { admit: true };
  const remainingMs = requestedAt.getTime() + COOLDOWN_MS - now.getTime();
  if (remainingMs <= 0) return { admit: true };
  return {
    admit: false,
    retryAfterSeconds: Math.max(1, Math.ceil(remainingMs / 1000)),
  };
}
