import { internalReturnPath } from './internal-return-path';

const isLocale = (segment: string | undefined) => segment === 'en' || segment === 'uk';

describe('internalReturnPath', () => {
  it.each([
    ['/en/dashboard', '/en/dashboard'],
    ['/uk/goals?week=2026-W46', '/uk/goals?week=2026-W46'],
    ['/uk/goals?x=1&y=2', '/uk/goals?x=1&y=2'],
    ['/en', '/en'],
  ])('keeps %s when the injected isLocale accepts its segment (AC-7)', (value, expected) => {
    expect(internalReturnPath(value, isLocale)).toBe(expected);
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
  ])('rejects %s (AC-7)', (_name, value) => {
    expect(internalReturnPath(value, isLocale)).toBeNull();
  });

  it('asks the injected isLocale about the first segment of the resolved path (AC-7)', () => {
    const seen = vi.fn(() => true);

    expect(internalReturnPath('/xx/a/../b?q=1', seen)).toBe('/xx/b?q=1');
    expect(seen).toHaveBeenCalledWith('xx');
  });

  it('refuses a path whose segment the injected isLocale rejects (AC-7)', () => {
    expect(internalReturnPath('/en/dashboard', () => false)).toBeNull();
  });
});
