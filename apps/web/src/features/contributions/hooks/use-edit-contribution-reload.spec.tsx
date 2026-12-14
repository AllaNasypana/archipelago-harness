import { QueryClient, QueryClientProvider, type InfiniteData } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { getMessages, I18nProvider } from '@/features/i18n';
import { fakeLeaveGuard, guardWrapper } from '@/test/fake-leave-guard';
import type { LeaveGuard } from '@/providers/leave-guard-context';
import { contributionListQueryKey } from '../utils/contribution-list-query';
import { latestContributionsQueryKey } from '../utils/latest-contributions-query';
import type {
  ContributionListItem,
  ContributionListPage,
  EditableContribution,
  EditSection,
  LatestContributionsOutcome,
} from '../types';
import { useEditContributionReload } from './use-edit-contribution-reload';

const refresh = vi.fn();
let params = new URLSearchParams();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh, push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => params,
}));
vi.mock('@/components/ui/error-toast', () => ({
  showErrorToast: vi.fn(),
  dismissErrorToast: vi.fn(),
}));

const GOAL = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f';
const item = (extra: Partial<ContributionListItem> = {}): ContributionListItem => ({
  id: 'c-1',
  version: 4,
  date: '2026-12-03',
  durationMinutes: 150,
  note: 'Morning run',
  weekFinalized: false,
  goal: { id: GOAL, name: 'Run', archived: false, completed: false },
  project: { id: 'p-1', name: 'Health Plan', archived: false },
  ...extra,
});
const COMPLETED_GOAL = { id: GOAL, name: 'Run', archived: false, completed: true };
const OPENED: EditableContribution = item();
const data = (...items: ContributionListItem[]): InfiniteData<ContributionListPage> => ({
  pages: [{ items, nextCursor: null }],
  pageParams: [null],
});

let client: QueryClient;
let guard: LeaveGuard;
const reset = vi.fn();
const onDeleted = vi.fn();
const onUnchanged = vi.fn();
const putList = (list: InfiniteData<ContributionListPage>, filters = {}) =>
  client.setQueryData(contributionListQueryKey(filters), list);

function setup(section?: EditSection) {
  const Guard = guardWrapper(guard);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <I18nProvider locale="en" messages={getMessages('en')}>
      <Guard>
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      </Guard>
    </I18nProvider>
  );
  return renderHook(
    () => useEditContributionReload({ row: OPENED, reset, onDeleted, onUnchanged, section }),
    { wrapper },
  );
}
const stale = async (hook: ReturnType<typeof setup>) => {
  await act(async () => {
    await hook.result.current.handleStale();
  });
};

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  guard = fakeLeaveGuard();
  params = new URLSearchParams();
  vi.clearAllMocks();
});

describe('useEditContributionReload (US-04-13-web AC-2 to AC-5)', () => {
  it('starts on the opening row, unlocked, not stale and not re-reading (AC-2)', () => {
    const { result } = setup();

    expect(result.current.current).toBe(OPENED);
    expect(result.current).toMatchObject({
      isLocked: false,
      lockReason: null,
      isStale: false,
      isRereading: false,
    });
  });

  it('stale + a fresh row: replaces the current row, resets the form to it and stays stale, with no router refresh (AC-2)', async () => {
    putList(data(item({ version: 5, note: 'Changed elsewhere' })));
    const hook = setup();

    await stale(hook);

    await waitFor(() => expect(hook.result.current.current.version).toBe(5));
    expect(reset).toHaveBeenCalledTimes(1);
    expect(reset.mock.calls[0]?.[0]).toMatchObject({ id: 'c-1', version: 5 });
    expect(hook.result.current.isStale).toBe(true);
    expect(hook.result.current.isLocked).toBe(false);
    expect(onDeleted).not.toHaveBeenCalled();
    expect(onUnchanged).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
  });

  it('stale + a moved date: the current row carries the new date, the base of the cross-week line (AC-1, AC-2)', async () => {
    putList(data(item({ version: 5, date: '2026-12-09' })));
    const hook = setup();

    await stale(hook);

    await waitFor(() => expect(hook.result.current.current.date).toBe('2026-12-09'));
  });

  it.each([
    ['its week finalized', { weekFinalized: true }],
    ['its goal archived', { goal: { id: GOAL, name: 'Run', archived: true, completed: false } }],
    ['its project archived', { project: { id: 'p-1', name: 'Health Plan', archived: true } }],
  ] as const)('stale + a row with %s: replaces the row and locks (AC-3)', async (_name, extra) => {
    putList(data(item({ version: 5, ...extra })));
    const hook = setup();

    await stale(hook);

    await waitFor(() => expect(hook.result.current.isLocked).toBe(true));
    expect(hook.result.current.current.version).toBe(5);
    expect(reset).toHaveBeenCalledTimes(1);
  });

  it('stale + a row whose only restriction is Completed: locks with goal_completed (US-05-17-web AC-5)', async () => {
    putList(data(item({ version: 5, goal: COMPLETED_GOAL })));
    const hook = setup();

    await stale(hook);

    await waitFor(() => expect(hook.result.current.isLocked).toBe(true));
    expect(hook.result.current.lockReason).toBe('goal_completed');
  });

  it('stale + a finalized row that is also Completed: locks with other (US-05-17-web AC-5)', async () => {
    putList(data(item({ version: 5, weekFinalized: true, goal: COMPLETED_GOAL })));
    const hook = setup();

    await stale(hook);

    await waitFor(() => expect(hook.result.current.isLocked).toBe(true));
    expect(hook.result.current.lockReason).toBe('other');
  });

  it('stale + the row gone from the list: calls onDeleted once, no reset, no lock (AC-4)', async () => {
    putList(data(item({ id: 'c-2' })));
    const hook = setup();

    await stale(hook);

    await waitFor(() => expect(onDeleted).toHaveBeenCalledTimes(1));
    expect(reset).not.toHaveBeenCalled();
    expect(hook.result.current.isLocked).toBe(false);
  });

  it('stale + the same version: hands it to onUnchanged, keeps the row, clears the stale flag (AC-2)', async () => {
    putList(data(item()));
    const hook = setup();

    await stale(hook);

    await waitFor(() => expect(onUnchanged).toHaveBeenCalledTimes(1));
    expect(hook.result.current.current).toBe(OPENED);
    expect(hook.result.current.isStale).toBe(false);
    expect(reset).not.toHaveBeenCalled();
  });

  it('stale + no list in the cache (a failed re-read): unchanged, never deleted (AC-2)', async () => {
    const hook = setup();

    await stale(hook);

    await waitFor(() => expect(onUnchanged).toHaveBeenCalledTimes(1));
    expect(onDeleted).not.toHaveBeenCalled();
  });

  it('reads the list of the filters in the URL, not another cached list (AC-2)', async () => {
    params = new URLSearchParams({ goalId: GOAL });
    putList(data(item({ version: 9 })), { goalId: GOAL });
    putList(data(item({ version: 2 })), {});
    const hook = setup();

    await stale(hook);

    await waitFor(() => expect(hook.result.current.current.version).toBe(9));
  });

  it('does not read the list before the leave-guard sentinel is dropped (AC-2)', async () => {
    let drop: () => void = () => {};
    vi.mocked(guard.dropSentinel).mockReturnValue(new Promise<void>((resolve) => (drop = resolve)));
    putList(data(item({ version: 5 })));
    const hook = setup();

    let done!: Promise<void>;
    act(() => {
      done = hook.result.current.handleStale();
    });
    await waitFor(() => expect(guard.dropSentinel).toHaveBeenCalledTimes(1));
    expect(reset).not.toHaveBeenCalled();
    expect(hook.result.current.current).toBe(OPENED);

    await act(async () => {
      drop();
      await done;
    });
    await waitFor(() => expect(reset).toHaveBeenCalledTimes(1));
  });

  it('onSubmitStart clears the stale flag (AC-6)', async () => {
    putList(data(item({ version: 5 })));
    const hook = setup();
    await stale(hook);
    await waitFor(() => expect(hook.result.current.isStale).toBe(true));

    act(() => hook.result.current.onSubmitStart());

    expect(hook.result.current.isStale).toBe(false);
  });

  it.each(['goal_completed', 'other'] as const)(
    'lock(%s) locks with that reason without replacing the row (AC-3; US-05-17-web AC-2)',
    (reason) => {
      const hook = setup();

      act(() => hook.result.current.lock(reason));

      expect(hook.result.current.isLocked).toBe(true);
      expect(hook.result.current.lockReason).toBe(reason);
      expect(hook.result.current.current).toBe(OPENED);
    },
  );

  describe('handleWeekFinalized', () => {
    it.each([
      ['its week finalized', { weekFinalized: true }],
      ['its goal archived', { goal: { id: GOAL, name: 'Run', archived: true, completed: false } }],
    ] as const)(
      'answers "locked" and locks, keeping the row, for a row with %s (AC-3)',
      (_name, extra) => {
        putList(data(item({ version: 5, ...extra })));
        const hook = setup();

        let outcome: string | undefined;
        act(() => {
          outcome = hook.result.current.handleWeekFinalized();
        });

        expect(outcome).toBe('locked');
        expect(hook.result.current.isLocked).toBe(true);
        expect(hook.result.current.lockReason).toBe('other');
        expect(hook.result.current.current).toBe(OPENED);
        expect(reset).not.toHaveBeenCalled();
      },
    );

    it('answers "locked" with goal_completed for a row whose only restriction is Completed (US-05-17-web AC-5)', () => {
      putList(data(item({ version: 5, goal: COMPLETED_GOAL })));
      const hook = setup();

      let outcome: string | undefined;
      act(() => {
        outcome = hook.result.current.handleWeekFinalized();
      });

      expect(outcome).toBe('locked');
      expect(hook.result.current.lockReason).toBe('goal_completed');
    });

    it.each([
      ['an open row of a new version', () => putList(data(item({ version: 5 })))],
      ['an open row of the same version', () => putList(data(item()))],
      ['a row absent from the list the page shows (A1)', () => putList(data(item({ id: 'c-2' })))],
      ['no list in the cache', () => undefined],
    ])('answers "under_date", keeps the row and does not lock, for %s (AC-5)', (_name, arrange) => {
      arrange();
      const hook = setup();

      let outcome: string | undefined;
      act(() => {
        outcome = hook.result.current.handleWeekFinalized();
      });

      expect(outcome).toBe('under_date');
      expect(hook.result.current.isLocked).toBe(false);
      expect(hook.result.current.current).toBe(OPENED);
      expect(reset).not.toHaveBeenCalled();
      expect(onDeleted).not.toHaveBeenCalled();
    });
  });
});

describe('useEditContributionReload on a Goal Details section (US-05-19-web AC-4 to AC-6)', () => {
  const latest = { goalId: GOAL, to: '2026-12-10' };
  const onLeft = vi.fn();
  const section = { latest, onLeft };
  const putLatest = (outcome: LatestContributionsOutcome) =>
    client.setQueryData(latestContributionsQueryKey(latest), outcome);
  const items = (...rows: ContributionListItem[]): LatestContributionsOutcome => ({
    kind: 'items',
    items: rows,
  });

  beforeEach(() => onLeft.mockReset());

  it('stale + a fresh row of the section: replaces the row, resets the form, stays stale (AC-5)', async () => {
    putLatest(items(item({ version: 5, note: 'Changed elsewhere' })));
    const hook = setup(section);

    await stale(hook);

    await waitFor(() => expect(hook.result.current.current.version).toBe(5));
    expect(reset).toHaveBeenCalledTimes(1);
    expect(reset.mock.calls[0]?.[0]).toMatchObject({ id: 'c-1', version: 5 });
    expect(hook.result.current.isStale).toBe(true);
    expect(onLeft).not.toHaveBeenCalled();
    expect(onUnchanged).not.toHaveBeenCalled();
  });

  it('reads the section, not the list of the URL filters (AC-5)', async () => {
    putList(data(item({ version: 2 })));
    putLatest(items(item({ version: 9 })));
    const hook = setup(section);

    await stale(hook);

    await waitFor(() => expect(hook.result.current.current.version).toBe(9));
  });

  it('stale + a locked row of the section: replaces the row and locks (AC-5)', async () => {
    putLatest(items(item({ version: 5, weekFinalized: true })));
    const hook = setup(section);

    await stale(hook);

    await waitFor(() => expect(hook.result.current.isLocked).toBe(true));
    expect(hook.result.current.lockReason).toBe('other');
    expect(hook.result.current.current.version).toBe(5);
  });

  it('stale + a row whose only restriction is Completed: locks with goal_completed (AC-5)', async () => {
    putLatest(items(item({ version: 5, goal: COMPLETED_GOAL })));
    const hook = setup(section);

    await stale(hook);

    await waitFor(() => expect(hook.result.current.lockReason).toBe('goal_completed'));
  });

  it.each([
    ['the same version', () => putLatest(items(item()))],
    ['a failed read', () => putLatest({ kind: 'failed' })],
    ['no read', () => undefined],
  ])(
    'stale + %s: hands it to onUnchanged, keeps the row, no onLeft (AC-5)',
    async (_name, arrange) => {
      arrange();
      const hook = setup(section);

      await stale(hook);

      await waitFor(() => expect(onUnchanged).toHaveBeenCalledTimes(1));
      expect(onLeft).not.toHaveBeenCalled();
      expect(hook.result.current.current).toBe(OPENED);
      expect(reset).not.toHaveBeenCalled();
    },
  );

  it('stale + a read without the entry: calls onLeft once, no onUnchanged, no onDeleted, no reset, no lock (AC-6)', async () => {
    putLatest(items(item({ id: 'c-2' })));
    const hook = setup(section);

    await stale(hook);

    await waitFor(() => expect(onLeft).toHaveBeenCalledTimes(1));
    expect(onUnchanged).not.toHaveBeenCalled();
    expect(onDeleted).not.toHaveBeenCalled();
    expect(reset).not.toHaveBeenCalled();
    expect(hook.result.current.isLocked).toBe(false);
  });

  describe('handleWeekFinalized', () => {
    it.each([
      ['its week finalized', { weekFinalized: true }],
      ['its goal archived', { goal: { id: GOAL, name: 'Run', archived: true, completed: false } }],
    ] as const)('answers "locked" and locks for a section row with %s (AC-4)', (_name, extra) => {
      putLatest(items(item({ version: 5, ...extra })));
      const hook = setup(section);

      let outcome: string | undefined;
      act(() => {
        outcome = hook.result.current.handleWeekFinalized();
      });

      expect(outcome).toBe('locked');
      expect(hook.result.current.isLocked).toBe(true);
      expect(hook.result.current.current).toBe(OPENED);
    });

    it('answers "locked" with goal_completed for a row that is only Completed (AC-4)', () => {
      putLatest(items(item({ version: 5, goal: COMPLETED_GOAL })));
      const hook = setup(section);

      act(() => {
        hook.result.current.handleWeekFinalized();
      });

      expect(hook.result.current.lockReason).toBe('goal_completed');
    });

    it.each([
      ['an open row', () => putLatest(items(item({ version: 5 })))],
      ['the same version', () => putLatest(items(item()))],
      ['a row left the five (A1)', () => putLatest(items(item({ id: 'c-2' })))],
      ['a failed read', () => putLatest({ kind: 'failed' })],
      ['no read', () => undefined],
    ])('answers "under_date", no lock, no exit, for %s (AC-4)', (_name, arrange) => {
      arrange();
      const hook = setup(section);

      let outcome: string | undefined;
      act(() => {
        outcome = hook.result.current.handleWeekFinalized();
      });

      expect(outcome).toBe('under_date');
      expect(hook.result.current.isLocked).toBe(false);
      expect(onLeft).not.toHaveBeenCalled();
      expect(onDeleted).not.toHaveBeenCalled();
      expect(reset).not.toHaveBeenCalled();
    });
  });
});
