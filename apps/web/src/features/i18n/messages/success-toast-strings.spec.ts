import en from './en.json';
import uk from './uk.json';

const REMOVED = [
  ['projects', 'edit', 'saved'],
  ['projects', 'details', 'restored'],
  ['auth', 'forgotPassword', 'inbox', 'resendSent'],
] as const;

function has(messages: unknown, path: readonly string[]) {
  let node: unknown = messages;
  for (const key of path) {
    if (typeof node !== 'object' || node === null || !(key in node)) return false;
    node = (node as Record<string, unknown>)[key];
  }
  return true;
}

describe('success toast strings are removed (US-00-12-web AC-3, AC-4, AC-5; BR-032)', () => {
  it.each(REMOVED.flatMap((path) => [['en', path] as const, ['uk', path] as const]))(
    'has no %s string %j',
    (locale, path) => {
      expect(has(locale === 'en' ? en : uk, path)).toBe(false);
    },
  );

  it.each([
    ['toast', 'dismiss'],
    ['toast', 'region'],
    ['projects', 'edit', 'archivedNotSaved'],
    ['account', 'resend', 'alreadyVerified'],
  ])('keeps %j in both languages', (...path) => {
    expect(has(en, path)).toBe(true);
    expect(has(uk, path)).toBe(true);
  });
});
