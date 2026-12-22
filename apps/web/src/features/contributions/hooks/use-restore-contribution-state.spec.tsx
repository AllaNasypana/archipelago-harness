import { QueryClient, QueryClientProvider, type DefaultOptions } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { Activity, type MouseEvent, type ReactNode } from 'react';
import { dismissErrorToast, showErrorToast } from '@/components/ui/error-toast';
import { getMessages, I18nProvider } from '@/features/i18n';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';
import { QUERY_DEFAULTS } from '@/providers/query-provider';
import { flush, goOffline, goOnline, networkDown, resetOnline, writeCalls } from '@/test/offline';
import { RestoreContribution } from '../components/restore-contribution';
import type { RestoreTarget } from '../types';
import { useRestoreContribution } from './use-restore-contribution';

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

const ROW = {
  id: 'c-1',
  goal: { id: 'g-1', name: 'Run', archived: true, completed: false },
  project: { id: 'p-1', name: 'Health Plan', archived: true },
};
let mode: 'visible' | 'hidden' = 'visible';
let title: HTMLElement;
let button: HTMLButtonElement;

const bff = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });

function renderOwner(defaultOptions?: DefaultOptions) {
  const client = new QueryClient({ defaultOptions });
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  const wrapper = ({ children }: { children: ReactNode }) => (
    <I18nProvider locale="en" messages={getMessages('en')}>
      <LeaveGuardProvider>
        <QueryClientProvider client={client}>
          <Activity mode={mode}>
            <RestoreContribution>{children}</RestoreContribution>
          </Activity>
        </QueryClientProvider>
      </LeaveGuardProvider>
    </I18nProvider>
  );
  const hook = renderHook(() => useRestoreContribution(), { wrapper });
  return { ...hook, invalidate };
}
type Hook = ReturnType<typeof renderOwner>;

/** The re-read stays pending until the returned function runs, as a real `router.refresh()` does. */
const heldRefreshes: Array<() => void> = [];
function holdRefresh() {
  let finish = () => {};
  refresh.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));
  heldRefreshes.push(() => finish());
  return () => act(async () => finish());
}
const restore = (hook: Hook, target: RestoreTarget = 'goal', el: HTMLElement = button) =>
  act(async () => {
    hook.result.current.restore(ROW, target, {
      currentTarget: el,
    } as unknown as MouseEvent<HTMLElement>);
    await Promise.resolve();
  });
const waitForRefresh = () => waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
const idle = (hook: Hook) => waitFor(() => expect(hook.result.current.pending).toBeNull());

beforeEach(() => {
  mode = 'visible';
  for (const mock of [showMock, dismissMock, fetchMock, refresh, locationReplace]) mock.mockReset();
  showMock.mockReturnValue('toast-1');
  vi.stubGlobal('fetch', fetchMock);
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: { pathname: '/en/contributions', search: '', replace: locationReplace },
  });
  title = document.body.appendChild(document.createElement('h1'));
  title.id = 'page-title';
  title.tabIndex = -1;
  button = document.body.appendChild(document.createElement('button'));
});
afterEach(async () => {
  await act(async () => heldRefreshes.splice(0).forEach((finish) => finish()));
  title.remove();
  button.remove();
  vi.unstubAllGlobals();
  Object.defineProperty(window, 'location', { configurable: true, value: originalLocation });
});

describe('RestoreContribution state: the call (US-04-14-web AC-3)', () => {
  it.each([
    ['goal', '/api/goals/g-1/restore'],
    ['project', '/api/projects/p-1/restore'],
  ] as const)(
    'POSTs the %s route of the row once, no body, even for two calls in one tick (AC-3)',
    async (target, url) => {
      fetchMock.mockReturnValue(new Promise(() => {}));
      const hook = renderOwner();

      await act(async () => {
        hook.result.current.restore(ROW, target, { currentTarget: button } as never);
        hook.result.current.restore(ROW, target, { currentTarget: button } as never);
        await new Promise((resolve) => setTimeout(resolve, 20));
      });

      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(fetchMock.mock.calls[0]?.[0]).toBe(url);
      expect((fetchMock.mock.calls[0]?.[1] as RequestInit).method).toBe('POST');
      expect(hook.result.current.pending).toEqual({ rowId: 'c-1', target });
    },
  );

  it('starts idle (AC-3)', () => {
    expect(renderOwner().result.current.pending).toBeNull();
  });

  it('invalidates the contributions, Goals List and Projects queries, then refreshes the page (AC-3, ADR-016 §6)', async () => {
    fetchMock.mockResolvedValue(bff(200, { id: 'g-1' }));
    const hook = renderOwner();

    await restore(hook);
    await waitForRefresh();
    await idle(hook);

    const keys = hook.invalidate.mock.calls.map(([filters]) => filters?.queryKey);
    expect(keys).toEqual(
      expect.arrayContaining([['contributions'], ['goals', 'list'], ['projects']]),
    );
    expect(keys).toHaveLength(3);
  });

  it('stays pending until every invalidation has finished, and refreshes only after them (AC-3)', async () => {
    fetchMock.mockResolvedValue(bff(200, { id: 'g-1' }));
    const finishers: Array<() => void> = [];
    const hook = renderOwner();
    hook.invalidate.mockImplementation(
      () => new Promise<void>((resolve) => finishers.push(() => resolve())),
    );

    await restore(hook);
    await waitFor(() => expect(hook.invalidate).toHaveBeenCalled());

    expect(hook.result.current.pending).toEqual({ rowId: 'c-1', target: 'goal' });
    expect(refresh).not.toHaveBeenCalled();
    await act(async () => {
      finishers.forEach((finish) => finish());
      await Promise.resolve();
    });
    await waitForRefresh();
  });

  it('stays pending and locked until the refresh ends, then clears and allows the next call (AC-3)', async () => {
    fetchMock.mockImplementation(async () => bff(200, { id: 'g-1' }));
    const end = holdRefresh();
    const hook = renderOwner();

    await restore(hook);
    await waitForRefresh();
    expect(hook.result.current.pending).toEqual({ rowId: 'c-1', target: 'goal' });
    await restore(hook, 'project');
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await end();
    expect(hook.result.current.pending).toBeNull();
    refresh.mockReset();
    await restore(hook, 'project');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('shows no notification on success and moves the focus to the page title once the button is gone (AC-3, FR-049)', async () => {
    fetchMock.mockResolvedValue(bff(200, { id: 'g-1' }));
    const end = holdRefresh();
    const hook = renderOwner();
    button.focus();

    await restore(hook);
    await waitForRefresh();
    button.remove();
    await end();

    expect(showMock).not.toHaveBeenCalled();
    expect(title).toHaveFocus();
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('treats a 200 for an entity already restored elsewhere as the same success (AC-3, D-02-22)', async () => {
    fetchMock.mockResolvedValue(bff(200, { id: 'p-1' }));
    const hook = renderOwner();

    await restore(hook, 'project');
    await waitForRefresh();
    await idle(hook);

    expect(showMock).not.toHaveBeenCalled();
  });

  it('dismisses the toast of the previous call when a new one starts (AC-3)', async () => {
    fetchMock.mockResolvedValueOnce(bff(500, { code: 'unexpected' }));
    const hook = renderOwner();
    await restore(hook);
    await waitFor(() => expect(showMock).toHaveBeenCalledTimes(1));
    await idle(hook);
    expect(dismissMock).not.toHaveBeenCalled();
    fetchMock.mockResolvedValueOnce(bff(200, { id: 'g-1' }));

    await restore(hook);

    expect(dismissMock).toHaveBeenCalledWith('toast-1');
  });
});

describe('RestoreContribution state: failures (US-04-14-web AC-4)', () => {
  it('shows the project-archived warning only after the re-read, and retries nothing (AC-4)', async () => {
    fetchMock.mockResolvedValue(bff(409, { code: 'project_archived' }));
    const end = holdRefresh();
    const hook = renderOwner();

    await restore(hook);
    await waitForRefresh();
    expect(showMock).not.toHaveBeenCalled();
    await end();

    expect(showMock).toHaveBeenCalledTimes(1);
    expect(showMock).toHaveBeenCalledWith({
      tone: 'warning',
      title: "This goal's project was archived, so the goal wasn't restored.",
    });
    expect(hook.result.current.pending).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(hook.invalidate).toHaveBeenCalledTimes(3);
  });

  it.each([
    ['a 500', () => fetchMock.mockResolvedValue(bff(500, { code: 'unexpected' }))],
    ['a network error', () => fetchMock.mockRejectedValue(new TypeError('network'))],
    [
      'a 401 the redirect does not take',
      () => fetchMock.mockResolvedValue(bff(401, { code: 'x' })),
    ],
  ])(
    'shows the destructive unexpected toast after the re-read for %s (AC-4)',
    async (_n, arrange) => {
      arrange();
      const end = holdRefresh();
      const hook = renderOwner();

      await restore(hook, 'project');
      await waitForRefresh();
      expect(showMock).not.toHaveBeenCalled();
      await end();

      expect(showMock).toHaveBeenCalledTimes(1);
      expect(showMock).toHaveBeenCalledWith({ tone: 'destructive', title: text.errors.unexpected });
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(hook.invalidate).toHaveBeenCalledTimes(3);
      expect(locationReplace).not.toHaveBeenCalled();
    },
  );

  it('keeps the focus on the clicked button when it is still shown (AC-4)', async () => {
    fetchMock.mockResolvedValue(bff(500, { code: 'unexpected' }));
    const end = holdRefresh();
    const hook = renderOwner();
    button.focus();

    await restore(hook);
    await waitForRefresh();
    await end();

    expect(button).toHaveFocus();
    expect(title).not.toHaveFocus();
  });

  it('moves the focus to the page title when the clicked button is gone (AC-4)', async () => {
    fetchMock.mockResolvedValue(bff(409, { code: 'project_archived' }));
    const end = holdRefresh();
    const hook = renderOwner();

    await restore(hook);
    await waitForRefresh();
    button.remove();
    await end();

    expect(title).toHaveFocus();
  });
});

describe('RestoreContribution state: session end and Activity (US-04-14-web AC-5)', () => {
  it.each(['session_invalid', 'session_expired', 'session_missing'])(
    'redirects on a 401 %s and does nothing else: no invalidation, no refresh, no toast, idle (AC-5)',
    async (code) => {
      fetchMock.mockResolvedValue(bff(401, { code }));
      const hook = renderOwner();

      await restore(hook);
      await idle(hook);

      expect(locationReplace).toHaveBeenCalledTimes(1);
      expect(hook.invalidate).not.toHaveBeenCalled();
      expect(refresh).not.toHaveBeenCalled();
      expect(showMock).not.toHaveBeenCalled();
      await restore(hook);
      expect(fetchMock).toHaveBeenCalledTimes(2);
    },
  );

  it('drops refresh, toast and focus when Activity hid the page during the call, but still invalidates (AC-3, AC-4)', async () => {
    let answer: (response: Response) => void = () => {};
    fetchMock.mockReturnValue(new Promise<Response>((resolve) => (answer = resolve)));
    const hook = renderOwner();
    await restore(hook);

    mode = 'hidden';
    hook.rerender();
    mode = 'visible';
    hook.rerender();
    await act(async () => {
      answer(bff(500, { code: 'unexpected' }));
      await new Promise((resolve) => setTimeout(resolve, 20));
    });

    expect(hook.invalidate).toHaveBeenCalledTimes(3);
    expect(refresh).not.toHaveBeenCalled();
    expect(showMock).not.toHaveBeenCalled();
    expect(title).not.toHaveFocus();
    expect(hook.result.current.pending).toBeNull();
  });
});

describe('RestoreContribution state while offline (US-00-36-web AC-4)', () => {
  afterEach(resetOnline);

  it.each(['goal', 'project'] as const)(
    'fails Restore %s at once with the destructive toast, no re-read, the focus kept, and sends nothing when the connection returns (AC-4)',
    async (target) => {
      fetchMock.mockImplementation(networkDown);
      const hook = renderOwner(QUERY_DEFAULTS);
      button.focus();
      goOffline();

      await restore(hook, target);

      await waitFor(() =>
        expect(showMock).toHaveBeenCalledExactlyOnceWith({
          tone: 'destructive',
          title: text.errors.unexpected,
        }),
      );
      await idle(hook);
      await act(flush);
      expect(refresh).not.toHaveBeenCalled();
      expect(button).toHaveFocus();
      expect(writeCalls(fetchMock)).toHaveLength(1);
      await restore(hook, target);
      await waitFor(() => expect(writeCalls(fetchMock)).toHaveLength(2));
      goOnline();
      await act(flush);
      expect(writeCalls(fetchMock)).toHaveLength(2);
      expect(refresh).not.toHaveBeenCalled();
    },
  );
});
