import { QueryClient, QueryClientProvider, type DefaultOptions } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { Activity, type ReactNode } from 'react';
import { dismissErrorToast, showErrorToast } from '@/components/ui/error-toast';
import { getMessages, I18nProvider } from '@/features/i18n';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';
import { QUERY_DEFAULTS } from '@/providers/query-provider';
import { flush, goOffline, goOnline, networkDown, resetOnline, writeCalls } from '@/test/offline';
import { CONTRIBUTIONS_QUERY_KEY } from '@/lib/utils/contributions-query-key';
import { GOAL_LIST_QUERY_KEY } from '@/lib/utils/goal-list-query-key';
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

type Props = {
  archived: boolean;
  canComplete: boolean;
  canReopen: boolean;
  hasRestore?: boolean;
};
function renderState(initial: Partial<Props> = {}, defaultOptions?: DefaultOptions) {
  const client = new QueryClient({ defaultOptions });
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
  let props: Props = { archived: false, canComplete: false, canReopen: false, ...initial };
  const hook = renderHook(
    (current: Props) =>
      useGoalState({ id: 'g-1', ...current, hasRestore: current.hasRestore ?? current.archived }),
    {
      wrapper,
      initialProps: props,
    },
  );
  /** Re-renders with what the re-read page now offers. */
  const show = (patch: Partial<Props>) => {
    props = { ...props, ...patch };
    hook.rerender(props);
  };
  return { ...hook, invalidate, show };
}
type Hook = ReturnType<typeof renderState>;

/** The re-read stays pending until the returned function runs, as a real `router.refresh()` does. */
const heldRefreshes: Array<() => void> = [];
function holdRefresh() {
  let finish = () => {};
  refresh.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));
  heldRefreshes.push(() => finish());
  return (hook: Hook, shown?: boolean | Partial<Props>) =>
    act(async () => {
      if (typeof shown === 'boolean') hook.show({ archived: shown });
      else if (shown) hook.show(shown);
      finish();
    });
}
const run = (hook: Hook, action: 'archive' | 'restore' | 'complete' | 'reopen') =>
  act(async () => {
    await hook.result.current[action]();
  });
const waitForRefresh = () => waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
const hideAndShow = (hook: Hook, archived = false) => {
  mode = 'hidden';
  hook.show({ archived });
  mode = 'visible';
  hook.show({ archived });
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

    expect(result.current.dialog).toBeNull();
    expect(result.current.isBusy).toBe(false);
    expect(result.current.hasDialogError).toBe(false);
  });

  it('opens and closes the dialog and sends nothing (AC-2)', () => {
    const { result } = renderState();

    act(() => result.current.openDialog('archive'));
    expect(result.current.dialog).toBe('archive');
    act(() => result.current.closeDialog());

    expect(result.current.dialog).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
  });

  it('returns focus to the Archive button after a close by the user (AC-2)', () => {
    const { result } = renderState();
    const button = document.body.appendChild(document.createElement('button'));
    result.current.archiveButton.current = button;
    act(() => result.current.openDialog('archive'));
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
    act(() => result.current.openDialog('archive'));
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
      act(() => hook.result.current.openDialog('archive'));

      await run(hook, 'archive');
      await waitForRefresh();
      expect(hook.result.current.dialog).toBe('archive');
      expect(hook.result.current.isBusy).toBe(true);
      expect(title).not.toHaveFocus();

      await end(hook, shown);

      expect(hook.result.current.dialog).toBeNull();
      expect(hook.result.current.isBusy).toBe(false);
      expect(hook.result.current.hasDialogError).toBe(false);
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
    act(() => hook.result.current.openDialog('archive'));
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

  it('invalidates the Goals List queries once the call is settled (AC-7)', async () => {
    done();
    const end = holdRefresh();
    const hook = renderState();

    await run(hook, 'archive');
    await waitForRefresh();
    await end(hook, true);

    expect(hook.invalidate).toHaveBeenCalledWith({ queryKey: GOAL_LIST_QUERY_KEY });
  });

  it('invalidates the Contributions queries once Complete is settled, so the rows of Goal Details lose Edit and Delete (D-05-16)', async () => {
    done();
    const end = holdRefresh();
    const hook = renderState({ canComplete: true });

    await run(hook, 'complete');
    await waitForRefresh();
    await end(hook, { canComplete: false, canReopen: true });

    expect(hook.invalidate).toHaveBeenCalledWith({ queryKey: CONTRIBUTIONS_QUERY_KEY });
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
      act(() => hook.result.current.openDialog('archive'));

      await run(hook, 'archive');
      await waitForRefresh();
      expect(hook.result.current.hasDialogError).toBe(true);
      expect(hook.result.current.isBusy).toBe(true);
      await end(hook);

      expect(hook.result.current.dialog).toBe('archive');
      expect(hook.result.current.hasDialogError).toBe(true);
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
    act(() => hook.result.current.openDialog('archive'));

    await run(hook, 'archive');
    await waitForRefresh();
    await end(hook, true);

    expect(hook.result.current.dialog).toBeNull();
    expect(hook.result.current.hasDialogError).toBe(false);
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
    act(() => hook.result.current.openDialog('archive'));
    await run(hook, 'archive');
    await waitForRefresh();
    await end(hook);
    expect(hook.result.current.hasDialogError).toBe(true);
    done();
    refresh.mockReset();
    holdRefresh();

    await run(hook, 'archive');

    expect(hook.result.current.hasDialogError).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe('useGoalState Archive project_archived (AC-6, D-03-28)', () => {
  it('shows no alert and no toast and keeps the dialog open until the re-read ends (AC-6)', async () => {
    projectArchived();
    const end = holdRefresh();
    const hook = renderState();
    act(() => hook.result.current.openDialog('archive'));

    await run(hook, 'archive');
    await waitForRefresh();

    expect(hook.result.current.hasDialogError).toBe(false);
    expect(hook.result.current.dialog).toBe('archive');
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
    act(() => hook.result.current.openDialog('archive'));
    await run(hook, 'archive');
    await waitForRefresh();

    await end(hook);

    expect(hook.result.current.dialog).toBeNull();
    expect(hook.result.current.hasDialogError).toBe(false);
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
    act(() => hook.result.current.openDialog('archive'));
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
    expect(hook.result.current.dialog).toBeNull();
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
    expect(hook.invalidate).toHaveBeenCalledWith({ queryKey: GOAL_LIST_QUERY_KEY });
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

describe('useGoalState Restore gone from the re-read page (AC-1)', () => {
  it('focuses the title after a failure when the Goal stays archived but Restore Goal is no longer offered', async () => {
    fails();
    const end = holdRefresh();
    const hook = renderState({ archived: true });

    await run(hook, 'restore');
    await waitForRefresh();
    expect(title).not.toHaveFocus();
    await end(hook, { archived: true, hasRestore: false });

    expect(title).toHaveFocus();
    expect(showMock).toHaveBeenCalledTimes(1);
  });

  it('keeps the focus where it is after a failure while Restore Goal is still offered', async () => {
    fails();
    const end = holdRefresh();
    const hook = renderState({ archived: true });

    await run(hook, 'restore');
    await waitForRefresh();
    await end(hook, { archived: true, hasRestore: true });

    expect(title).not.toHaveFocus();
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
    act(() => hook.result.current.openDialog('archive'));
    await run(hook, 'archive');
    await waitForRefresh();
    await end(hook);
    expect(hook.result.current.hasDialogError).toBe(true);

    hideAndShow(hook);

    expect(hook.result.current.dialog).toBeNull();
    expect(hook.result.current.hasDialogError).toBe(false);
  });

  it('drops an outcome that arrives while the page is hidden (AC-2)', async () => {
    let answer: (response: Response) => void = () => {};
    fetchMock.mockReturnValue(new Promise<Response>((resolve) => (answer = resolve)));
    holdRefresh();
    const hook = renderState();
    act(() => hook.result.current.openDialog('archive'));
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
    expect(hook.result.current.dialog).toBeNull();
  });
});

const goalArchived = () => fetchMock.mockResolvedValue(bff(409, { code: 'goal_archived' }));
const belowHundred = () =>
  fetchMock.mockResolvedValue(bff(409, { code: 'goal_progress_below_100' }));
const COMPLETE_ERROR = "Couldn't mark the goal as completed. Try again.";

describe('useGoalState Complete dialog and done (US-03-08-web AC-2, AC-3, AC-8)', () => {
  it('opens the complete dialog without sending anything, and closing returns focus to the Mark as Completed button (AC-2)', () => {
    const { result } = renderState({ canComplete: true });
    const button = document.body.appendChild(document.createElement('button'));
    result.current.completeButton.current = button;

    act(() => result.current.openDialog('complete'));
    expect(result.current.dialog).toBe('complete');
    act(() => result.current.closeDialog());
    act(() => result.current.onCloseFocus(new Event('focus', { cancelable: true })));

    expect(result.current.dialog).toBeNull();
    expect(button).toHaveFocus();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
    button.remove();
  });

  it('focuses the title after a user close when the Mark as Completed button no longer exists (AC-2)', () => {
    const { result } = renderState({ canComplete: true });
    result.current.completeButton.current = null;
    act(() => result.current.openDialog('complete'));
    act(() => result.current.closeDialog());

    act(() => result.current.onCloseFocus(new Event('focus', { cancelable: true })));

    expect(title).toHaveFocus();
  });

  it('POSTs the complete route once, even for two calls in one tick (AC-8)', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const hook = renderState({ canComplete: true });

    await act(async () => {
      void hook.result.current.complete();
      void hook.result.current.complete();
      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/goals/g-1/complete');
    expect((fetchMock.mock.calls[0]?.[1] as RequestInit).method).toBe('POST');
    expect(hook.result.current.isBusy).toBe(true);
  });

  it('keeps the dialog open and busy until the re-read ends, then closes it with the title focused and no toast (AC-3, AC-8)', async () => {
    done();
    const end = holdRefresh();
    const hook = renderState({ canComplete: true });
    act(() => hook.result.current.openDialog('complete'));

    await run(hook, 'complete');
    await waitForRefresh();
    expect(hook.result.current.dialog).toBe('complete');
    expect(hook.result.current.isBusy).toBe(true);
    expect(title).not.toHaveFocus();
    await end(hook, { canComplete: false, canReopen: true });

    expect(hook.result.current.dialog).toBeNull();
    expect(hook.result.current.hasDialogError).toBe(false);
    expect(hook.result.current.isBusy).toBe(false);
    expect(title).toHaveFocus();
    expect(showMock).not.toHaveBeenCalled();
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(hook.invalidate).toHaveBeenCalledWith({ queryKey: GOAL_LIST_QUERY_KEY });
  });

  it('focuses the title, not the trigger, after a close the hook made (AC-3)', async () => {
    done();
    const end = holdRefresh();
    const hook = renderState({ canComplete: true });
    const button = document.body.appendChild(document.createElement('button'));
    hook.result.current.completeButton.current = button;
    act(() => hook.result.current.openDialog('complete'));
    await run(hook, 'complete');
    await waitForRefresh();
    await end(hook, { canComplete: false, canReopen: true });

    act(() => hook.result.current.onCloseFocus(new Event('focus', { cancelable: true })));

    expect(title).toHaveFocus();
    expect(button).not.toHaveFocus();
    button.remove();
  });

  it('treats a 200 for a Goal already completed as done: the re-read state is shown (AC-8)', async () => {
    done();
    const end = holdRefresh();
    const hook = renderState({ canComplete: true });
    act(() => hook.result.current.openDialog('complete'));

    await run(hook, 'complete');
    await waitForRefresh();
    await end(hook, { canComplete: false, canReopen: true });

    expect(hook.result.current.dialog).toBeNull();
    expect(showMock).not.toHaveBeenCalled();
  });
});

describe('useGoalState Complete failure (AC-6)', () => {
  it.each([
    ['a 400', () => fetchMock.mockResolvedValue(bff(400, { code: 'validation_failed' }))],
    ['a 403', () => fetchMock.mockResolvedValue(bff(403, { code: 'forbidden' }))],
    ['a 404', () => fetchMock.mockResolvedValue(bff(404, { code: 'goal_not_found' }))],
    ['a 500', fails],
    ['a network error', () => fetchMock.mockRejectedValue(new TypeError('network'))],
  ])(
    'shows the alert at once and keeps the dialog open after %s while the page still offers Complete (AC-6)',
    async (_name, arrange) => {
      arrange();
      const end = holdRefresh();
      const hook = renderState({ canComplete: true });
      act(() => hook.result.current.openDialog('complete'));

      await run(hook, 'complete');
      await waitForRefresh();
      expect(hook.result.current.hasDialogError).toBe(true);
      expect(hook.result.current.isBusy).toBe(true);
      await end(hook);

      expect(hook.result.current.dialog).toBe('complete');
      expect(hook.result.current.hasDialogError).toBe(true);
      expect(hook.result.current.isBusy).toBe(false);
      expect(showMock).not.toHaveBeenCalled();
      expect(title).not.toHaveFocus();
      expect(refresh).toHaveBeenCalledTimes(1);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );

  it('closes the dialog, focuses the title and shows the destructive toast when the re-read no longer offers Complete (AC-6)', async () => {
    fails();
    const end = holdRefresh();
    const hook = renderState({ canComplete: true });
    act(() => hook.result.current.openDialog('complete'));

    await run(hook, 'complete');
    await waitForRefresh();
    await end(hook, { canComplete: false, canReopen: true });

    expect(hook.result.current.dialog).toBeNull();
    expect(hook.result.current.hasDialogError).toBe(false);
    expect(title).toHaveFocus();
    expect(showMock).toHaveBeenCalledExactlyOnceWith({
      tone: 'destructive',
      title: COMPLETE_ERROR,
    });
  });

  it('clears the alert on a second confirm and sends the second request (AC-6, AC-8)', async () => {
    fails();
    const end = holdRefresh();
    const hook = renderState({ canComplete: true });
    act(() => hook.result.current.openDialog('complete'));
    await run(hook, 'complete');
    await waitForRefresh();
    await end(hook);
    expect(hook.result.current.hasDialogError).toBe(true);
    done();
    refresh.mockReset();
    holdRefresh();

    await run(hook, 'complete');

    expect(hook.result.current.hasDialogError).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe('useGoalState Complete 409 (AC-7, D-03-08, D-03-30)', () => {
  it.each([
    [
      'project_archived',
      projectArchived,
      "This goal's project was archived, so the goal wasn't marked as completed.",
    ],
    [
      'goal_archived',
      goalArchived,
      "This goal was changed elsewhere, so it wasn't marked as completed.",
    ],
    [
      'goal_progress_below_100',
      belowHundred,
      "This goal was changed elsewhere, so it wasn't marked as completed.",
    ],
  ])(
    '%s: no alert and no toast while the dialog is open; after the re-read the dialog closes, the title is focused and only then the warning toast shows',
    async (_code, arrange, message) => {
      arrange();
      const end = holdRefresh();
      const hook = renderState({ canComplete: true });
      const focusAtToast: Array<Element | null> = [];
      showMock.mockImplementation(() => {
        focusAtToast.push(document.activeElement);
        return 'toast-1';
      });
      act(() => hook.result.current.openDialog('complete'));

      await run(hook, 'complete');
      await waitForRefresh();
      expect(hook.result.current.hasDialogError).toBe(false);
      expect(hook.result.current.dialog).toBe('complete');
      expect(showMock).not.toHaveBeenCalled();
      await end(hook, { canComplete: false });

      expect(hook.result.current.dialog).toBeNull();
      expect(title).toHaveFocus();
      expect(showMock).toHaveBeenCalledExactlyOnceWith({ tone: 'warning', title: message });
      expect(focusAtToast).toEqual([title]);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );

  it('closes the dialog and shows the toast even when the re-read still offers Complete (AC-7)', async () => {
    belowHundred();
    const end = holdRefresh();
    const hook = renderState({ canComplete: true });
    act(() => hook.result.current.openDialog('complete'));
    await run(hook, 'complete');
    await waitForRefresh();

    await end(hook);

    expect(hook.result.current.dialog).toBeNull();
    expect(title).toHaveFocus();
    expect(showMock).toHaveBeenCalledTimes(1);
  });

  it('keeps the focus on the title after the Radix close (AC-7)', async () => {
    projectArchived();
    const end = holdRefresh();
    const hook = renderState({ canComplete: true });
    const button = document.body.appendChild(document.createElement('button'));
    hook.result.current.completeButton.current = button;
    act(() => hook.result.current.openDialog('complete'));
    await run(hook, 'complete');
    await waitForRefresh();
    await end(hook, { canComplete: false });

    act(() => hook.result.current.onCloseFocus(new Event('focus', { cancelable: true })));

    expect(title).toHaveFocus();
    button.remove();
  });
});

describe('useGoalState Reopen (AC-5, AC-6, AC-7, AC-8)', () => {
  it('POSTs the reopen route once per call and opens no dialog (AC-5, AC-8)', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const hook = renderState({ canReopen: true });

    await act(async () => {
      void hook.result.current.reopen();
      void hook.result.current.reopen();
      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/goals/g-1/reopen');
    expect((fetchMock.mock.calls[0]?.[1] as RequestInit).method).toBe('POST');
    expect(hook.result.current.dialog).toBeNull();
    expect(hook.result.current.isBusy).toBe(true);
  });

  it('focuses the title only after the re-read ends and shows no toast (AC-5)', async () => {
    done();
    const end = holdRefresh();
    const hook = renderState({ canReopen: true });

    await run(hook, 'reopen');
    await waitForRefresh();
    expect(title).not.toHaveFocus();
    await end(hook, { canReopen: false, canComplete: true });

    expect(hook.result.current.isBusy).toBe(false);
    expect(showMock).not.toHaveBeenCalled();
    expect(title).toHaveFocus();
    expect(hook.invalidate).toHaveBeenCalledWith({ queryKey: GOAL_LIST_QUERY_KEY });
  });

  it('shows the destructive toast now, re-reads once, never retries and keeps the focus off the title while Reopen is still offered (AC-6)', async () => {
    fails();
    const end = holdRefresh();
    const hook = renderState({ canReopen: true });

    await run(hook, 'reopen');
    await waitForRefresh();
    expect(showMock).toHaveBeenCalledExactlyOnceWith({
      tone: 'destructive',
      title: text.errors.unexpected,
    });
    await end(hook);

    expect(refresh).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(hook.result.current.isBusy).toBe(false);
    expect(title).not.toHaveFocus();
  });

  it('focuses the title after a failure when the re-read no longer offers Reopen (AC-6)', async () => {
    fails();
    const end = holdRefresh();
    const hook = renderState({ canReopen: true });

    await run(hook, 'reopen');
    await waitForRefresh();
    await end(hook, { canReopen: false });

    expect(title).toHaveFocus();
    expect(showMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    [
      'project_archived',
      projectArchived,
      "This goal's project was archived, so the goal wasn't reopened.",
    ],
    ['goal_archived', goalArchived, "This goal was changed elsewhere, so it wasn't reopened."],
  ])(
    '%s: shows the warning toast at once (no modal is open), then re-reads once (AC-7)',
    async (_code, arrange, message) => {
      arrange();
      const end = holdRefresh();
      const hook = renderState({ canReopen: true });

      await run(hook, 'reopen');
      await waitForRefresh();

      expect(showMock).toHaveBeenCalledExactlyOnceWith({ tone: 'warning', title: message });
      expect(hook.result.current.isBusy).toBe(true);
      await end(hook, { canReopen: false });
      expect(refresh).toHaveBeenCalledTimes(1);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );

  it('keeps the focus where it is after a 409 when the re-read still offers Reopen (AC-7)', async () => {
    goalArchived();
    const end = holdRefresh();
    const hook = renderState({ canReopen: true });

    await run(hook, 'reopen');
    await waitForRefresh();
    await end(hook);

    expect(title).not.toHaveFocus();
  });

  it('moves the focus to the title after a 409 when the re-read no longer offers Reopen (AC-7)', async () => {
    goalArchived();
    const end = holdRefresh();
    const hook = renderState({ canReopen: true });

    await run(hook, 'reopen');
    await waitForRefresh();
    await end(hook, { canReopen: false });

    expect(title).toHaveFocus();
  });

  it('dismisses the earlier toast when Reopen is tried again (AC-6)', async () => {
    fails();
    const end = holdRefresh();
    const hook = renderState({ canReopen: true });
    await run(hook, 'reopen');
    await waitForRefresh();
    await end(hook);
    refresh.mockReset();
    holdRefresh();

    await run(hook, 'reopen');

    expect(dismissMock).toHaveBeenCalledWith('toast-1');
  });

  it.each(['complete', 'reopen'] as const)(
    'starts no second call until the re-read ends after %s, and then allows one (AC-8)',
    async (action) => {
      done();
      const end = holdRefresh();
      const hook = renderState({ canComplete: true, canReopen: true });
      await run(hook, action);
      await waitForRefresh();

      await run(hook, 'complete');
      await run(hook, 'reopen');
      await run(hook, 'archive');

      expect(fetchMock).toHaveBeenCalledTimes(1);
      await end(hook, { canComplete: true, canReopen: true });
      done();
      holdRefresh();
      await run(hook, action);
      expect(fetchMock).toHaveBeenCalledTimes(2);
    },
  );
});

describe.each(['complete', 'reopen'] as const)('useGoalState %s session ended (AC-9)', (action) => {
  it.each(['session_expired', 'session_invalid', 'session_missing'])(
    'redirects on a 401 %s, re-reads nothing, shows no toast and invalidates nothing',
    async (code) => {
      fetchMock.mockResolvedValue(bff(401, { code }));
      holdRefresh();
      const hook = renderState({ canComplete: true, canReopen: true });

      await run(hook, action);
      await waitFor(() => expect(locationReplace).toHaveBeenCalledTimes(1));

      expect(refresh).not.toHaveBeenCalled();
      expect(showMock).not.toHaveBeenCalled();
      expect(hook.invalidate).not.toHaveBeenCalled();
    },
  );
});

describe('useGoalState Complete and Activity (AC-2)', () => {
  it('closes the complete dialog and clears the alert when the page is shown again', async () => {
    fails();
    const end = holdRefresh();
    const hook = renderState({ canComplete: true });
    act(() => hook.result.current.openDialog('complete'));
    await run(hook, 'complete');
    await waitForRefresh();
    await end(hook);
    expect(hook.result.current.hasDialogError).toBe(true);

    hideAndShow(hook);

    expect(hook.result.current.dialog).toBeNull();
    expect(hook.result.current.hasDialogError).toBe(false);
  });

  it('drops a Complete outcome that arrives while the page is hidden', async () => {
    let answer: (response: Response) => void = () => {};
    fetchMock.mockReturnValue(new Promise<Response>((resolve) => (answer = resolve)));
    holdRefresh();
    const hook = renderState({ canComplete: true });
    act(() => hook.result.current.openDialog('complete'));
    await act(async () => {
      void hook.result.current.complete();
    });

    hideAndShow(hook);
    await act(async () => {
      answer(bff(409, { code: 'goal_progress_below_100' }));
      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    expect(refresh).not.toHaveBeenCalled();
    expect(showMock).not.toHaveBeenCalled();
    expect(hook.result.current.dialog).toBeNull();
  });

  it('resets the dialog error when a dialog is opened again (AC-6)', async () => {
    fails();
    const end = holdRefresh();
    const hook = renderState({ canComplete: true });
    act(() => hook.result.current.openDialog('complete'));
    await run(hook, 'complete');
    await waitForRefresh();
    await end(hook);
    expect(hook.result.current.hasDialogError).toBe(true);

    act(() => hook.result.current.closeDialog());
    act(() => hook.result.current.openDialog('complete'));

    expect(hook.result.current.hasDialogError).toBe(false);
  });
});

describe('useGoalState busyAction (plan F4)', () => {
  it('reports which action is pending and clears it when the re-read ends', async () => {
    done();
    const end = holdRefresh();
    const hook = renderState({ canReopen: true });
    expect(hook.result.current.busyAction).toBeNull();

    await run(hook, 'reopen');
    await waitForRefresh();
    expect(hook.result.current.busyAction).toBe('reopen');
    await end(hook, { canReopen: false });

    expect(hook.result.current.busyAction).toBeNull();
  });
});

describe('useGoalState while offline (US-00-36-web AC-4)', () => {
  afterEach(resetOnline);

  const start = (hook: Hook, action: 'archive' | 'restore' | 'complete' | 'reopen') =>
    act(() => {
      void hook.result.current[action]();
    });

  it.each(['archive', 'complete'] as const)(
    'fails %s at once with the alert in the open dialog, no re-read, and sends nothing when the connection returns (AC-4)',
    async (action) => {
      fetchMock.mockImplementation(networkDown);
      const hook = renderState({ canComplete: true }, QUERY_DEFAULTS);
      act(() => hook.result.current.openDialog(action));
      goOffline();

      start(hook, action);

      await waitFor(() => expect(hook.result.current.hasDialogError).toBe(true));
      await act(flush);
      expect(hook.result.current.dialog).toBe(action);
      expect(hook.result.current.busyAction).toBeNull();
      expect(hook.result.current.isBusy).toBe(false);
      expect(refresh).not.toHaveBeenCalled();
      expect(showMock).not.toHaveBeenCalled();
      expect(writeCalls(fetchMock)).toHaveLength(1);
      start(hook, action);
      await waitFor(() => expect(writeCalls(fetchMock)).toHaveLength(2));
      goOnline();
      await act(flush);
      expect(writeCalls(fetchMock)).toHaveLength(2);
      expect(refresh).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['restore', { archived: true }],
    ['reopen', { canReopen: true }],
  ] as const)(
    'fails %s at once with the destructive toast, no re-read, and sends nothing when the connection returns (AC-4)',
    async (action, shown) => {
      fetchMock.mockImplementation(networkDown);
      const hook = renderState(shown, QUERY_DEFAULTS);
      goOffline();

      start(hook, action);

      await waitFor(() =>
        expect(showMock).toHaveBeenCalledExactlyOnceWith({
          tone: 'destructive',
          title: text.errors.unexpected,
        }),
      );
      await act(flush);
      expect(hook.result.current.busyAction).toBeNull();
      expect(hook.result.current.isBusy).toBe(false);
      expect(refresh).not.toHaveBeenCalled();
      expect(writeCalls(fetchMock)).toHaveLength(1);
      start(hook, action);
      await waitFor(() => expect(writeCalls(fetchMock)).toHaveLength(2));
      goOnline();
      await act(flush);
      expect(writeCalls(fetchMock)).toHaveLength(2);
      expect(refresh).not.toHaveBeenCalled();
    },
  );
});
