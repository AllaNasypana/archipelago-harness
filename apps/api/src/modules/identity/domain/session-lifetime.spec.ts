import { newSessionTimes } from './session-lifetime.js';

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
