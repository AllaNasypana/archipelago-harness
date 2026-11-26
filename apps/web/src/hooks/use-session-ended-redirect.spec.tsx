import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { useSessionEndedRedirect } from './use-session-ended-redirect';

const original = window.location;
const replace = vi.fn();

function stubLocation(pathname: string, search = '') {
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: { pathname, search, replace },
  });
}

function renderRedirect(locale: Locale = 'uk') {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      {children}
    </I18nProvider>
  );
  return renderHook(() => useSessionEndedRedirect(), { wrapper }).result.current;
}

beforeEach(() => {
  replace.mockReset();
  stubLocation('/uk/goals', '?x=1');
});
afterEach(() => {
  Object.defineProperty(window, 'location', { configurable: true, value: original });
});

describe('useSessionEndedRedirect', () => {
  it.each([
    ['session_invalid', 'replaced'],
    ['session_expired', 'expired'],
  ])('replaces the page with Session Expired for %s and returns true (AC-5)', (code, reason) => {
    const handle = renderRedirect();

    expect(handle({ code })).toBe(true);
    expect(replace).toHaveBeenCalledWith(
      `/uk/session-expired?reason=${reason}&returnTo=%2Fuk%2Fgoals%3Fx%3D1`,
    );
  });

  it('leaves returnTo out when the current path is not an internal locale path (AC-5)', () => {
    stubLocation('/other');
    const handle = renderRedirect();

    expect(handle({ code: 'session_invalid' })).toBe(true);
    expect(replace).toHaveBeenCalledWith('/uk/session-expired?reason=replaced');
  });

  it('goes to login for session_missing (AC-5)', () => {
    const handle = renderRedirect('en');

    expect(handle({ code: 'session_missing' })).toBe(true);
    expect(replace).toHaveBeenCalledWith('/en/login');
  });

  it.each([
    ['another code', { code: 'unexpected' }],
    ['null', null],
    ['a string', 'x'],
    ['an empty object', {}],
    ['a non-string code', { code: 401 }],
  ])('returns false and does not navigate for %s (AC-5)', (_name, body) => {
    const handle = renderRedirect();

    expect(handle(body)).toBe(false);
    expect(replace).not.toHaveBeenCalled();
  });
});
