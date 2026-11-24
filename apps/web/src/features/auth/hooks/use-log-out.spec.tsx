import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { dismissErrorToast, showErrorToast } from '@/components/ui/error-toast';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { useLogOut } from './use-log-out';

vi.mock('@/components/ui/error-toast', () => ({
  showErrorToast: vi.fn(),
  dismissErrorToast: vi.fn(),
}));

const original = window.location;
const events: string[] = [];
const replace = vi.fn((url: string) => events.push(`replace ${url}`));
const fetchMock = vi.fn<typeof fetch>();

class FakeChannel {
  static instances: FakeChannel[] = [];
  posted: unknown[] = [];
  closed = false;
  constructor(readonly name: string) {
    FakeChannel.instances.push(this);
  }
  postMessage(data: unknown) {
    this.posted.push(data);
    events.push(`post ${String(data)}`);
  }
  close() {
    this.closed = true;
    events.push('close');
  }
}

function renderLogOut(locale: Locale = 'en') {
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    </I18nProvider>
  );
  return { ...renderHook(() => useLogOut(), { wrapper }), client };
}

const reply = (status: number) =>
  fetchMock.mockResolvedValue(new Response(status === 204 ? null : '{}', { status }));
const logOut = (hook: ReturnType<typeof renderLogOut>) =>
  act(async () => {
    await hook.result.current.handleLogOut();
  });

beforeEach(() => {
  events.length = 0;
  FakeChannel.instances = [];
  replace.mockClear();
  fetchMock.mockReset();
  vi.mocked(showErrorToast).mockReset();
  vi.mocked(dismissErrorToast).mockReset();
  vi.stubGlobal('fetch', fetchMock);
  vi.stubGlobal('BroadcastChannel', FakeChannel);
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: { pathname: '/en/dashboard', search: '', replace },
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  Object.defineProperty(window, 'location', { configurable: true, value: original });
});

describe('useLogOut signed out', () => {
  it.each([
    ['en', '/en/login?signed-out=1'],
    ['uk', '/uk/login?signed-out=1'],
  ] as const)(
    'posts to the BFF once, broadcasts, closes, then replaces to Login in %s (AC-2)',
    async (locale, path) => {
      reply(204);
      const hook = renderLogOut(locale);

      await logOut(hook);

      expect(fetchMock).toHaveBeenCalledTimes(1);
      const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toBe('/api/auth/sign-out');
      expect(init.method).toBe('POST');
      expect(FakeChannel.instances).toHaveLength(1);
      expect(FakeChannel.instances[0]?.name).toBe('archipelago-session');
      expect(events).toEqual(['post signed-out', 'close', `replace ${path}`]);
    },
  );

  it('still replaces when BroadcastChannel is undefined (AC-2)', async () => {
    vi.stubGlobal('BroadcastChannel', undefined);
    reply(204);

    await logOut(renderLogOut());

    expect(replace).toHaveBeenCalledExactlyOnceWith('/en/login?signed-out=1');
  });

  it.each([[500], [503], [599]])(
    'reads a %i as signed out: broadcast, replace, no toast (AC-4)',
    async (status) => {
      reply(status);

      await logOut(renderLogOut());

      expect(events).toEqual(['post signed-out', 'close', 'replace /en/login?signed-out=1']);
      expect(showErrorToast).not.toHaveBeenCalled();
    },
  );

  it('reads a rejected fetch as a failure, not as signed out (AC-4)', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));

    await logOut(renderLogOut());

    expect(replace).not.toHaveBeenCalled();
    expect(FakeChannel.instances).toHaveLength(0);
    expect(showErrorToast).toHaveBeenCalledTimes(1);
  });

  it('stays pending after signed out and sends nothing more (AC-5)', async () => {
    reply(204);
    const hook = renderLogOut();

    await logOut(hook);
    await waitFor(() => expect(hook.result.current.isPending).toBe(true));
    await logOut(hook);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(hook.result.current.isPending).toBe(true);
  });
});

describe('useLogOut failure', () => {
  it.each([[200], [400], [401], [403], [499]])(
    'treats a %i as a failure: destructive toast, no broadcast, no replace (AC-4, AC-5)',
    async (status) => {
      reply(status);
      const hook = renderLogOut();

      await logOut(hook);

      expect(replace).not.toHaveBeenCalled();
      expect(FakeChannel.instances).toHaveLength(0);
      expect(showErrorToast).toHaveBeenCalledExactlyOnceWith({
        tone: 'destructive',
        title: 'Something went wrong. Please try again.',
      });
      await waitFor(() => expect(hook.result.current.isPending).toBe(false));
    },
  );

  it('uses the Ukrainian unexpected text in uk (AC-5)', async () => {
    reply(403);

    await logOut(renderLogOut('uk'));

    expect(showErrorToast).toHaveBeenCalledWith({
      tone: 'destructive',
      title: getMessages('uk').errors.unexpected,
    });
  });

  it('releases the lock after a failure so a retry sends again (AC-5)', async () => {
    reply(403);
    const hook = renderLogOut();
    await logOut(hook);

    reply(204);
    await logOut(hook);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(replace).toHaveBeenCalledWith('/en/login?signed-out=1');
  });

  it('dismisses the earlier toast before showing the next one (AC-5)', async () => {
    vi.mocked(showErrorToast).mockReturnValue('toast-1');
    reply(403);
    const hook = renderLogOut();
    await logOut(hook);

    await logOut(hook);

    expect(dismissErrorToast).toHaveBeenCalledWith('toast-1');
  });

  it('sends one request for two synchronous calls (AC-5)', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const hook = renderLogOut();

    await act(async () => {
      void hook.result.current.handleLogOut();
      void hook.result.current.handleLogOut();
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(hook.result.current.isPending).toBe(true));
  });

  it('runs the request as a TanStack mutation (AC-5)', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const hook = renderLogOut();

    await act(async () => {
      void hook.result.current.handleLogOut();
    });

    await waitFor(() => expect(hook.client.isMutating()).toBe(1));
  });

  it('dismisses its toast on unmount (AC-5)', async () => {
    vi.mocked(showErrorToast).mockReturnValue('toast-1');
    reply(403);
    const hook = renderLogOut();
    await logOut(hook);

    hook.unmount();

    expect(dismissErrorToast).toHaveBeenCalledWith('toast-1');
  });
});
