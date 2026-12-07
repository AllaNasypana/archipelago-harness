import { sessionClearPath } from './session-clear-path';

describe('sessionClearPath', () => {
  it.each(['en', 'uk'])('has the locale and no returnTo without a return path (AC-5)', (locale) => {
    expect(sessionClearPath(locale, null)).toBe(`/api/session/clear?locale=${locale}`);
  });

  it('encodes the return path, query included (AC-5)', () => {
    expect(sessionClearPath('uk', '/uk/goals?view=all&status=completed')).toBe(
      '/api/session/clear?locale=uk&returnTo=%2Fuk%2Fgoals%3Fview%3Dall%26status%3Dcompleted',
    );
  });
});
