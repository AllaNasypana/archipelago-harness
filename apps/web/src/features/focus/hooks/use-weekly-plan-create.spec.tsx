import { act, renderHook } from '@testing-library/react';
import { planGoal } from '@/test/fixtures/weekly-plan';
import { getRereadSnapshot } from '@/lib/utils/page-reread-store';
import type { CarriedPlan, CarryForward } from '../types';
import type { ReactNode } from 'react';
import { fakeLeaveGuard, guardWrapper } from '@/test/fake-leave-guard';
import { useWeeklyPlanCreate } from './use-weekly-plan-create';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh, push: vi.fn(), replace: vi.fn() }),
}));

/** A re-read that stays pending until `finish` is called, as a slow `router.refresh()`. */
function slowRefresh() {
  let finish: () => void = () => {};
  refresh.mockImplementation(() => new Promise<void>((resolve) => (finish = resolve)));
  return () => act(async () => finish());
}

function renderCreate() {
  const guard = fakeLeaveGuard();
  const Guard = guardWrapper(guard);
  const wrapper = ({ children }: { children: ReactNode }) => <Guard>{children}</Guard>;
  return { guard, ...renderHook(() => useWeeklyPlanCreate({ carried: null }), { wrapper }) };
}

beforeEach(() => {
  refresh.mockReset();
});

describe('useWeeklyPlanCreate leave guard (US-06-08-web AC-1, AC-5, AC-6)', () => {
  it('puts the sentinel back once when the re-read of refused Goals ends, not while pending (AC-6)', async () => {
    const finish = slowRefresh();
    const { result, guard } = renderCreate();

    act(() => result.current.refreshGoals());

    expect(refresh).toHaveBeenCalledTimes(1);
    expect(guard.remarkSentinel).not.toHaveBeenCalled();
    await finish();
    expect(guard.remarkSentinel).toHaveBeenCalledTimes(1);
  });

  it('discard closes the form without the Cancel focus mark; cancel still focuses Create (AC-1)', () => {
    const { result } = renderCreate();
    const button = document.body.appendChild(document.createElement('button'));
    result.current.createRef.current = button;
    act(() => result.current.open());

    act(() => result.current.discard());

    expect(result.current.isOpen).toBe(false);
    expect(button).not.toHaveFocus();
    act(() => result.current.open());
    act(() => result.current.cancel());
    expect(button).toHaveFocus();
    button.remove();
  });
});

const CARRIED: CarriedPlan = {
  weekStart: '2026-11-16',
  weekEnd: '2026-11-22',
  version: 2,
  goals: [
    planGoal({ goalId: 'goal-2', name: 'Ship the app', plannedAttention: 40 }),
    planGoal({ goalId: 'goal-1', plannedAttention: 60 }),
  ],
};
/** The block of a read: `carry` is the gate's outcome, `null` when a read failed. */
function renderCarry(carry: CarryForward | null, leave?: () => Promise<void>) {
  const guard = fakeLeaveGuard(leave ? { leave: vi.fn(leave) } : {});
  const Guard = guardWrapper(guard);
  const wrapper = ({ children }: { children: ReactNode }) => <Guard>{children}</Guard>;
  return {
    guard,
    ...renderHook((props: { carry: CarryForward | null }) => useWeeklyPlanCreate(props.carry), {
      wrapper,
      initialProps: { carry },
    }),
  };
}
function renderCarried(carried: CarriedPlan | null = CARRIED, leave?: () => Promise<void>) {
  return renderCarry({ carried }, leave);
}
const REREAD: CarriedPlan = {
  ...CARRIED,
  version: 3,
  goals: [CARRIED.goals[0]!, { ...CARRIED.goals[1]!, archived: true }],
};
const isHeld = () => getRereadSnapshot().isHeld;

describe('useWeeklyPlanCreate carried block (US-06-09-web AC-1, AC-3, AC-4)', () => {
  it('starts on the carried draft opened by the page when a plan is carried (AC-1)', () => {
    const { result } = renderCarried();

    expect(result.current.isOpen).toBe(true);
    expect(result.current.block).toEqual({
      kind: 'carried',
      baseline: CARRIED,
      isPageOpened: true,
    });
    expect(result.current.latest).toEqual({ carried: CARRIED });
  });

  it('starts on the Empty state when nothing is carried (AC-4)', () => {
    const { result } = renderCarried(null);

    expect(result.current.isOpen).toBe(false);
    expect(result.current.block).toEqual({ kind: 'empty' });
  });

  it('starts on the Load error, not open, when the first read failed (AC-7)', () => {
    const { result } = renderCarry(null);

    expect(result.current.block).toEqual({ kind: 'failed' });
    expect(result.current.isOpen).toBe(false);
    expect(result.current.latest).toBeNull();
  });

  it('opens as a first load when a read succeeds after the Load error (AC-7)', () => {
    const { result, rerender } = renderCarry(null);

    rerender({ carry: { carried: CARRIED } });

    expect(result.current.block).toEqual({
      kind: 'carried',
      baseline: CARRIED,
      isPageOpened: true,
    });
  });

  it('draws an untouched page-opened draft anew from a newer read, with a new draft key (AC-2)', () => {
    const { result, rerender } = renderCarried();
    const key = result.current.draftKey;

    rerender({ carry: { carried: REREAD } });

    expect(result.current.block).toEqual({
      kind: 'carried',
      baseline: REREAD,
      isPageOpened: true,
    });
    expect(result.current.draftKey).not.toBe(key);
  });

  it('keeps the draft and its key on an equal read (AC-2)', () => {
    const { result, rerender } = renderCarried();
    const key = result.current.draftKey;

    rerender({ carry: { carried: { ...CARRIED, goals: CARRIED.goals.map((g) => ({ ...g })) } } });

    expect(result.current.block).toMatchObject({ kind: 'carried', baseline: CARRIED });
    expect(result.current.draftKey).toBe(key);
  });

  it('keeps an edited draft and only moves the latest read (AC-2, AC-4)', () => {
    const { result, rerender } = renderCarried();
    const key = result.current.draftKey;
    act(() => result.current.setDirty(true));

    rerender({ carry: { carried: REREAD } });

    expect(result.current.block).toMatchObject({ kind: 'carried', baseline: CARRIED });
    expect(result.current.latest).toEqual({ carried: REREAD });
    expect(result.current.draftKey).toBe(key);
  });

  it('draws the draft anew from the latest read once the edit is undone, with no further read (AC-2)', () => {
    const { result, rerender } = renderCarried();
    act(() => result.current.setDirty(true));
    rerender({ carry: { carried: REREAD } });

    act(() => result.current.setDirty(false));

    expect(result.current.block).toEqual({
      kind: 'carried',
      baseline: REREAD,
      isPageOpened: true,
    });
  });

  it('draws the draft anew from the latest read once a Confirm in flight ends (AC-2)', () => {
    const { result, rerender } = renderCarried();
    act(() => result.current.setSaving(true));
    rerender({ carry: { carried: REREAD } });
    expect(result.current.block).toMatchObject({ baseline: CARRIED });

    act(() => result.current.setSaving(false));

    expect(result.current.block).toMatchObject({ kind: 'carried', baseline: REREAD });
  });

  it('keeps the Create form on a newer read, and keeps the Empty state, taking the read as latest (AC-4)', () => {
    const { result, rerender } = renderCarried(null);
    rerender({ carry: { carried: CARRIED } });
    expect(result.current.block).toEqual({ kind: 'empty' });
    expect(result.current.latest).toEqual({ carried: CARRIED });

    act(() => result.current.open());
    rerender({ carry: { carried: REREAD } });

    expect(result.current.block).toEqual({ kind: 'create' });
    expect(result.current.latest).toEqual({ carried: REREAD });
  });

  it('keeps the form and the latest read when a later read fails, and shows the Load error under Empty (AC-7)', () => {
    const { result, rerender } = renderCarried();

    rerender({ carry: null });
    expect(result.current.block).toMatchObject({ kind: 'carried', baseline: CARRIED });
    expect(result.current.latest).toEqual({ carried: CARRIED });

    act(() => result.current.cancel());
    rerender({ carry: null });
    expect(result.current.block).toEqual({ kind: 'failed' });
    expect(result.current.latest).toEqual({ carried: CARRIED });
  });

  it('holds the page re-read only while the form is edited, Saving or opened by a click (AC-1)', () => {
    const { result } = renderCarried();
    expect(isHeld()).toBe(false);

    act(() => result.current.setDirty(true));
    expect(isHeld()).toBe(true);
    act(() => result.current.setDirty(false));
    expect(isHeld()).toBe(false);

    act(() => result.current.setSaving(true));
    expect(isHeld()).toBe(true);
    act(() => result.current.setSaving(false));
    expect(isHeld()).toBe(false);

    act(() => result.current.cancel());
    expect(isHeld()).toBe(false);
    act(() => result.current.carryForward());
    expect(isHeld()).toBe(true);
    act(() => result.current.open());
    expect(isHeld()).toBe(true);
    act(() => result.current.cancel());
    expect(isHeld()).toBe(false);
  });

  it('holds the page re-read after Start from Empty Plan (AC-3)', async () => {
    const { result } = renderCarried();

    await act(async () => result.current.startEmpty());

    expect(isHeld()).toBe(true);
  });

  it('carryForward opens the plan of the latest read, not the first one (AC-4)', () => {
    const { result, rerender } = renderCarried();
    act(() => result.current.cancel());
    rerender({ carry: { carried: REREAD } });

    act(() => result.current.carryForward());

    expect(result.current.block).toEqual({
      kind: 'carried',
      baseline: REREAD,
      isPageOpened: false,
    });
  });

  it('startEmpty waits for the leave, then opens the Create form with a new draft key (AC-3)', async () => {
    let finish: () => void = () => {};
    const { result, guard } = renderCarried(
      CARRIED,
      () => new Promise<void>((resolve) => (finish = resolve)),
    );
    const key = result.current.draftKey;

    let done: Promise<void> = Promise.resolve();
    act(() => {
      done = result.current.startEmpty();
    });

    expect(guard.leave).toHaveBeenCalledTimes(1);
    expect(result.current.block.kind).toBe('carried');
    await act(async () => {
      finish();
      await done;
    });
    expect(result.current.block).toEqual({ kind: 'create' });
    expect(result.current.isOpen).toBe(true);
    expect(result.current.draftKey).not.toBe(key);
  });

  it('cancel shows the Empty state and focuses Create, carryForward then opens the carried draft the page did not open (AC-4)', () => {
    const { result } = renderCarried();
    const button = document.body.appendChild(document.createElement('button'));
    result.current.createRef.current = button;

    act(() => result.current.cancel());

    expect(result.current.block).toEqual({ kind: 'empty' });
    expect(button).toHaveFocus();
    const key = result.current.draftKey;
    act(() => result.current.carryForward());
    expect(result.current.block).toEqual({
      kind: 'carried',
      baseline: CARRIED,
      isPageOpened: false,
    });
    expect(result.current.draftKey).not.toBe(key);
    button.remove();
  });

  it('carryForward from a started-from-empty form brings back the first carried goals (AC-4)', async () => {
    const { result } = renderCarried();
    await act(async () => result.current.startEmpty());

    act(() => result.current.carryForward());

    expect(result.current.block).toMatchObject({ kind: 'carried', baseline: CARRIED });
  });

  it('open leads to the Create form and discard closes it, as without a carried plan (AC-4)', () => {
    const { result } = renderCarried();
    act(() => result.current.cancel());

    act(() => result.current.open());
    expect(result.current.block).toEqual({ kind: 'create' });
    act(() => result.current.discard());

    expect(result.current.block).toEqual({ kind: 'empty' });
  });

  it('reports the saving state the form tells (AC-3)', () => {
    const { result } = renderCarried();
    expect(result.current.isSaving).toBe(false);

    act(() => result.current.setSaving(true));
    expect(result.current.isSaving).toBe(true);
    act(() => result.current.setSaving(false));
    expect(result.current.isSaving).toBe(false);
  });
});

describe('useWeeklyPlanCreate Start from Empty Plan while the leave is pending (US-06-09-web AC-3)', () => {
  /** A leave that resolves only when `finish` is called, as the guard's wait for the dialog. */
  function renderPendingLeave() {
    let finish: () => void = () => {};
    const view = renderCarried(CARRIED, () => new Promise<void>((resolve) => (finish = resolve)));
    return { ...view, finish: () => act(async () => finish()) };
  }

  it('keeps the carried draft when a Confirm starts before the leave ends (AC-3)', async () => {
    const { result, finish } = renderPendingLeave();
    const key = result.current.draftKey;
    act(() => {
      void result.current.startEmpty();
    });

    act(() => result.current.setSaving(true));
    await finish();

    expect(result.current.block).toEqual({
      kind: 'carried',
      baseline: CARRIED,
      isPageOpened: true,
    });
    expect(result.current.draftKey).toBe(key);
  });

  it('keeps the Empty state when Cancel is pressed before the leave ends (AC-3, AC-4)', async () => {
    const { result, finish } = renderPendingLeave();
    act(() => {
      void result.current.startEmpty();
    });

    act(() => result.current.cancel());
    await finish();

    expect(result.current.block).toEqual({ kind: 'empty' });
    expect(result.current.isOpen).toBe(false);
  });

  it('runs once on a double press: one leave, one new draft (AC-3)', async () => {
    const { result, guard, finish } = renderPendingLeave();
    const key = result.current.draftKey;

    act(() => {
      void result.current.startEmpty();
      void result.current.startEmpty();
    });
    await finish();

    expect(guard.leave).toHaveBeenCalledTimes(1);
    expect(result.current.block).toEqual({ kind: 'create' });
    expect(result.current.draftKey).toBe(key + 1);
  });
});
