import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { Activity, type ReactNode } from 'react';
import { dismissErrorToast, showErrorToast } from '@/components/ui/error-toast';
import { getMessages, I18nProvider } from '@/features/i18n';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';
import { useGoalState } from './use-goal-state';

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
const text = getMessages('en');

let mode: 'visible' | 'hidden' = 'visible';
let title: HTMLElement;

const bff = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });
const done = () => fetchMock.mockResolvedValue(bff(200, { id: 'g-1' }));
const fails = () => fetchMock.mockResolvedValue(bff(500, { code: 'unexpected' }));
const projectArchived = () => fetchMock.mockResolvedValue(bff(409, { code: 'project_archived' }));

function renderState({ archived = false }: { archived?: boolean } = {}) {
  const client = new QueryClient();
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  const wrapper = ({ children }: { children: ReactNode }) => (
    <I18nProvider locale="en" messages={getMessages('en')}>
      <LeaveGuardProvider>
        <QueryClientProvider client={client}>
          <Activity mode={mode}>{children}</Activity>
        </QueryClientProvider>
      </LeaveGuardProvider>
    </I18nProvider>
  );
  const hook = renderHook(({ current }) => useGoalState({ id: 'g-1', archived: current }), {
    wrapper,
    initialProps: { current: archived },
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
  return (hook: Hook, archived?: boolean) =>
    act(async () => {
      if (archived !== undefined) hook.rerender({ current: archived });
      finish();
    });
}
const run = (hook: Hook, action: 'archive' | 'restore') =>
  act(async () => {
    await hook.result.current[action]();
  });
const waitForRefresh = () => waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
const hideAndShow = (hook: Hook, archived = false) => {
  mode = 'hidden';
  hook.rerender({ current: archived });
  mode = 'visible';
  hook.rerender({ current: archived });
};

beforeEach(() => {
  mode = 'visible';
  for (const mock of [showMock, dismissMock, fetchMock, refresh, locationReplace]) mock.mockReset();
  showMock.mockReturnValue('toast-1');
  vi.stubGlobal('fetch', fetchMock);
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: { pathname: '/en/goals/g-1', search: '', replace: locationReplace },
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

describe('useGoalState dialog (AC-1, AC-2)', () => {
  it('starts closed, idle and without an error (AC-1)', () => {
    const { result } = renderState();

    expect(result.current.dialogOpen).toBe(false);
    expect(result.current.isBusy).toBe(false);
    expect(result.current.hasArchiveError).toBe(false);
  });

  it('opens and closes the dialog and sends nothing (AC-2)', () => {
    const { result } = renderState();

    act(() => result.current.openDialog());
    expect(result.current.dialogOpen).toBe(true);
    act(() => result.current.closeDialog());

    expect(result.current.dialogOpen).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
  });

  it('returns focus to the Archive button after a close by the user (AC-2)', () => {
    const { result } = renderState();
    const button = document.body.appendChild(document.createElement('button'));
    result.current.archiveButton.current = button;
    act(() => result.current.openDialog());
    act(() => result.current.closeDialog());
    const event = new Event('focus', { cancelable: true });

    act(() => result.current.onCloseFocus(event));

    expect(event.defaultPrevented).toBe(true);
    expect(button).toHaveFocus();
    expect(title).not.toHaveFocus();
    button.remove();
  });

  it('focuses the title after a close by the user when the Archive button no longer exists (AC-2, NFR-005)', () => {
    const { result } = renderState();
    result.current.archiveButton.current = null;
    act(() => result.current.openDialog());
    act(() => result.current.closeDialog());

    act(() => result.current.onCloseFocus(new Event('focus', { cancelable: true })));

    expect(title).toHaveFocus();
  });
});

describe('useGoalState Archive done (AC-2, AC-5)', () => {
  it('POSTs the archive route once per call, even for two calls in one tick (AC-5)', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const hook = renderState();

    await act(async () => {
      void hook.result.current.archive();
      void hook.result.current.archive();
      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/goals/g-1/archive');
    expect((fetchMock.mock.calls[0]?.[1] as RequestInit).method).toBe('POST');
    expect(hook.result.current.isBusy).toBe(true);
  });

  it.each([true, false])(
    'keeps the dialog open and busy until the re-read ends, then closes it with the title focused and no toast, when the page then shows archived=%s (AC-2)',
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

  it('focuses the title, not the Archive button, after a close the hook made, even if the button came back (AC-2, NFR-005)', async () => {
    done();
    const end = holdRefresh();
    const hook = renderState();
    const button = document.body.appendChild(document.createElement('button'));
    hook.result.current.archiveButton.current = button;
    act(() => hook.result.current.openDialog());
    await run(hook, 'archive');
    await waitForRefresh();
    await end(hook, true);
    const event = new Event('focus', { cancelable: true });

    act(() => hook.result.current.onCloseFocus(event));

    expect(event.defaultPrevented).toBe(true);
    expect(title).toHaveFocus();
    expect(button).not.toHaveFocus();
    button.remove();
  });

  it('invalidates no query, as no Goals query exists (spec Out of scope)', async () => {
    done();
    const end = holdRefresh();
    const hook = renderState();

    await run(hook, 'archive');
    await waitForRefresh();
    await end(hook, true);

    expect(hook.invalidate).not.toHaveBeenCalled();
  });
});

describe('useGoalState Archive failure (AC-2)', () => {
  it.each([
    ['a 400', () => fetchMock.mockResolvedValue(bff(400, { code: 'validation_failed' }))],
    ['a 403', () => fetchMock.mockResolvedValue(bff(403, { code: 'forbidden' }))],
    ['a 404', () => fetchMock.mockResolvedValue(bff(404, { code: 'goal_not_found' }))],
    ['a 500', fails],
    ['a network error', () => fetchMock.mockRejectedValue(new TypeError('network'))],
  ])(
    'shows the alert at once and keeps the dialog open after %s while the page still shows Active (AC-2)',
    async (_name, arrange) => {
      arrange();
      const end = holdRefresh();
      const hook = renderState();
      act(() => hook.result.current.openDialog());

      await run(hook, 'archive');
      await waitForRefresh();
      expect(hook.result.current.hasArchiveError).toBe(true);
      expect(hook.result.current.isBusy).toBe(true);
      await end(hook);

      expect(hook.result.current.dialogOpen).toBe(true);
      expect(hook.result.current.hasArchiveError).toBe(true);
      expect(hook.result.current.isBusy).toBe(false);
      expect(showMock).not.toHaveBeenCalled();
      expect(title).not.toHaveFocus();
      expect(refresh).toHaveBeenCalledTimes(1);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );

  it('closes the dialog, focuses the title and shows a destructive toast when the re-read shows Archived (AC-2)', async () => {
    fails();
    const end = holdRefresh();
    const hook = renderState();
    act(() => hook.result.current.openDialog());

    await run(hook, 'archive');
    await waitForRefresh();
    await end(hook, true);

    expect(hook.result.current.dialogOpen).toBe(false);
    expect(hook.result.current.hasArchiveError).toBe(false);
    expect(title).toHaveFocus();
    expect(showMock).toHaveBeenCalledExactlyOnceWith({
      tone: 'destructive',
      title: "Couldn't archive the goal. Try again.",
    });
  });

  it('clears the alert when the user confirms again, and sends the second request (AC-2)', async () => {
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
});

describe('useGoalState Archive project_archived (AC-6, D-03-28)', () => {
  it('shows no alert and no toast and keeps the dialog open until the re-read ends (AC-6)', async () => {
    projectArchived();
    const end = holdRefresh();
    const hook = renderState();
    act(() => hook.result.current.openDialog());

    await run(hook, 'archive');
    await waitForRefresh();

    expect(hook.result.current.hasArchiveError).toBe(false);
    expect(hook.result.current.dialogOpen).toBe(true);
    expect(hook.result.current.isBusy).toBe(true);
    expect(showMock).not.toHaveBeenCalled();
    await end(hook);
  });

  it('then closes the dialog, focuses the title and only afterwards shows the warning toast (AC-6)', async () => {
    projectArchived();
    const end = holdRefresh();
    const hook = renderState();
    const focusAtToast: Array<Element | null> = [];
    showMock.mockImplementation(() => {
      focusAtToast.push(document.activeElement);
      return 'toast-1';
    });
    act(() => hook.result.current.openDialog());
    await run(hook, 'archive');
    await waitForRefresh();

    await end(hook);

    expect(hook.result.current.dialogOpen).toBe(false);
    expect(hook.result.current.hasArchiveError).toBe(false);
    expect(title).toHaveFocus();
    expect(showMock).toHaveBeenCalledExactlyOnceWith({
      tone: 'warning',
      title: "This goal's project was archived, so the goal wasn't archived.",
    });
    expect(focusAtToast).toEqual([title]);
  });

  it('keeps the focus on the title after the Radix close, whatever the Archive button is (AC-6)', async () => {
    projectArchived();
    const end = holdRefresh();
    const hook = renderState();
    const button = document.body.appendChild(document.createElement('button'));
    hook.result.current.archiveButton.current = button;
    act(() => hook.result.current.openDialog());
    await run(hook, 'archive');
    await waitForRefresh();
    await end(hook);

    act(() => hook.result.current.onCloseFocus(new Event('focus', { cancelable: true })));

    expect(title).toHaveFocus();
    button.remove();
  });
});

describe('useGoalState Restore (AC-3, AC-5)', () => {
  it('POSTs the restore route once per call and opens no dialog (AC-5)', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const hook = renderState({ archived: true });

    await act(async () => {
      void hook.result.current.restore();
      void hook.result.current.restore();
      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/goals/g-1/restore');
    expect((fetchMock.mock.calls[0]?.[1] as RequestInit).method).toBe('POST');
    expect(hook.result.current.dialogOpen).toBe(false);
    expect(hook.result.current.isBusy).toBe(true);
  });

  it('focuses the title only after the re-read ends and shows no toast (AC-3)', async () => {
    done();
    const end = holdRefresh();
    const hook = renderState({ archived: true });

    await run(hook, 'restore');
    await waitForRefresh();
    expect(hook.result.current.isBusy).toBe(true);
    expect(title).not.toHaveFocus();

    await end(hook, false);

    expect(hook.result.current.isBusy).toBe(false);
    expect(showMock).not.toHaveBeenCalled();
    expect(title).toHaveFocus();
    expect(hook.invalidate).not.toHaveBeenCalled();
  });

  it('shows a destructive toast now, re-reads once and does not retry on a failure (AC-3)', async () => {
    fails();
    const end = holdRefresh();
    const hook = renderState({ archived: true });

    await run(hook, 'restore');
    await waitForRefresh();
    expect(showMock).toHaveBeenCalledExactlyOnceWith({
      tone: 'destructive',
      title: text.errors.unexpected,
    });
    await end(hook, true);

    expect(refresh).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(hook.result.current.isBusy).toBe(false);
    expect(title).not.toHaveFocus();
  });

  it('focuses the title after a failure when the re-read shows the Goal not archived (AC-3)', async () => {
    fails();
    const end = holdRefresh();
    const hook = renderState({ archived: true });

    await run(hook, 'restore');
    await waitForRefresh();
    await end(hook, false);

    expect(title).toHaveFocus();
    expect(showMock).toHaveBeenCalledTimes(1);
  });

  it('dismisses the earlier toast when Restore is tried again (AC-3)', async () => {
    fails();
    const end = holdRefresh();
    const hook = renderState({ archived: true });
    await run(hook, 'restore');
    await waitForRefresh();
    await end(hook, true);
    refresh.mockReset();
    holdRefresh();

    await run(hook, 'restore');

    expect(dismissMock).toHaveBeenCalledWith('toast-1');
  });
});

describe('useGoalState Restore project_archived (AC-6, D-03-28)', () => {
  it('shows the warning toast at once (no modal is open), then re-reads (AC-6)', async () => {
    projectArchived();
    const end = holdRefresh();
    const hook = renderState({ archived: true });

    await run(hook, 'restore');
    await waitForRefresh();

    expect(showMock).toHaveBeenCalledExactlyOnceWith({
      tone: 'warning',
      title: "This goal's project was archived, so the goal wasn't restored.",
    });
    expect(hook.result.current.isBusy).toBe(true);
    await end(hook, true);
  });

  it('keeps the focus where it is when the re-read still shows the Goal archived (AC-6)', async () => {
    projectArchived();
    const end = holdRefresh();
    const hook = renderState({ archived: true });

    await run(hook, 'restore');
    await waitForRefresh();
    await end(hook, true);

    expect(title).not.toHaveFocus();
    expect(hook.result.current.isBusy).toBe(false);
    expect(showMock).toHaveBeenCalledTimes(1);
  });

  it('focuses the title when the re-read shows the Goal not archived (AC-6)', async () => {
    projectArchived();
    const end = holdRefresh();
    const hook = renderState({ archived: true });

    await run(hook, 'restore');
    await waitForRefresh();
    await end(hook, false);

    expect(title).toHaveFocus();
  });
});

describe.each(['archive', 'restore'] as const)('useGoalState %s session ended (AC-2)', (action) => {
  it.each(['session_expired', 'session_invalid', 'session_missing'])(
    'redirects on a 401 %s, re-reads nothing, shows no toast and invalidates nothing',
    async (code) => {
      fetchMock.mockResolvedValue(bff(401, { code }));
      holdRefresh();
      const hook = renderState({ archived: action === 'restore' });

      await run(hook, action);
      await waitFor(() => expect(locationReplace).toHaveBeenCalledTimes(1));

      expect(refresh).not.toHaveBeenCalled();
      expect(showMock).not.toHaveBeenCalled();
      expect(hook.invalidate).not.toHaveBeenCalled();
    },
  );
});

describe('useGoalState lock and Activity (AC-5)', () => {
  it('starts no second call until the re-read ends (AC-5)', async () => {
    done();
    const end = holdRefresh();
    const hook = renderState();
    await run(hook, 'archive');
    await waitForRefresh();

    await run(hook, 'archive');
    await run(hook, 'restore');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    await end(hook, true);
    done();
    holdRefresh();
    await run(hook, 'restore');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('closes the dialog and clears the alert when the page is shown again (AC-2)', async () => {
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

  it('drops an outcome that arrives while the page is hidden (AC-2)', async () => {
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
      answer(bff(409, { code: 'project_archived' }));
      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    expect(refresh).not.toHaveBeenCalled();
    expect(showMock).not.toHaveBeenCalled();
    expect(hook.result.current.dialogOpen).toBe(false);
  });
});
