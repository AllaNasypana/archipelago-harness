import { googleStartQuerySchema } from './google-start-query-schema';

const parse = (query: Record<string, unknown>) => googleStartQuerySchema.parse(query);

describe('googleStartQuerySchema from', () => {
  it.each([
    ['login', 'login'],
    ['register', 'register'],
    ['session-expired', 'session-expired'],
    ['other', 'login'],
    ['', 'login'],
    [['register', 'register'], 'login'],
    [undefined, 'login'],
  ])('%j → %s (AC-2)', (from, expected) => {
    expect(parse({ from }).from).toBe(expected);
  });
});

describe('googleStartQuerySchema locale', () => {
  it.each([
    ['en', 'en'],
    ['uk', 'uk'],
    ['fr', 'en'],
    ['', 'en'],
    [['uk', 'uk'], 'en'],
    [undefined, 'en'],
  ])('%j → %s (AC-2)', (locale, expected) => {
    expect(parse({ locale }).locale).toBe(expected);
  });
});

// A BFF storage guard for the `time_zone` column; NestJS resolves the zone itself (REG-05), so
// this is not a mirrored api rule and has no shared vector set (ADR-004 does not apply).
describe('googleStartQuerySchema timeZone (BFF storage bound, not an api rule)', () => {
  it.each([
    ['length 1', 'A', 'A'],
    ['a real zone', 'Europe/Kyiv', 'Europe/Kyiv'],
    ['length 64', 'a'.repeat(64), 'a'.repeat(64)],
    ['32 emoji, 64 UTF-16 units', '😀'.repeat(32), '😀'.repeat(32)],
    ['length 0', '', undefined],
    ['length 65', 'a'.repeat(65), undefined],
    ['33 emoji, 66 UTF-16 units', '😀'.repeat(33), undefined],
    ['an array', ['Europe/Kyiv', 'Europe/Kyiv'], undefined],
    ['absent', undefined, undefined],
  ])('%s → kept or omitted (AC-2)', (_name, timeZone, expected) => {
    expect(parse({ timeZone }).timeZone).toBe(expected);
  });
});

describe('googleStartQuerySchema reason and returnTo', () => {
  it.each(['expired', 'replaced'])('keeps reason %s from session-expired (AC-2)', (reason) => {
    expect(parse({ from: 'session-expired', reason }).reason).toBe(reason);
  });

  it.each([['other'], [''], [['replaced', 'replaced']], [undefined]])(
    'omits the unknown reason %j (AC-2)',
    (reason) => {
      expect(parse({ from: 'session-expired', reason }).reason).toBeUndefined();
    },
  );

  it('keeps returnTo from session-expired (AC-2)', () => {
    expect(parse({ from: 'session-expired', returnTo: '/en/goals?x=1' }).returnTo).toBe(
      '/en/goals?x=1',
    );
  });

  it.each([['login'], ['register'], ['other'], [undefined]])(
    'drops reason and returnTo unless from is session-expired: from=%j (AC-2)',
    (from) => {
      const parsed = parse({ from, reason: 'replaced', returnTo: '/en/goals' });

      expect(parsed.reason).toBeUndefined();
      expect(parsed.returnTo).toBeUndefined();
    },
  );

  it('omits a returnTo that is an array (AC-2)', () => {
    expect(
      parse({ from: 'session-expired', returnTo: ['/en/a', '/en/b'] }).returnTo,
    ).toBeUndefined();
  });

  it('parses an empty query to Login in English with nothing else (AC-2)', () => {
    expect(parse({})).toEqual({ from: 'login', locale: 'en' });
  });

  it('never throws, whatever the values (AC-2)', () => {
    expect(() =>
      parse({ from: 1, locale: {}, timeZone: 5, reason: null, returnTo: 7 }),
    ).not.toThrow();
  });
});
