import { sessionExpiredQuerySchema } from './session-expired-query-schema';

describe('sessionExpiredQuerySchema reason', () => {
  it.each([
    ['expired', 'expired'],
    ['replaced', 'replaced'],
    [undefined, 'expired'],
    ['other', 'expired'],
    ['', 'expired'],
    [['replaced', 'replaced'], 'expired'],
  ])('%j → %s (AC-1)', (reason, expected) => {
    expect(sessionExpiredQuerySchema.parse({ reason }).reason).toBe(expected);
  });
});

describe('sessionExpiredQuerySchema returnTo', () => {
  it.each([
    ['/en/goals?x=1', '/en/goals?x=1'],
    [['/en/a', '/en/b'], undefined],
    [undefined, undefined],
  ])('%j → %j (AC-1)', (returnTo, expected) => {
    expect(sessionExpiredQuerySchema.parse({ returnTo }).returnTo).toBe(expected);
  });
});
