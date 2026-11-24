import { recoveryDestination } from './recovery-destination';

describe('recoveryDestination accepts an internal path (AC-3)', () => {
  it.each([
    ['/uk/goals?x=1', 'en', '/en/goals?x=1'],
    ['/en/goals?x=1', 'uk', '/uk/goals?x=1'],
    ['/en/dashboard', 'en', '/en/dashboard'],
    ['/uk', 'en', '/en'],
    ['/uk?x=1', 'en', '/en?x=1'],
    ['/en/', 'en', '/en/'],
    ['/en/../uk/goals', 'en', '/en/goals'],
  ] as const)('%j on %s → %s (AC-3)', (returnTo, locale, expected) => {
    expect(recoveryDestination(returnTo, locale)).toBe(expected);
  });
});

describe('recoveryDestination falls back to the Dashboard (AC-4)', () => {
  it.each([
    [undefined],
    [''],
    ['https://evil.example'],
    ['//evil.example'],
    ['/\\evil.example'],
    ['/en\\goals'],
    ['/en/goals?q=a\\b'],
    ['/en/x\n'],
    ['/en/\u0000'],
    ['/en/../goals'],
    ['/en/%2e%2e/%2E%2E/goals'],
    ['/en/..\\..\\/evil.com'],
    ['/dashboard'],
    ['/fr/goals'],
    ['/en/login'],
    ['/en/register'],
    ['/en/session-expired'],
    ['/en/login/'],
    ['/en/session-expired/'],
    ['/uk/login?x=1'],
    ['/en/x/../login'],
    ['/en/goals?returnTo=/en/x'],
    ['/en/goals?a=1&returnTo=x'],
    ['/en/goals?return%54o=x'],
  ])('%j → /en/dashboard (AC-4)', (returnTo) => {
    expect(recoveryDestination(returnTo, 'en')).toBe('/en/dashboard');
  });

  it('uses the current locale for the Dashboard (AC-4)', () => {
    expect(recoveryDestination('//evil.example', 'uk')).toBe('/uk/dashboard');
  });
});
