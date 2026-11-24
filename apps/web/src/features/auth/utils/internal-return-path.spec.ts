import { internalReturnPath } from './internal-return-path';

describe('internalReturnPath', () => {
  it.each([
    ['/en/dashboard', '/en/dashboard'],
    ['/uk/goals?week=2026-W46', '/uk/goals?week=2026-W46'],
    ['/uk/goals?x=1&y=2', '/uk/goals?x=1&y=2'],
    ['/en', '/en'],
  ])('keeps %s (AC-4)', (value, expected) => {
    expect(internalReturnPath(value)).toBe(expected);
  });

  it.each([
    ['null', null],
    ['an empty string', ''],
    ['a protocol-relative URL', '//evil.com'],
    ['a backslash after the slash', '/\\evil.com'],
    ['a backslash inside the path', '/en/dashboard\\x'],
    ['an absolute URL', 'https://x'],
    ['a javascript: URL', 'javascript:alert(1)'],
    ['an unknown locale', '/fr/x'],
    ['a path without a locale', '/dashboard'],
    ['a trailing newline', '/en/x\n'],
    ['a NUL character', '/en/\u0000'],
    ['a relative path', 'en/x'],
    ['an encoded dot-segment escape', '/en/%2e%2e//evil.com'],
    ['a dot-segment escape', '/en/../..//evil.com'],
    ['a backslash dot-segment escape', '/en/..\\..\\/evil.com'],
  ])('rejects %s (AC-4)', (_name, value) => {
    expect(internalReturnPath(value)).toBeNull();
  });
});
