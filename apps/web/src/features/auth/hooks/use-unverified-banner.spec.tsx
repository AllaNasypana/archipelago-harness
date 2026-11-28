import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { dismissErrorToast, showErrorToast } from '@/components/ui/error-toast';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { useUnverifiedBanner } from './use-unverified-banner';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';

vi.mock('@/components/ui/error-toast', () => ({
  showErrorToast: vi.fn(),
  dismissErrorToast: vi.fn(),
}));

const original = window.location;
const replace = vi.fn();
const fetchMock = vi.fn<typeof fetch>();
const URL_PATH = '/api/auth/dismiss-unverified-banner';

function renderBanner(locale: Locale = 'en') {
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <LeaveGuardProvider>
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      </LeaveGuardProvider>
    </I18nProvider>
  );
  return { ...renderHook(() => useUnverifiedBanner(), { wrapper }), client };
}

const reply = (status: number, body?: unknown) =>
  fetchMock.mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), { status }),
  );
const dismiss = (hook: ReturnType<typeof renderBanner>) =>
  act(async () => {
    await hook.result.current.dismiss();
  });

beforeEach(() => {
  replace.mockReset();
  fetchMock.mockReset();
  vi.mocked(showErrorToast).mockReset();
  vi.mocked(dismissErrorToast).mockReset();
  vi.stubGlobal('fetch', fetchMock);
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: { pathname: '/en/dashboard', search: '', replace },
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  Object.defineProperty(window, 'location', { configurable: true, value: original });
});

describe('useUnverifiedBanner', () => {
  it('starts not dismissed and exposes a label id (AC-1)', () => {
    const hook = renderBanner();

    expect(hook.result.current.isDismissed).toBe(false);
    expect(hook.result.current.titleId).toEqual(expect.any(String));
    expect(hook.result.current.buttonRef.current).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('is dismissed before the request resolves and posts once without a body (AC-2)', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const hook = renderBanner();

    await act(async () => {
      void hook.result.current.dismiss();
    });

    expect(hook.result.current.isDismissed).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(URL_PATH);
    expect(init.method).toBe('POST');
    expect(init.body).toBeUndefined();
  });

  it('stays dismissed after 204, with no toast and no redirect (AC-2)', async () => {
    reply(204);
    const hook = renderBanner();

    await dismiss(hook);

    expect(hook.result.current.isDismissed).toBe(true);
    expect(showErrorToast).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
  });

  it('runs the request as a TanStack mutation (AC-2)', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const hook = renderBanner();

    await act(async () => {
      void hook.result.current.dismiss();
    });

    await waitFor(() => expect(hook.client.isMutating()).toBe(1));
  });

  it('sends one request for two synchronous dismiss calls (AC-2)', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const hook = renderBanner();

    await act(async () => {
      void hook.result.current.dismiss();
      void hook.result.current.dismiss();
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('keeps the lock after 204 so a later call sends nothing more (AC-2)', async () => {
    reply(204);
    const hook = renderBanner();

    await dismiss(hook);
    await dismiss(hook);

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['en', 'Something went wrong. Please try again.'],
    ['uk', getMessages('uk').errors.unexpected],
  ] as const)(
    'restores the banner and shows the unexpected toast in %s after a 500 (AC-7)',
    async (locale, title) => {
      reply(500);
      const hook = renderBanner(locale);

      await dismiss(hook);

      expect(hook.result.current.isDismissed).toBe(false);
      expect(showErrorToast).toHaveBeenCalledExactlyOnceWith({ tone: 'destructive', title });
    },
  );

  it.each([
    ['a 403', () => reply(403, { code: 'origin_not_allowed' })],
    ['a 200', () => reply(200)],
    ['a 404', () => reply(404)],
    ['a 401 with another code', () => reply(401, { code: 'invalid_credentials' })],
    [
      'a 401 with an unreadable body',
      () => fetchMock.mockResolvedValue(new Response('not json', { status: 401 })),
    ],
    ['a 401 with an empty body', () => reply(401)],
    ['a network error', () => fetchMock.mockRejectedValue(new TypeError('fetch failed'))],
  ])('treats %s as failed: restored, toast, no redirect (AC-7)', async (_name, arrange) => {
    arrange();
    const hook = renderBanner();

    await dismiss(hook);

    expect(hook.result.current.isDismissed).toBe(false);
    expect(showErrorToast).toHaveBeenCalledTimes(1);
    expect(replace).not.toHaveBeenCalled();
  });

  it('never rejects the dismiss call on failure (AC-7)', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));
    const hook = renderBanner();

    await expect(
      act(async () => {
        await hook.result.current.dismiss();
      }),
    ).resolves.toBeUndefined();
  });

  it('releases the lock after a failure so a retry posts again (AC-7)', async () => {
    reply(500);
    const hook = renderBanner();
    await dismiss(hook);

    reply(204);
    await dismiss(hook);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(hook.result.current.isDismissed).toBe(true);
  });

  it('dismisses the previous toast before the next attempt (AC-7)', async () => {
    vi.mocked(showErrorToast).mockReturnValue('toast-1');
    reply(500);
    const hook = renderBanner();
    await dismiss(hook);

    await dismiss(hook);

    expect(dismissErrorToast).toHaveBeenCalledWith('toast-1');
  });

  it('dismisses its toast on unmount (AC-7)', async () => {
    vi.mocked(showErrorToast).mockReturnValue('toast-1');
    reply(500);
    const hook = renderBanner();
    await dismiss(hook);

    hook.unmount();

    expect(dismissErrorToast).toHaveBeenCalledWith('toast-1');
  });

  it('replaces the page with Login on 401 session_missing and does not restore (AC-7)', async () => {
    reply(401, { code: 'session_missing' });
    const hook = renderBanner();

    await dismiss(hook);

    expect(replace).toHaveBeenCalledExactlyOnceWith('/en/login');
    expect(hook.result.current.isDismissed).toBe(true);
    expect(showErrorToast).not.toHaveBeenCalled();
  });

  it.each([
    ['session_expired', 'expired'],
    ['session_invalid', 'replaced'],
  ])('replaces the page with Session Expired on 401 %s (AC-7)', async (code, reason) => {
    reply(401, { code });
    const hook = renderBanner('uk');

    await dismiss(hook);

    expect(replace).toHaveBeenCalledExactlyOnceWith(
      `/uk/session-expired?reason=${reason}&returnTo=%2Fen%2Fdashboard`,
    );
    expect(hook.result.current.isDismissed).toBe(true);
    expect(showErrorToast).not.toHaveBeenCalled();
  });

  it('keeps the lock after a session-ended answer (AC-7)', async () => {
    reply(401, { code: 'session_missing' });
    const hook = renderBanner();

    await dismiss(hook);
    await dismiss(hook);

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
