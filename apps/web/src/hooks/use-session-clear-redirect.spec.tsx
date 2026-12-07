import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { fakeLeaveGuard, guardWrapper } from '@/test/fake-leave-guard';
import { useSessionClearRedirect } from './use-session-clear-redirect';

const original = window.location;
const replace = vi.fn();

function stubLocation(pathname: string, search = '') {
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: { pathname, search, replace },
  });
}

const guard = fakeLeaveGuard();
const GuardWrapper = guardWrapper(guard);

function renderRedirect(locale: Locale = 'uk') {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <GuardWrapper>{children}</GuardWrapper>
    </I18nProvider>
  );
  return renderHook(() => useSessionClearRedirect(), { wrapper }).result.current;
}

beforeEach(() => {
  replace.mockReset();
  vi.mocked(guard.disarm).mockClear();
  vi.mocked(guard.request).mockClear();
  stubLocation('/uk/goals', '?view=all');
});
afterEach(() => {
  Object.defineProperty(window, 'location', { configurable: true, value: original });
});

describe('useSessionClearRedirect', () => {
  it.each(['session_invalid', 'session_expired', 'session_missing'])(
    'disarms the guard, then replaces the page with the session clear path and the current path for %s (AC-5)',
    (code) => {
      const handle = renderRedirect();

      expect(handle({ code })).toBe(true);

      expect(guard.disarm).toHaveBeenCalledTimes(1);
      expect(replace).toHaveBeenCalledExactlyOnceWith(
        '/api/session/clear?locale=uk&returnTo=%2Fuk%2Fgoals%3Fview%3Dall',
      );
      expect(vi.mocked(guard.disarm).mock.invocationCallOrder[0]).toBeLessThan(
        replace.mock.invocationCallOrder[0] as number,
      );
      expect(guard.request).not.toHaveBeenCalled();
    },
  );

  it('uses the locale of the page and leaves returnTo out for a path that is not internal (AC-5)', () => {
    stubLocation('/other');
    const handle = renderRedirect('en');

    expect(handle({ code: 'session_expired' })).toBe(true);
    expect(replace).toHaveBeenCalledWith('/api/session/clear?locale=en');
  });

  it.each([
    ['another code', { code: 'unexpected' }],
    ['null', null],
    ['a string', 'x'],
    ['an empty object', {}],
  ])('returns false and leaves the page and the guard alone for %s (AC-5)', (_name, body) => {
    const handle = renderRedirect();

    expect(handle(body)).toBe(false);
    expect(replace).not.toHaveBeenCalled();
    expect(guard.disarm).not.toHaveBeenCalled();
  });
});
