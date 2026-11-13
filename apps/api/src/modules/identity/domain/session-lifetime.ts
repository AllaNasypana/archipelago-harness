const ABSOLUTE_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;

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
