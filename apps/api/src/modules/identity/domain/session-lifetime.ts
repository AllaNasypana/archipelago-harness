const ABSOLUTE_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;

/** SES-02: a session idle for 7 days ends. */
export const IDLE_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;

export interface SessionStateInput {
  revoked: boolean;
  generation: number;
  userGeneration: number;
  absoluteExpiresAt: Date;
  lastActivityAt: Date;
}

/** `invalid` (revoked or superseded) wins over `expired` (D-01-24); limits end at the millisecond. */
export function sessionState(
  input: SessionStateInput,
  now: Date,
): 'active' | 'expired' | 'invalid' {
  if (input.revoked || input.generation !== input.userGeneration) {
    return 'invalid';
  }
  const at = now.getTime();
  if (
    at >= input.absoluteExpiresAt.getTime() ||
    at >= input.lastActivityAt.getTime() + IDLE_LIFETIME_MS
  ) {
    return 'expired';
  }
  return 'active';
}

export interface SessionTimes {
  createdAt: Date;
  absoluteExpiresAt: Date;
  lastActivityAt: Date;
}

/** BR-003: a session ends at the latest 30 days after it starts. */
export function newSessionTimes(now: Date): SessionTimes {
  return {
    createdAt: now,
    absoluteExpiresAt: new Date(now.getTime() + ABSOLUTE_LIFETIME_MS),
    lastActivityAt: now,
  };
}
