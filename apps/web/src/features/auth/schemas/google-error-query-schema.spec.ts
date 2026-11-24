import { googleErrorQuerySchema } from './google-error-query-schema';

describe('googleErrorQuerySchema', () => {
  it.each([
    ['failed', 'failed'],
    ['rate-limited', 'rate-limited'],
    ['other', undefined],
    ['', undefined],
    ['FAILED', undefined],
    [['failed', 'failed'], undefined],
    [undefined, undefined],
  ])('%j → %j (AC-4, AC-5)', (value, expected) => {
    expect(googleErrorQuerySchema.parse({ 'google-error': value })['google-error']).toBe(expected);
  });

  it('ignores the other query parameters (AC-4)', () => {
    expect(googleErrorQuerySchema.parse({ reason: 'replaced', returnTo: '/en/goals' })).toEqual({});
  });
});
