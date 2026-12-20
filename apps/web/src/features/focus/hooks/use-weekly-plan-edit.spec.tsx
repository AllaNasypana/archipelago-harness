import { act, renderHook, waitFor } from '@testing-library/react';
import { Activity, type ReactNode } from 'react';
import { toast } from 'sonner';
import type { PlanVersion } from '@/lib/api/get-weekly-plan';
import type { EligibleGoal } from '@/lib/api/list-eligible-goals';
import { focusPageTitle } from '@/lib/utils/focus-page-title';
import { getRereadSnapshot } from '@/lib/utils/page-reread-store';
import { planVersion } from '@/test/fixtures/weekly-plan';
import { fakeLeaveGuard, guardWrapper } from '@/test/fake-leave-guard';
import { TestProviders } from '@/test/render-with-i18n';
import { useWeeklyPlanEdit } from './use-weekly-plan-edit';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh, push: vi.fn(), replace: vi.fn() }),
}));
vi.mock('@/lib/utils/focus-page-title', () => ({ focusPageTitle: vi.fn() }));

const V2 = planVersion({ version: 2 });
const V3 = planVersion({ version: 3 });
const ELIGIBLE: EligibleGoal[] = [
  { goalId: 'goal-3', name: 'Run a marathon', projectId: 'project-1', projectName: 'Health' },
];

let mode: 'visible' | 'hidden' = 'visible';
const wrapper = ({ children }: { children: ReactNode }) => (
  <TestProviders>
    <Activity mode={mode}>{children}</Activity>
  </TestProviders>
);
type Live = { live: PlanVersion; eligible?: EligibleGoal[] | null };

/** `eligible` left out stands for the Goals the page read; `null` for a failed re-read. */
function renderEdit(plan: PlanVersion = V2) {
  return renderHook(
    ({ live, eligible }: Live) =>
      useWeeklyPlanEdit(live, eligible === undefined ? ELIGIBLE : eligible),
    { wrapper, initialProps: { live: plan } as Live },
  );
}
/** A re-read that stays pending until `finish` is called, as a slow `router.refresh()`. */
function slowRefresh() {
  let finish: () => void = () => {};
  refresh.mockImplementation(() => new Promise<void>((resolve) => (finish = resolve)));
  return () => act(async () => finish());
}
const isHeld = () => getRereadSnapshot().isHeld;

beforeEach(() => {
  mode = 'visible';
  refresh.mockReset();
  vi.mocked(focusPageTitle).mockReset();
});
afterEach(async () => {
  act(() => {
    toast.dismiss();
  });
  await waitFor(() => expect(toast.getToasts()).toHaveLength(0));
});

describe('useWeeklyPlanEdit open and cancel (US-06-07-web AC-1)', () => {
  it('starts closed, holding no re-read (AC-1)', () => {
    const { result } = renderEdit();

    expect(result.current.isOpen).toBe(false);
    expect(result.current.opened).toBeNull();
    expect(isHeld()).toBe(false);
  });

  it('opens on a snapshot of the live plan that later re-reads never change (AC-1)', () => {
    const { result, rerender } = renderEdit();

    act(() => result.current.open());
    expect(result.current.isOpen).toBe(true);
    expect(result.current.opened).toEqual(V2);
    expect(result.current.edit.current).toEqual(V2);
    expect(isHeld()).toBe(true);

    rerender({ live: V3 });

    expect(result.current.opened).toEqual(V2);
    expect(result.current.edit.current).toEqual(V2);
  });

  it('closes on cancel with no request and no title focus, and releases the hold (AC-1)', () => {
    const { result } = renderEdit();
    act(() => result.current.open());

    act(() => result.current.cancel());

    expect(result.current.isOpen).toBe(false);
    expect(result.current.opened).toBeNull();
    expect(refresh).not.toHaveBeenCalled();
    expect(focusPageTitle).not.toHaveBeenCalled();
    expect(isHeld()).toBe(false);
  });

  it('focuses Edit Plan after cancel (AC-1)', async () => {
    const { result } = renderEdit();
    const button = document.body.appendChild(document.createElement('button'));
    result.current.editRef.current = button;
    act(() => result.current.open());

    act(() => result.current.cancel());

    await waitFor(() => expect(button).toHaveFocus());
    button.remove();
  });
});

describe('useWeeklyPlanEdit saved (US-06-07-web AC-2, AC-3)', () => {
  it('re-reads once, stays open while the re-read is pending, then closes and focuses the title (AC-2)', async () => {
    const finish = slowRefresh();
    const { result, rerender } = renderEdit();
    act(() => result.current.open());

    act(() => result.current.edit.onSaved());

    expect(refresh).toHaveBeenCalledTimes(1);
    expect(result.current.isOpen).toBe(true);
    expect(focusPageTitle).not.toHaveBeenCalled();
    rerender({ live: V3 });
    await finish();
    await waitFor(() => expect(result.current.isOpen).toBe(false));
    expect(focusPageTitle).toHaveBeenCalledTimes(1);
    expect(toast.getToasts()).toHaveLength(0);
    expect(isHeld()).toBe(false);
  });

  it('closes after a re-read that brings the same version too, an order-only save (AC-3)', async () => {
    const finish = slowRefresh();
    const { result } = renderEdit();
    act(() => result.current.open());

    act(() => result.current.edit.onSaved());
    await finish();

    await waitFor(() => expect(result.current.isOpen).toBe(false));
    expect(focusPageTitle).toHaveBeenCalledTimes(1);
    expect(toast.getToasts()).toHaveLength(0);
  });
});

describe('useWeeklyPlanEdit conflict (US-06-07-web AC-5)', () => {
  it('raises the flag and re-reads once on stale; the form stays open (AC-5)', async () => {
    const finish = slowRefresh();
    const { result } = renderEdit();
    act(() => result.current.open());

    act(() => result.current.edit.onStale());

    expect(result.current.edit.isStale).toBe(true);
    expect(result.current.edit.isRereading).toBe(true);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(result.current.isOpen).toBe(true);
    expect(focusPageTitle).not.toHaveBeenCalled();
    await finish();
  });

  it('keeps the flag, the form and the opened version when the re-read brings a newer one (AC-5)', async () => {
    const finish = slowRefresh();
    const { result, rerender } = renderEdit();
    act(() => result.current.open());
    act(() => result.current.edit.onStale());

    rerender({ live: V3 });
    await finish();

    await waitFor(() => expect(result.current.edit.isRereading).toBe(false));
    expect(result.current.edit.isStale).toBe(true);
    expect(result.current.isOpen).toBe(true);
    expect(result.current.opened).toEqual(V2);
    expect(toast.getToasts()).toHaveLength(0);
  });

  it('Reload closes the form and focuses the title, with no request of its own (AC-5)', async () => {
    const finish = slowRefresh();
    const { result, rerender } = renderEdit();
    act(() => result.current.open());
    act(() => result.current.edit.onStale());
    rerender({ live: V3 });
    await finish();
    await waitFor(() => expect(result.current.edit.isRereading).toBe(false));

    act(() => result.current.edit.onReload());

    expect(result.current.isOpen).toBe(false);
    expect(result.current.edit.isStale).toBe(false);
    expect(focusPageTitle).toHaveBeenCalledTimes(1);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(isHeld()).toBe(false);
  });

  it('clears the flag, shows errors.unexpected and keeps the form when the re-read brings the same version (AC-5)', async () => {
    const finish = slowRefresh();
    const { result } = renderEdit();
    act(() => result.current.open());
    act(() => result.current.edit.onStale());

    await finish();

    await waitFor(() => expect(result.current.edit.isStale).toBe(false));
    await waitFor(() => expect(toast.getToasts()).toHaveLength(1));
    expect(result.current.isOpen).toBe(true);
    expect(focusPageTitle).not.toHaveBeenCalled();
  });
});

describe('useWeeklyPlanEdit held Goals (US-06-07-web AC-6, AC-7)', () => {
  it('hands the eligible Goals of the page to the form (AC-6)', () => {
    const { result } = renderEdit();

    expect(result.current.goals).toEqual(ELIGIBLE);
  });

  it('keeps the Goals it last had when a re-read brings none, and takes a newer list (AC-6)', () => {
    const { result, rerender } = renderEdit();

    rerender({ live: V2, eligible: null });
    expect(result.current.goals).toEqual(ELIGIBLE);

    const newer = [
      { goalId: 'goal-4', name: 'Save money', projectId: 'project-1', projectName: 'Finance' },
    ];
    rerender({ live: V2, eligible: newer });
    expect(result.current.goals).toEqual(newer);
    rerender({ live: V2, eligible: null });
    expect(result.current.goals).toEqual(newer);
  });

  it('holds none when the page never read any (AC-7)', () => {
    const { result } = renderEdit();
    const { result: none } = renderHook(() => useWeeklyPlanEdit(V2, null), { wrapper });

    expect(result.current.goals).not.toBeNull();
    expect(none.current.goals).toBeNull();
  });

  it('puts the focus on the page title on cancel when the page holds no eligible Goals now (AC-1, AC-7)', () => {
    const { result, rerender } = renderEdit();
    act(() => result.current.open());
    rerender({ live: V2, eligible: null });

    act(() => result.current.cancel());

    expect(result.current.isOpen).toBe(false);
    expect(focusPageTitle).toHaveBeenCalledTimes(1);
    expect(refresh).not.toHaveBeenCalled();
  });
});

describe('useWeeklyPlanEdit conflict against the opened version (US-06-07-web AC-5)', () => {
  it('keeps the warning when the live version moved on before the conflict and the re-read ends on it (AC-5)', async () => {
    const finish = slowRefresh();
    const { result, rerender } = renderEdit();
    act(() => result.current.open());
    rerender({ live: V3 });

    act(() => result.current.edit.onStale());
    await finish();

    await waitFor(() => expect(result.current.edit.isRereading).toBe(false));
    expect(result.current.edit.isStale).toBe(true);
    expect(result.current.isOpen).toBe(true);
    expect(toast.getToasts()).toHaveLength(0);
  });

  it('starts an Edit clean: open() clears a raised conflict and a pending toast check (AC-5)', async () => {
    const finish = slowRefresh();
    const { result } = renderEdit();
    act(() => result.current.open());
    act(() => result.current.edit.onStale());
    expect(result.current.edit.isStale).toBe(true);

    act(() => result.current.open());
    await finish();

    await waitFor(() => expect(result.current.edit.isRereading).toBe(false));
    expect(result.current.edit.isStale).toBe(false);
    expect(result.current.isOpen).toBe(true);
    expect(toast.getToasts()).toHaveLength(0);
  });
});

describe('useWeeklyPlanEdit an outcome after its form closed (US-06-07-web AC-5)', () => {
  type End = 'cancel' | 'reload' | 'hide';
  const ENDS: End[] = ['cancel', 'reload', 'hide'];
  /** The title focus the end itself makes: only Reload does. */
  const focusOf = (end: End) => (end === 'reload' ? 1 : 0);

  function endOf(end: End, view: ReturnType<typeof renderEdit>) {
    if (end === 'cancel') act(() => view.result.current.cancel());
    else if (end === 'reload') act(() => view.result.current.edit.onReload());
    else {
      mode = 'hidden';
      view.rerender({ live: V2 });
      mode = 'visible';
      view.rerender({ live: V2 });
    }
  }

  it.each(ENDS)(
    'a late stale after %s only re-reads: no warning, no toast, no focus (AC-5)',
    async (end) => {
      const finish = slowRefresh();
      const view = renderEdit();
      act(() => view.result.current.open());
      const { edit } = view.result.current;
      endOf(end, view);

      act(() => edit.onStale());
      await finish();

      await waitFor(() => expect(view.result.current.edit.isRereading).toBe(false));
      expect(refresh).toHaveBeenCalledTimes(1);
      expect(view.result.current.edit.isStale).toBe(false);
      expect(view.result.current.isOpen).toBe(false);
      expect(toast.getToasts()).toHaveLength(0);
      expect(focusPageTitle).toHaveBeenCalledTimes(focusOf(end));
    },
  );

  it.each(ENDS)(
    'a late saved after %s only re-reads and does not close or focus anything (AC-5)',
    async (end) => {
      const finish = slowRefresh();
      const view = renderEdit();
      act(() => view.result.current.open());
      const { edit } = view.result.current;
      endOf(end, view);

      act(() => edit.onSaved());
      await finish();

      await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
      expect(view.result.current.isOpen).toBe(false);
      expect(toast.getToasts()).toHaveLength(0);
      expect(focusPageTitle).toHaveBeenCalledTimes(focusOf(end));
    },
  );
});

describe('useWeeklyPlanEdit leave guard (US-06-08-web AC-1, AC-5, AC-6)', () => {
  function renderGuarded() {
    const guard = fakeLeaveGuard();
    const Guard = guardWrapper(guard);
    const guarded = ({ children }: { children: ReactNode }) => (
      <TestProviders>
        <Guard>{children}</Guard>
      </TestProviders>
    );
    const view = renderHook(
      ({ live, eligible }: Live) =>
        useWeeklyPlanEdit(live, eligible === undefined ? ELIGIBLE : eligible),
      { wrapper: guarded, initialProps: { live: V2 } as Live },
    );
    return { guard, ...view };
  }

  it('puts the sentinel back once when the refused-Goals re-read ends, not while pending (AC-6)', async () => {
    const finish = slowRefresh();
    const { result, guard } = renderGuarded();
    act(() => result.current.open());

    act(() => result.current.refreshGoals());

    expect(guard.remarkSentinel).not.toHaveBeenCalled();
    await finish();
    await waitFor(() => expect(guard.remarkSentinel).toHaveBeenCalledTimes(1));
  });

  it('puts the sentinel back once when the conflict re-read ends, not while pending (AC-5)', async () => {
    const finish = slowRefresh();
    const { result, guard } = renderGuarded();
    act(() => result.current.open());

    act(() => result.current.edit.onStale());

    expect(guard.remarkSentinel).not.toHaveBeenCalled();
    await finish();
    await waitFor(() => expect(guard.remarkSentinel).toHaveBeenCalledTimes(1));
  });

  it('discard ends the session with no request and no focus move (AC-1)', () => {
    const { result } = renderGuarded();
    const button = document.body.appendChild(document.createElement('button'));
    result.current.editRef.current = button;
    act(() => result.current.open());

    act(() => result.current.discard());

    expect(result.current.isOpen).toBe(false);
    expect(refresh).not.toHaveBeenCalled();
    expect(focusPageTitle).not.toHaveBeenCalled();
    expect(button).not.toHaveFocus();
    button.remove();
  });

  it('discard clears a raised conflict (AC-5)', () => {
    slowRefresh();
    const { result } = renderGuarded();
    act(() => result.current.open());
    act(() => result.current.edit.onStale());
    expect(result.current.edit.isStale).toBe(true);

    act(() => result.current.discard());

    expect(result.current.edit.isStale).toBe(false);
  });
});
