import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { browserTimeZone } from '../utils/browser-time-zone';
import { useGoogleSignIn } from './use-google-sign-in';

const assign = vi.fn();

function wrapperFor(locale: Locale) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <I18nProvider locale={locale} messages={getMessages(locale)}>
        {children}
      </I18nProvider>
    );
  };
}
const pageshow = (persisted: boolean) =>
  act(() => {
    window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted }));
  });
const target = (call = 0) =>
  new URL(String(assign.mock.calls[call]?.[0]), 'http://internal.invalid');

beforeEach(() => {
  assign.mockReset();
  vi.stubGlobal('location', { ...window.location, assign });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('useGoogleSignIn', () => {
  it('starts idle (AC-2)', () => {
    const { result } = renderHook(() => useGoogleSignIn({ from: 'login' }), {
      wrapper: wrapperFor('en'),
    });

    expect(result.current.isRedirecting).toBe(false);
    expect(assign).not.toHaveBeenCalled();
  });

  it('navigates the whole page to the start path with the locale, time zone and origin (AC-2)', () => {
    const { result } = renderHook(() => useGoogleSignIn({ from: 'register' }), {
      wrapper: wrapperFor('uk'),
    });

    act(() => result.current.start());

    expect(assign).toHaveBeenCalledTimes(1);
    expect(target().pathname).toBe('/api/auth/google/start');
    const params = Object.fromEntries(target().searchParams);
    expect(params).toMatchObject({ from: 'register', locale: 'uk' });
    expect(params.timeZone).toBe(browserTimeZone());
    expect(result.current.isRedirecting).toBe(true);
  });

  it('passes reason and returnTo from Session Expired (AC-2)', () => {
    const { result } = renderHook(
      () =>
        useGoogleSignIn({ from: 'session-expired', reason: 'replaced', returnTo: '/en/goals?x=1' }),
      { wrapper: wrapperFor('en') },
    );

    act(() => result.current.start());

    expect(Object.fromEntries(target().searchParams)).toMatchObject({
      from: 'session-expired',
      reason: 'replaced',
      returnTo: '/en/goals?x=1',
    });
  });

  it('ignores a second start in the same tick: one navigation (AC-2)', () => {
    const { result } = renderHook(() => useGoogleSignIn({ from: 'login' }), {
      wrapper: wrapperFor('en'),
    });

    act(() => {
      result.current.start();
      result.current.start();
    });

    expect(assign).toHaveBeenCalledTimes(1);
  });

  it('ignores a start while redirecting (AC-2)', () => {
    const { result } = renderHook(() => useGoogleSignIn({ from: 'login' }), {
      wrapper: wrapperFor('en'),
    });
    act(() => result.current.start());

    act(() => result.current.start());

    expect(assign).toHaveBeenCalledTimes(1);
  });

  it('resets the lock and the state when a page is restored from the bfcache (AC-2)', () => {
    const { result } = renderHook(() => useGoogleSignIn({ from: 'login' }), {
      wrapper: wrapperFor('en'),
    });
    act(() => result.current.start());

    pageshow(true);

    expect(result.current.isRedirecting).toBe(false);
    act(() => result.current.start());
    expect(assign).toHaveBeenCalledTimes(2);
  });

  it('keeps the state on a normal pageshow (AC-2)', () => {
    const { result } = renderHook(() => useGoogleSignIn({ from: 'login' }), {
      wrapper: wrapperFor('en'),
    });
    act(() => result.current.start());

    pageshow(false);

    expect(result.current.isRedirecting).toBe(true);
    act(() => result.current.start());
    expect(assign).toHaveBeenCalledTimes(1);
  });

  it('stops listening to pageshow after unmount (AC-2)', () => {
    const remove = vi.spyOn(window, 'removeEventListener');
    const { unmount } = renderHook(() => useGoogleSignIn({ from: 'login' }), {
      wrapper: wrapperFor('en'),
    });

    unmount();

    expect(remove.mock.calls.map(([type]) => type)).toContain('pageshow');
  });

  it('writes nothing to localStorage or sessionStorage (AC-4, AC-6)', () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const { result } = renderHook(() => useGoogleSignIn({ from: 'login' }), {
      wrapper: wrapperFor('en'),
    });

    act(() => result.current.start());

    expect(setItem).not.toHaveBeenCalled();
    expect(localStorage).toHaveLength(0);
    expect(sessionStorage).toHaveLength(0);
  });
});
