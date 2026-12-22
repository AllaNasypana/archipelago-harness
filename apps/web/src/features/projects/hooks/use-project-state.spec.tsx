import { QueryClient, QueryClientProvider, type DefaultOptions } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { Activity, type ReactNode } from 'react';
import { dismissErrorToast, showErrorToast } from '@/components/ui/error-toast';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { GOAL_LIST_QUERY_KEY } from '@/lib/utils/goal-list-query-key';
import { useProjectState } from './use-project-state';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';
import { QUERY_DEFAULTS } from '@/providers/query-provider';
import { flush, goOffline, goOnline, networkDown, resetOnline, writeCalls } from '@/test/offline';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn(), refresh }) }));
vi.mock('@/components/ui/error-toast', () => ({
  showErrorToast: vi.fn(),
  dismissErrorToast: vi.fn(),
}));

const fetchMock = vi.fn<typeof fetch>();
const showMock = vi.mocked(showErrorToast);
const dismissMock = vi.mocked(dismissErrorToast);
const locationReplace = vi.fn();
const originalLocation = window.location;

type Status = 'active' | 'archived';
let mode: 'visible' | 'hidden' = 'visible';
let title: HTMLElement;

const bff = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });
const done = () => fetchMock.mockResolvedValue(bff(200, { id: 'p-1' }));
const fails = () => fetchMock.mockResolvedValue(bff(500, { code: 'unexpected' }));

function renderState({
  status = 'active',
  locale = 'en',
  defaultOptions,
}: { status?: Status; locale?: Locale; defaultOptions?: DefaultOptions } = {}) {
  const client = new QueryClient({ defaultOptions });
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  const wrapper = ({ children }: { children: ReactNode }) => (
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <LeaveGuardProvider>
        <QueryClientProvider client={client}>
          <Activity mode={mode}>{children}</Activity>
        </QueryClientProvider>
      </LeaveGuardProvider>
    </I18nProvider>
  );
  const hook = renderHook(({ current }) => useProjectState({ id: 'p-1', status: current }), {
    wrapper,
    initialProps: { current: status },
  });
  return { ...hook, invalidate };
}
type Hook = ReturnType<typeof renderState>;

/** The re-read stays pending until the returned function runs, as a real `router.refresh()` does. */
const heldRefreshes: Array<() => void> = [];
function holdRefresh() {
  let finish = () => {};
  refresh.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));
  heldRefreshes.push(() => finish());
  return (hook: Hook, status?: Status) =>
    act(async () => {
      if (status) hook.rerender({ current: status });
      finish();
    });
}
const run = (hook: Hook, action: 'archive' | 'restore') =>
  act(async () => {
    await hook.result.current[action]();
  });
const waitForRefresh = () => waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
const hideAndShow = (hook: Hook) => {
  mode = 'hidden';
  hook.rerender({ current: 'active' });
  mode = 'visible';
  hook.rerender({ current: 'active' });
};
const unexpectedText = getMessages('en').errors.unexpected;

beforeEach(() => {
  mode = 'visible';
  for (const mock of [showMock, dismissMock, fetchMock, refresh, locationReplace]) mock.mockReset();
  showMock.mockReturnValue('toast-1');
  vi.stubGlobal('fetch', fetchMock);
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: { pathname: '/en/projects/p-1', search: '', replace: locationReplace },
  });
  title = document.body.appendChild(document.createElement('h1'));
  title.id = 'page-title';
  title.tabIndex = -1;
});
afterEach(async () => {
  // React runs async transitions one after another: a re-read left pending would hold the next test's.
  await act(async () => heldRefreshes.splice(0).forEach((finish) => finish()));
  title.remove();
  vi.unstubAllGlobals();
  Object.defineProperty(window, 'location', { configurable: true, value: originalLocation });
});

describe('useProjectState dialog (AC-1, AC-2)', () => {
  it('starts closed, idle and without an error (AC-1)', () => {
    const { result } = renderState();

    expect(result.current.dialogOpen).toBe(false);
    expect(result.current.isBusy).toBe(false);
    expect(result.current.hasArchiveError).toBe(false);
  });

  it('opens and closes the dialog and sends nothing (AC-1, AC-2)', () => {
    const { result } = renderState();

    act(() => result.current.openDialog());
    expect(result.current.dialogOpen).toBe(true);
    act(() => result.current.closeDialog());

    expect(result.current.dialogOpen).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
  });

  it('returns focus to the Archive button after a close that is not a success (AC-2, C3)', () => {
    const { result } = renderState();
    const button = document.body.appendChild(document.createElement('button'));
    result.current.archiveButton.current = button;
    act(() => result.current.openDialog());
    act(() => result.current.closeDialog());

    act(() => result.current.onCloseFocus(new Event('focus', { cancelable: true })));

    expect(button).toHaveFocus();
    button.remove();
  });
});

describe('useProjectState Archive success (AC-3)', () => {
  it('POSTs the archive route once per call, even for two calls in one tick (AC-3)', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const hook = renderState();

    await act(async () => {
      void hook.result.current.archive();
      void hook.result.current.archive();
      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/projects/p-1/archive');
    expect((fetchMock.mock.calls[0]?.[1] as RequestInit).method).toBe('POST');
    expect(hook.result.current.isBusy).toBe(true);
  });

  it.each(['archived', 'active'] as const)(
    'keeps the dialog open and busy until the re-read ends, then closes it with the title focused and no toast, when the page then shows %s (AC-3)',
    async (shown) => {
      done();
      const end = holdRefresh();
      const hook = renderState();
      act(() => hook.result.current.openDialog());

      await run(hook, 'archive');
      await waitForRefresh();
      expect(hook.result.current.dialogOpen).toBe(true);
      expect(hook.result.current.isBusy).toBe(true);
      expect(title).not.toHaveFocus();

      await end(hook, shown);

      expect(hook.result.current.dialogOpen).toBe(false);
      expect(hook.result.current.isBusy).toBe(false);
      expect(hook.result.current.hasArchiveError).toBe(false);
      expect(title).toHaveFocus();
      expect(showMock).not.toHaveBeenCalled();
      expect(refresh).toHaveBeenCalledTimes(1);
    },
  );

  it('tells Radix not to return focus to the trigger after a success close (AC-3, C3)', async () => {
    done();
    const end = holdRefresh();
    const hook = renderState();
    act(() => hook.result.current.openDialog());
    await run(hook, 'archive');
    await waitForRefresh();
    await end(hook, 'archived');
    const event = new Event('focus', { cancelable: true });

    act(() => hook.result.current.onCloseFocus(event));

    expect(event.defaultPrevented).toBe(true);
    expect(title).toHaveFocus();
  });

  it('invalidates the projects queries once the call is settled (AC-5)', async () => {
    done();
    holdRefresh();
    const hook = renderState();

    await run(hook, 'archive');

    await waitFor(() =>
      expect(hook.invalidate).toHaveBeenCalledWith(
        expect.objectContaining({ queryKey: ['projects'] }),
      ),
    );
  });
});

describe('useProjectState Archive failure (AC-3, AC-6)', () => {
  it('keeps the dialog open with the alert and re-reads once when the page still shows Active (AC-3)', async () => {
    fails();
    const end = holdRefresh();
    const hook = renderState();
    act(() => hook.result.current.openDialog());

    await run(hook, 'archive');
    await waitForRefresh();
    expect(hook.result.current.isBusy).toBe(true);
    await end(hook);

    expect(hook.result.current.dialogOpen).toBe(true);
    expect(hook.result.current.hasArchiveError).toBe(true);
    expect(hook.result.current.isBusy).toBe(false);
    expect(showMock).not.toHaveBeenCalled();
    expect(title).not.toHaveFocus();
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('closes the dialog, focuses the title and keeps a destructive toast when the re-read shows Archived (AC-3, C2)', async () => {
    fails();
    const end = holdRefresh();
    const hook = renderState();
    act(() => hook.result.current.openDialog());

    await run(hook, 'archive');
    await waitForRefresh();
    await end(hook, 'archived');

    expect(hook.result.current.dialogOpen).toBe(false);
    expect(hook.result.current.hasArchiveError).toBe(false);
    expect(title).toHaveFocus();
    expect(showMock).toHaveBeenCalledExactlyOnceWith({
      tone: 'destructive',
      title: "Couldn't archive the project. Try again.",
    });
  });

  it('clears the alert when the user confirms again, and sends the second request (AC-3)', async () => {
    fails();
    const end = holdRefresh();
    const hook = renderState();
    act(() => hook.result.current.openDialog());
    await run(hook, 'archive');
    await waitForRefresh();
    await end(hook);
    expect(hook.result.current.hasArchiveError).toBe(true);
    done();
    refresh.mockReset();
    holdRefresh();

    await run(hook, 'archive');

    expect(hook.result.current.hasArchiveError).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('never repeats the failed request by itself (AC-6)', async () => {
    fails();
    const end = holdRefresh();
    const hook = renderState();

    await run(hook, 'archive');
    await waitForRefresh();
    await end(hook);

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('invalidates the projects queries after a failure too (AC-5)', async () => {
    fails();
    holdRefresh();
    const hook = renderState();

    await run(hook, 'archive');

    await waitFor(() =>
      expect(hook.invalidate).toHaveBeenCalledWith(
        expect.objectContaining({ queryKey: ['projects'] }),
      ),
    );
  });
});

describe('useProjectState Restore (AC-4)', () => {
  it('POSTs the restore route once per call and opens no dialog (AC-4)', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const hook = renderState({ status: 'archived' });

    await act(async () => {
      void hook.result.current.restore();
      void hook.result.current.restore();
      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/projects/p-1/restore');
    expect((fetchMock.mock.calls[0]?.[1] as RequestInit).method).toBe('POST');
    expect(hook.result.current.dialogOpen).toBe(false);
    expect(hook.result.current.isBusy).toBe(true);
  });

  it('focuses the title only after the re-read ends and shows no toast (AC-4)', async () => {
    done();
    const end = holdRefresh();
    const hook = renderState({ status: 'archived' });

    await run(hook, 'restore');
    await waitForRefresh();
    expect(hook.result.current.isBusy).toBe(true);

    await end(hook, 'active');
    hook.rerender({ current: 'active' });

    expect(hook.result.current.isBusy).toBe(false);
    expect(showMock).not.toHaveBeenCalled();
    expect(title).toHaveFocus();
  });

  it('shows a destructive toast, re-reads once and shows no success toast on a failure (AC-4)', async () => {
    fails();
    const end = holdRefresh();
    const hook = renderState({ status: 'archived' });

    await run(hook, 'restore');
    await waitForRefresh();
    await end(hook);

    expect(showMock).toHaveBeenCalledExactlyOnceWith({
      tone: 'destructive',
      title: unexpectedText,
    });
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(hook.result.current.isBusy).toBe(false);
  });

  it('focuses the title after a failure when the re-read shows Active (AC-4)', async () => {
    fails();
    const end = holdRefresh();
    const hook = renderState({ status: 'archived' });

    await run(hook, 'restore');
    await waitForRefresh();
    await end(hook, 'active');

    expect(title).toHaveFocus();
    expect(showMock).toHaveBeenCalledTimes(1);
  });

  it('moves no focus after a failure when the re-read still shows Archived (AC-4)', async () => {
    fails();
    const end = holdRefresh();
    const hook = renderState({ status: 'archived' });

    await run(hook, 'restore');
    await waitForRefresh();
    await end(hook, 'archived');

    expect(title).not.toHaveFocus();
  });

  it('dismisses the earlier error toast when Restore is tried again (AC-4)', async () => {
    fails();
    const end = holdRefresh();
    const hook = renderState({ status: 'archived' });
    await run(hook, 'restore');
    await waitForRefresh();
    await end(hook);
    refresh.mockReset();
    holdRefresh();

    await run(hook, 'restore');

    expect(dismissMock).toHaveBeenCalledWith('toast-1');
  });

  it('invalidates the projects queries after a success (AC-5)', async () => {
    done();
    holdRefresh();
    const hook = renderState({ status: 'archived' });

    await run(hook, 'restore');

    await waitFor(() =>
      expect(hook.invalidate).toHaveBeenCalledWith(
        expect.objectContaining({ queryKey: ['projects'] }),
      ),
    );
  });
});

describe.each(['archive', 'restore'] as const)(
  'useProjectState %s session ended (AC-6)',
  (action) => {
    it.each(['session_expired', 'session_invalid', 'session_missing'])(
      'redirects on a 401 %s, re-reads nothing, shows no toast and invalidates nothing',
      async (code) => {
        fetchMock.mockResolvedValue(bff(401, { code }));
        holdRefresh();
        const hook = renderState({ status: action === 'archive' ? 'active' : 'archived' });

        await run(hook, action);
        await waitFor(() => expect(locationReplace).toHaveBeenCalledTimes(1));

        expect(refresh).not.toHaveBeenCalled();
        expect(showMock).not.toHaveBeenCalled();
        expect(hook.invalidate).not.toHaveBeenCalled();
      },
    );
  },
);

describe('useProjectState hidden by Activity (AC-2, AC-3)', () => {
  it('closes the dialog and clears the alert when the page is shown again (AC-3)', async () => {
    fails();
    const end = holdRefresh();
    const hook = renderState();
    act(() => hook.result.current.openDialog());
    await run(hook, 'archive');
    await waitForRefresh();
    await end(hook);
    expect(hook.result.current.hasArchiveError).toBe(true);

    hideAndShow(hook);

    expect(hook.result.current.dialogOpen).toBe(false);
    expect(hook.result.current.hasArchiveError).toBe(false);
  });

  it('drops an outcome that arrives while the page is hidden (AC-3)', async () => {
    let answer: (response: Response) => void = () => {};
    fetchMock.mockReturnValue(new Promise<Response>((resolve) => (answer = resolve)));
    holdRefresh();
    const hook = renderState();
    act(() => hook.result.current.openDialog());
    await act(async () => {
      void hook.result.current.archive();
    });

    hideAndShow(hook);
    await act(async () => {
      answer(bff(200, { id: 'p-1' }));
      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    expect(refresh).not.toHaveBeenCalled();
    expect(showMock).not.toHaveBeenCalled();
    expect(hook.result.current.dialogOpen).toBe(false);
  });
});

describe('useProjectState invalidates the Goals List (US-03-16-web AC-7)', () => {
  it.each([
    ['archive', 'active', done],
    ['restore', 'archived', done],
    ['archive', 'active', fails],
  ] as const)('after %s from %s settles (AC-7)', async (action, status, arrange) => {
    arrange();
    holdRefresh();
    const hook = renderState({ status });

    await run(hook, action);

    await waitFor(() =>
      expect(hook.invalidate).toHaveBeenCalledWith({ queryKey: GOAL_LIST_QUERY_KEY }),
    );
  });

  it('does not touch the Goals List on a 401 session end (AC-7)', async () => {
    fetchMock.mockResolvedValue(bff(401, { code: 'session_expired' }));
    holdRefresh();
    const hook = renderState();

    await run(hook, 'archive');
    await waitFor(() => expect(locationReplace).toHaveBeenCalledTimes(1));

    expect(hook.invalidate).not.toHaveBeenCalledWith({ queryKey: GOAL_LIST_QUERY_KEY });
  });
});

describe('useProjectState while offline (US-00-36-web AC-4)', () => {
  afterEach(resetOnline);

  const start = (hook: Hook, action: 'archive' | 'restore') =>
    act(() => {
      void hook.result.current[action]();
    });

  it('fails Archive at once with the alert in the open dialog, no re-read, and sends nothing when the connection returns (AC-4)', async () => {
    fetchMock.mockImplementation(networkDown);
    const hook = renderState({ defaultOptions: QUERY_DEFAULTS });
    act(() => hook.result.current.openDialog());
    goOffline();

    start(hook, 'archive');

    await waitFor(() => expect(hook.result.current.hasArchiveError).toBe(true));
    await act(flush);
    expect(hook.result.current.dialogOpen).toBe(true);
    expect(hook.result.current.isBusy).toBe(false);
    expect(refresh).not.toHaveBeenCalled();
    expect(showMock).not.toHaveBeenCalled();
    expect(writeCalls(fetchMock)).toHaveLength(1);
    goOnline();
    await act(flush);
    expect(writeCalls(fetchMock)).toHaveLength(1);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('accepts a second Archive after the failure and sends it (AC-4)', async () => {
    fetchMock.mockImplementation(networkDown);
    const hook = renderState({ defaultOptions: QUERY_DEFAULTS });
    act(() => hook.result.current.openDialog());
    goOffline();
    start(hook, 'archive');
    await waitFor(() => expect(hook.result.current.hasArchiveError).toBe(true));
    await act(flush);

    start(hook, 'archive');

    await waitFor(() => expect(writeCalls(fetchMock)).toHaveLength(2));
    expect(refresh).not.toHaveBeenCalled();
  });

  it('fails Restore at once with the destructive toast, no re-read, and sends nothing when the connection returns (AC-4)', async () => {
    fetchMock.mockImplementation(networkDown);
    const hook = renderState({ status: 'archived', defaultOptions: QUERY_DEFAULTS });
    goOffline();

    start(hook, 'restore');

    await waitFor(() =>
      expect(showMock).toHaveBeenCalledExactlyOnceWith({
        tone: 'destructive',
        title: unexpectedText,
      }),
    );
    await act(flush);
    expect(hook.result.current.isBusy).toBe(false);
    expect(refresh).not.toHaveBeenCalled();
    expect(writeCalls(fetchMock)).toHaveLength(1);
    start(hook, 'restore');
    await waitFor(() => expect(writeCalls(fetchMock)).toHaveLength(2));
    goOnline();
    await act(flush);
    expect(writeCalls(fetchMock)).toHaveLength(2);
    expect(refresh).not.toHaveBeenCalled();
  });
});
