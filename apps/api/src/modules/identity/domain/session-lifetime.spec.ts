import {
  IDLE_LIFETIME_MS,
  newSessionTimes,
  sessionState,
  type SessionStateInput,
} from './session-lifetime.js';

describe('newSessionTimes', () => {
  it('sets the absolute deadline to exactly 30 days and the idle clock to now (AC-1, BR-003)', () => {
    const now = new Date('2026-03-01T10:20:30.123Z');

    expect(newSessionTimes(now)).toEqual({
      createdAt: now,
      absoluteExpiresAt: new Date('2026-03-31T10:20:30.123Z'),
      lastActivityAt: now,
    });
  });
});

describe('sessionState', () => {
  const lastActivityAt = new Date('2026-03-01T00:00:00.000Z');
  const absoluteExpiresAt = new Date('2026-03-31T00:00:00.000Z');
  const open: SessionStateInput = {
    revoked: false,
    generation: 3,
    userGeneration: 3,
    absoluteExpiresAt,
    lastActivityAt,
  };
  const at = (base: Date, offsetMs: number) =>
    new Date(base.getTime() + offsetMs);

  it('defines the idle limit as exactly 7 days (AC-4, SES-02)', () => {
    expect(IDLE_LIFETIME_MS).toBe(604_800_000);
  });

  it('is active well inside both limits (AC-3, AC-4)', () => {
    expect(sessionState(open, at(lastActivityAt, 1_000))).toBe('active');
  });

  it('is active 1 ms before the absolute deadline and expired at it (AC-3, C4)', () => {
    const input = {
      ...open,
      absoluteExpiresAt: at(lastActivityAt, 3 * 86_400_000),
      lastActivityAt: at(lastActivityAt, 2 * 86_400_000),
    };

    expect(sessionState(input, at(input.absoluteExpiresAt, -1))).toBe('active');
    expect(sessionState(input, input.absoluteExpiresAt)).toBe('expired');
    expect(sessionState(input, at(input.absoluteExpiresAt, 1))).toBe('expired');
  });

  it('is active 1 ms before last activity + 7 days and expired at it (AC-4, C4)', () => {
    const idleDeadline = at(lastActivityAt, 7 * 86_400_000);

    expect(sessionState(open, at(idleDeadline, -1))).toBe('active');
    expect(sessionState(open, idleDeadline)).toBe('expired');
    expect(sessionState(open, at(idleDeadline, 1))).toBe('expired');
  });

  it('is invalid for a revoked session (AC-5)', () => {
    expect(sessionState({ ...open, revoked: true }, lastActivityAt)).toBe(
      'invalid',
    );
  });

  it.each([
    ['older than the user generation', 2, 3],
    ['newer than the user generation', 4, 3],
  ])(
    'is invalid when the session generation is %s (AC-5)',
    (_name, generation, userGeneration) => {
      expect(
        sessionState({ ...open, generation, userGeneration }, lastActivityAt),
      ).toBe('invalid');
    },
  );

  it('is invalid, not expired, when revoked and past the absolute deadline (AC-5, C1, D-01-24)', () => {
    expect(
      sessionState({ ...open, revoked: true }, at(absoluteExpiresAt, 1)),
    ).toBe('invalid');
  });

  it('is invalid, not expired, when replaced and past the idle limit (AC-5, C1, D-01-24)', () => {
    expect(
      sessionState(
        { ...open, generation: 2 },
        at(lastActivityAt, IDLE_LIFETIME_MS + 1),
      ),
    ).toBe('invalid');
  });
});
