import { act, screen, waitFor, within } from '@testing-library/react';
import { showErrorToast } from '@/components/ui/error-toast';
import {
  bff,
  renderLiveRestore,
  restoreCalls,
  restoreRow,
  routeRestore,
  rowOf,
  type LiveRows,
} from '@/test/restore-contribution-harness';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh, push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/components/ui/error-toast', () => ({
  showErrorToast: vi.fn(),
  dismissErrorToast: vi.fn(),
}));

const fetchMock = vi.fn<typeof fetch>();
let live: LiveRows;

beforeEach(() => {
  vi.clearAllMocks();
  fetchMock.mockReset();
  refresh.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  window.history.replaceState({}, '', '/en/contributions');
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const names = (tr: HTMLElement) =>
  within(tr)
    .queryAllByRole('button')
    .map((b) => b.getAttribute('aria-label'));
const hasActions = (tr: HTMLElement) =>
  within(tr).queryAllByRole('button', { name: /^(Edit|Delete):/ }).length === 2;

describe('Restore from a Contribution row, live (US-04-14-web AC-2, AC-3, AC-4, AC-6)', () => {
  it('Restore Project first, then Restore Goal, each re-reading the rows, with no notification (AC-2, AC-3)', async () => {
    live = { rows: [restoreRow(1)] };
    routeRestore(fetchMock, live);
    const { user, invalidate } = renderLiveRestore();
    const first = await rowOf(1);
    expect(names(first)).toEqual(['Restore Project “Project 1”']);
    expect(within(first).getByText('Goal and project archived')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Restore Project “Project 1”' }));

    await waitFor(() => expect(within(first).getByText('Goal archived')).toBeVisible());
    expect(names(await rowOf(1))).toEqual(['Restore Goal “Goal 1”']);
    expect(restoreCalls(fetchMock).map(([url]) => url)).toEqual(['/api/projects/p-1/restore']);
    expect(invalidate).toHaveBeenCalledTimes(3);
    expect(refresh).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Restore Goal “Goal 1”' }));

    await waitFor(async () => expect(hasActions(await rowOf(1))).toBe(true));
    expect(restoreCalls(fetchMock).map(([url]) => url)).toEqual([
      '/api/projects/p-1/restore',
      '/api/goals/g-1/restore',
    ]);
    expect(screen.queryByText(/archived/)).toBeNull();
    expect(showErrorToast).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('gives a row back Edit and Delete after Restore Goal, and the focus goes to the page title (AC-1, AC-3)', async () => {
    live = { rows: [restoreRow(1, { projectArchived: false })] };
    routeRestore(fetchMock, live);
    const { user } = renderLiveRestore();
    await rowOf(1);

    await user.click(screen.getByRole('button', { name: 'Restore Goal “Goal 1”' }));

    await waitFor(async () => expect(hasActions(await rowOf(1))).toBe(true));
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Contributions' })).toHaveFocus(),
    );
    expect(showErrorToast).not.toHaveBeenCalled();
  });

  it('restoring a Project updates every row of it at once; a finalized row stays Finalized only (AC-2, AC-6)', async () => {
    live = {
      rows: [
        restoreRow(1, { goalArchived: false }),
        restoreRow(2, { goalArchived: false, weekFinalized: true }),
      ],
    };
    routeRestore(fetchMock, live);
    const { user } = renderLiveRestore();
    const finalized = await rowOf(2);
    expect(within(finalized).getByText('Finalized')).toBeVisible();
    expect(within(finalized).queryAllByRole('button')).toHaveLength(0);

    await user.click(screen.getByRole('button', { name: 'Restore Project “Project 1”' }));

    await waitFor(async () => expect(hasActions(await rowOf(1))).toBe(true));
    const after = await rowOf(2);
    expect(within(after).getByText('Finalized')).toBeVisible();
    expect(within(after).queryByText(/archived/)).toBeNull();
    expect(within(after).queryAllByRole('button')).toHaveLength(0);
  });

  it('shows a Completed Goal row as Completed, with no action, after Restore Goal, and the focus goes to the page title (US-05-17-web AC-4, F2)', async () => {
    live = { rows: [restoreRow(1, { projectArchived: false, goalCompleted: true })] };
    routeRestore(fetchMock, live);
    const { user } = renderLiveRestore();
    const before = await rowOf(1);
    expect(names(before)).toEqual(['Restore Goal “Goal 1”']);
    expect(within(before).queryByText('Completed')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Restore Goal “Goal 1”' }));

    await waitFor(async () => expect(within(await rowOf(1)).getByText('Completed')).toBeVisible());
    const after = await rowOf(1);
    expect(within(after).queryAllByRole('button')).toHaveLength(0);
    expect(within(after).queryByText(/archived/)).toBeNull();
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Contributions' })).toHaveFocus(),
    );
    expect(showErrorToast).not.toHaveBeenCalled();
  });

  it('shows the warning toast and offers Restore Project when Restore Goal answers project_archived (AC-4)', async () => {
    live = { rows: [restoreRow(1, { projectArchived: false })] };
    routeRestore(fetchMock, live, { goal: () => bff(409, { code: 'project_archived' }) });
    const { user } = renderLiveRestore();
    await rowOf(1);
    live.rows = [restoreRow(1)];

    await user.click(screen.getByRole('button', { name: 'Restore Goal “Goal 1”' }));

    await waitFor(() =>
      expect(showErrorToast).toHaveBeenCalledWith({
        tone: 'warning',
        title: "This goal's project was archived, so the goal wasn't restored.",
      }),
    );
    expect(screen.getByRole('button', { name: 'Restore Project “Project 1”' })).toBeVisible();
    expect(restoreCalls(fetchMock)).toHaveLength(1);
  });

  it('shows the destructive error toast and the same button again after a failure (AC-4)', async () => {
    live = { rows: [restoreRow(1, { projectArchived: false })] };
    routeRestore(fetchMock, live, { goal: () => bff(500, { code: 'unexpected' }) });
    const { user } = renderLiveRestore();
    await rowOf(1);

    await user.click(screen.getByRole('button', { name: 'Restore Goal “Goal 1”' }));

    await waitFor(() =>
      expect(showErrorToast).toHaveBeenCalledWith({
        tone: 'destructive',
        title: 'Something went wrong. Please try again.',
      }),
    );
    const button = screen.getByRole('button', { name: 'Restore Goal “Goal 1”' });
    expect(button).not.toHaveAttribute('aria-busy');
    expect(button).toHaveFocus();
  });

  it('shows the spinner on the clicked button only and aria-disabled on the others while it restores (AC-3)', async () => {
    live = {
      rows: [restoreRow(1, { projectArchived: false }), restoreRow(2, { projectArchived: false })],
    };
    let finish: () => void = () => {};
    routeRestore(fetchMock, live, {
      goal: () =>
        new Promise<Response>((resolve) => (finish = () => resolve(bff(200, { id: 'g-1' })))),
    });
    const { user } = renderLiveRestore();
    await rowOf(2);

    await user.click(screen.getByRole('button', { name: 'Restore Goal “Goal 1”' }));

    const clicked = screen.getByRole('button', { name: /^Restore Goal “Goal 1”/ });
    const other = screen.getByRole('button', { name: /^Restore Goal “Goal 2”/ });
    await waitFor(() => expect(clicked).toHaveAttribute('aria-busy', 'true'));
    expect(other).toHaveAttribute('aria-disabled', 'true');
    expect(other).not.toHaveAttribute('aria-busy');
    await user.click(other);
    expect(restoreCalls(fetchMock)).toHaveLength(1);

    await act(async () => finish());
    await waitFor(async () => expect(hasActions(await rowOf(1))).toBe(true));
  });
});
