import { QueryClient, QueryClientProvider, type DefaultOptions } from '@tanstack/react-query';
import { act, renderHook, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { dismissErrorToast, showErrorToast } from '@/components/ui/error-toast';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { useLogOut } from './use-log-out';
import { isSigningOut, trackSave } from '@/lib/utils/running-saves';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';
import { QUERY_DEFAULTS } from '@/providers/query-provider';
import { fakeLeaveGuard, guardWrapper } from '@/test/fake-leave-guard';
import { flush, goOffline, goOnline, networkDown, resetOnline, writeCalls } from '@/test/offline';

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

function renderLogOut(locale: Locale = 'en', defaultOptions?: DefaultOptions) {
  const client = new QueryClient({ defaultOptions });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <LeaveGuardProvider>
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      </LeaveGuardProvider>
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
    value: { pathname: '/en/dashboard', search: '', replace, href: original.href },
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

describe('useLogOut with the leave guard (AC-3, AC-5)', () => {
  function renderHeld() {
    const guard = fakeLeaveGuard({ request: vi.fn() });
    const Guard = guardWrapper(guard);
    const wrapper = ({ children }: { children: ReactNode }) => (
      <I18nProvider locale="en" messages={getMessages('en')}>
        <QueryClientProvider client={new QueryClient()}>
          <Guard>{children}</Guard>
        </QueryClientProvider>
      </I18nProvider>
    );
    return { guard, ...renderHook(() => useLogOut(), { wrapper }) };
  }

  function renderArmed() {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <I18nProvider locale="en" messages={getMessages('en')}>
        <LeaveGuardProvider>
          <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
        </LeaveGuardProvider>
      </I18nProvider>
    );
    const hook = renderHook(() => ({ out: useLogOut(), guard: useLeaveGuard() }), { wrapper });
    act(() => hook.result.current.guard.arm(vi.fn()));
    return hook;
  }

  beforeEach(() => {
    window.history.replaceState({}, '', '/en/dashboard');
    vi.spyOn(window.history, 'back').mockImplementation(() => {
      setTimeout(() => {
        window.history.replaceState({}, '');
        window.dispatchEvent(new PopStateEvent('popstate'));
      }, 0);
    });
  });
  afterEach(() => vi.restoreAllMocks());

  it('sends nothing until the guard lets the held Log out through (AC-3)', async () => {
    reply(204);
    const { guard, result } = renderHeld();

    await act(async () => {
      await result.current.handleLogOut();
    });

    expect(guard.request).toHaveBeenCalledTimes(1);
    expect(fetchMock).not.toHaveBeenCalled();
    vi.mocked(guard.request).mock.calls[0]?.[0]();
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/en/login?signed-out=1'));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('asks first, sends nothing on Stay and asks again on the next Log out (AC-3)', async () => {
    reply(204);
    const user = userEvent.setup();
    const hook = renderArmed();

    act(() => void hook.result.current.out.handleLogOut());
    expect(await screen.findByRole('dialog', { name: 'Unsaved changes' })).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Stay on Page' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(fetchMock).not.toHaveBeenCalled();

    act(() => void hook.result.current.out.handleLogOut());
    expect(await screen.findByRole('dialog', { name: 'Unsaved changes' })).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('Discard signs out as delivered and leaves with no browser confirmation (AC-3, AC-5)', async () => {
    reply(204);
    const user = userEvent.setup();
    const hook = renderArmed();
    let isUnloadPrevented: boolean | null = null;
    replace.mockImplementationOnce(() => {
      const event = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(event);
      isUnloadPrevented = event.defaultPrevented;
      return 0;
    });

    act(() => void hook.result.current.out.handleLogOut());
    await user.click(await screen.findByRole('button', { name: 'Discard Changes' }));

    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
    expect(isUnloadPrevented).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(FakeChannel.instances[0]?.posted).toEqual(['signed-out']);
  });

  it('shows the unexpected toast after Discard when the sign-out fails, and stays on the page (AC-3)', async () => {
    reply(403);
    const user = userEvent.setup();
    const hook = renderArmed();

    act(() => void hook.result.current.out.handleLogOut());
    await user.click(await screen.findByRole('button', { name: 'Discard Changes' }));

    await waitFor(() => expect(showErrorToast).toHaveBeenCalledTimes(1));
    expect(replace).not.toHaveBeenCalled();
  });
});

describe('useLogOut while offline (US-00-36-web AC-4)', () => {
  afterEach(resetOnline);

  it('fails at once with the unexpected toast, stays on the page and sends nothing when the connection returns (AC-4)', async () => {
    fetchMock.mockImplementation(networkDown);
    const hook = renderLogOut('en', QUERY_DEFAULTS);
    goOffline();

    act(() => {
      void hook.result.current.handleLogOut();
    });

    await waitFor(() =>
      expect(showErrorToast).toHaveBeenCalledExactlyOnceWith({
        tone: 'destructive',
        title: 'Something went wrong. Please try again.',
      }),
    );
    expect(hook.result.current.isPending).toBe(false);
    expect(replace).not.toHaveBeenCalled();
    expect(writeCalls(fetchMock)).toHaveLength(1);
    goOnline();
    await act(flush);
    expect(writeCalls(fetchMock)).toHaveLength(1);
    expect(replace).not.toHaveBeenCalled();
  });

  it('sends a second sign-out when the user logs out again (AC-4)', async () => {
    fetchMock.mockImplementation(networkDown);
    const hook = renderLogOut('en', QUERY_DEFAULTS);
    goOffline();
    act(() => {
      void hook.result.current.handleLogOut();
    });
    await waitFor(() => expect(showErrorToast).toHaveBeenCalledTimes(1));

    act(() => {
      void hook.result.current.handleLogOut();
    });

    await waitFor(() => expect(writeCalls(fetchMock)).toHaveLength(2));
  });
});

describe('useLogOut with saves running (US-08-06-web AC-6)', () => {
  const running = new Set<PromiseWithResolvers<void>>();
  const save = () => {
    const one = Promise.withResolvers<void>();
    running.add(one);
    trackSave(one.promise);
    return one;
  };
  const run = (milliseconds = 0) =>
    act(async () => {
      await vi.advanceTimersByTimeAsync(milliseconds);
    });
  const call = (hook: ReturnType<typeof renderLogOut>) =>
    act(() => {
      void hook.result.current.handleLogOut();
    });
  const sentWithKeepalive = () => {
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({ method: 'POST', keepalive: true });
  };

  beforeEach(() => {
    vi.useFakeTimers();
    reply(204);
  });
  afterEach(async () => {
    for (const one of running) one.resolve();
    running.clear();
    await run(10_000);
    vi.useRealTimers();
  });

  it('sends the sign-out after the save and its follow-up (AC-6)', async () => {
    const first = save();
    const hook = renderLogOut();
    call(hook);
    await run(100);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(isSigningOut()).toBe(true);
    const followUp = save();
    first.resolve();
    await run();
    expect(fetchMock).not.toHaveBeenCalled();

    followUp.resolve();
    await run();

    sentWithKeepalive();
  });

  it('sends it also when the save fails (AC-6)', async () => {
    const one = save();
    call(renderLogOut());
    await run(100);
    expect(fetchMock).not.toHaveBeenCalled();

    one.reject(new Error('save failed'));
    await run();

    sentWithKeepalive();
  });

  it('sends it at once when no save runs (AC-6)', async () => {
    call(renderLogOut());
    await run();

    sentWithKeepalive();
  });

  it('sends it once at 5 s when a save never ends (AC-6)', async () => {
    save();
    call(renderLogOut());
    await run(4999);
    expect(fetchMock).not.toHaveBeenCalled();

    await run(1);
    await run(5000);

    sentWithKeepalive();
  });

  it('sends it at once on pagehide during the wait (AC-6)', async () => {
    save();
    call(renderLogOut());
    await run(100);
    expect(fetchMock).not.toHaveBeenCalled();

    act(() => void window.dispatchEvent(new Event('pagehide')));
    await run();

    sentWithKeepalive();
  });

  it('sends one for two calls during the wait (AC-6)', async () => {
    const one = save();
    const hook = renderLogOut();
    call(hook);
    call(hook);
    await run(100);
    expect(fetchMock).not.toHaveBeenCalled();

    one.resolve();
    await run();

    sentWithKeepalive();
  });

  it('clears "signing out" when the sign-out fails (AC-6)', async () => {
    reply(403);
    const one = save();
    call(renderLogOut());
    await run();
    expect(isSigningOut()).toBe(true);

    one.resolve();
    await run();

    expect(isSigningOut()).toBe(false);
    expect(showErrorToast).toHaveBeenCalledTimes(1);
  });
});
