import { act, renderHook } from '@testing-library/react';
import { useState, type FocusEvent, type KeyboardEvent, type MouseEvent } from 'react';
import type { PlanRow } from '../types';
import { usePlanReorder } from './use-plan-reorder';

const row = (goalId: string): PlanRow => ({
  goalId,
  name: goalId,
  projectName: 'Project',
  plannedAttention: '',
  refusal: null,
});
const ROWS = ['goal-1', 'goal-2', 'goal-3'].map(row);

/** Holds `rows` like `usePlanForm`: a commit becomes the next `rows`; `setRows` changes them. */
function renderReorder(initialRows: PlanRow[] = ROWS, isSaving = false) {
  const onCommit = vi.fn<(ids: string[]) => void>();
  const view = renderHook(() => {
    const [rows, setRows] = useState(initialRows);
    const commit = (ids: string[]) => {
      onCommit(ids);
      setRows(ids.flatMap((id) => rows.find((shown) => shown.goalId === id) ?? []));
    };
    return { ...usePlanReorder({ rows, isSaving, onCommit: commit }), setRows };
  });
  return { ...view, onCommit };
}
type Reorder = ReturnType<typeof renderReorder>;

const key = (name: string, extra: Partial<KeyboardEvent> = {}) => {
  const preventDefault = vi.fn();
  return {
    event: {
      key: name,
      shiftKey: false,
      ctrlKey: false,
      metaKey: false,
      repeat: false,
      ...extra,
      preventDefault,
    } as unknown as KeyboardEvent<HTMLButtonElement>,
    preventDefault,
  };
};
const click = () => ({ preventDefault: vi.fn() }) as unknown as MouseEvent<HTMLButtonElement>;
const blurTo = (relatedTarget: EventTarget | null) =>
  ({ relatedTarget }) as unknown as FocusEvent<HTMLButtonElement>;
const ids = (view: Reorder) => view.result.current.shownRows.map((shown) => shown.goalId);
const pressKey = (view: Reorder, goalId: string, name: string, extra?: Partial<KeyboardEvent>) => {
  const { event, preventDefault } = key(name, extra);
  act(() => view.result.current.handleFor(goalId).onKeyDown(event));
  return preventDefault;
};
const pickUp = (view: Reorder, goalId: string) =>
  act(() => view.result.current.handleFor(goalId).onClick(click()));
const nextTask = () => act(() => new Promise<void>((done) => setTimeout(done, 0)));

describe('usePlanReorder pick-up and keys (AC-2)', () => {
  it('picks a row up on click and shows the moving line (AC-2)', () => {
    const view = renderReorder();

    pickUp(view, 'goal-2');

    expect(view.result.current.pickedId).toBe('goal-2');
    expect(view.result.current.line).toEqual({ kind: 'moving', goalId: 'goal-2', position: 2 });
    expect(ids(view)).toEqual(['goal-1', 'goal-2', 'goal-3']);
    expect(view.onCommit).not.toHaveBeenCalled();
  });

  it.each([
    ['ArrowDown', ['goal-1', 'goal-3', 'goal-2']],
    ['ArrowUp', ['goal-2', 'goal-1', 'goal-3']],
  ])(
    'moves the shown row on %s, prevents the default and commits nothing (AC-2)',
    (name, order) => {
      const view = renderReorder();
      pickUp(view, 'goal-2');

      const preventDefault = pressKey(view, 'goal-2', name);

      expect(ids(view)).toEqual(order);
      expect(preventDefault).toHaveBeenCalled();
      expect(view.result.current.pickedId).toBe('goal-2');
      expect(view.onCommit).not.toHaveBeenCalled();
    },
  );

  it.each(['ArrowLeft', 'ArrowRight', 'a'])('ignores %s while picked up (AC-2)', (name) => {
    const view = renderReorder();
    pickUp(view, 'goal-2');

    const preventDefault = pressKey(view, 'goal-2', name);

    expect(ids(view)).toEqual(['goal-1', 'goal-2', 'goal-3']);
    expect(preventDefault).not.toHaveBeenCalled();
    expect(view.result.current.pickedId).toBe('goal-2');
  });

  it.each(['ArrowUp', 'ArrowDown', 'Tab', 'Escape'])('ignores %s while idle (AC-2)', (name) => {
    const view = renderReorder();

    const preventDefault = pressKey(view, 'goal-2', name);

    expect(preventDefault).not.toHaveBeenCalled();
    expect(view.result.current.pickedId).toBeNull();
    expect(view.result.current.line).toBeNull();
    expect(ids(view)).toEqual(['goal-1', 'goal-2', 'goal-3']);
    expect(view.onCommit).not.toHaveBeenCalled();
  });

  it.each([
    ['Tab', {}],
    ['Tab', { shiftKey: true }],
  ])(
    'drops the row on %s %j, prevents the default and commits the new order once (AC-2, AC-3)',
    (name, extra) => {
      const view = renderReorder();
      pickUp(view, 'goal-1');
      pressKey(view, 'goal-1', 'ArrowDown');

      const preventDefault = pressKey(view, 'goal-1', name, extra);

      expect(preventDefault).toHaveBeenCalled();
      expect(view.onCommit).toHaveBeenCalledTimes(1);
      expect(view.onCommit).toHaveBeenCalledWith(['goal-2', 'goal-1', 'goal-3']);
      expect(view.result.current.pickedId).toBeNull();
      expect(view.result.current.line).toEqual({ kind: 'dropped', goalId: 'goal-1', position: 2 });
    },
  );

  it('drops on a second click and commits once for a changed order (AC-2, AC-3)', () => {
    const view = renderReorder();
    pickUp(view, 'goal-3');
    pressKey(view, 'goal-3', 'ArrowUp');

    pickUp(view, 'goal-3');

    expect(view.onCommit).toHaveBeenCalledTimes(1);
    expect(view.onCommit).toHaveBeenCalledWith(['goal-1', 'goal-3', 'goal-2']);
  });

  it('commits nothing for a drop at the original place, but shows the drop line (AC-3)', () => {
    const view = renderReorder();
    pickUp(view, 'goal-2');
    pressKey(view, 'goal-2', 'ArrowDown');
    pressKey(view, 'goal-2', 'ArrowUp');

    pickUp(view, 'goal-2');

    expect(view.onCommit).not.toHaveBeenCalled();
    expect(view.result.current.line).toEqual({ kind: 'dropped', goalId: 'goal-2', position: 2 });
  });

  it('cancels on Escape: the order returns, nothing commits, the line says so (AC-2, AC-3)', () => {
    const view = renderReorder();
    pickUp(view, 'goal-2');
    pressKey(view, 'goal-2', 'ArrowDown');

    pressKey(view, 'goal-2', 'Escape');

    expect(ids(view)).toEqual(['goal-1', 'goal-2', 'goal-3']);
    expect(view.onCommit).not.toHaveBeenCalled();
    expect(view.result.current.pickedId).toBeNull();
    expect(view.result.current.line).toEqual({ kind: 'cancelled', goalId: 'goal-2', position: 2 });
  });

  it('cancels a pick-up when the focus leaves for another control (AC-2, AC-3)', async () => {
    const view = renderReorder();
    pickUp(view, 'goal-2');
    pressKey(view, 'goal-2', 'ArrowDown');

    act(() => view.result.current.handleFor('goal-2').onBlur(blurTo(document.body)));
    await nextTask();

    expect(ids(view)).toEqual(['goal-1', 'goal-2', 'goal-3']);
    expect(view.onCommit).not.toHaveBeenCalled();
    expect(view.result.current.pickedId).toBeNull();
    expect(view.result.current.line).toBeNull();
  });

  it('does not treat a blur onto its own handle as a leave (AC-2)', () => {
    const view = renderReorder();
    const handle = document.createElement('button');
    act(() => {
      const ref = view.result.current.registerHandle('goal-2') as (node: HTMLButtonElement) => void;
      ref(handle);
    });
    pickUp(view, 'goal-2');

    act(() => view.result.current.handleFor('goal-2').onBlur(blurTo(handle)));

    expect(view.result.current.pickedId).toBe('goal-2');
  });

  it.each([
    ['Ctrl+Enter', { ctrlKey: true }],
    ['Meta+Enter', { metaKey: true }],
    ['a repeated Enter', { repeat: true }],
  ])('prevents the default of %s and picks nothing up (FR-051, AC-2)', (_name, extra) => {
    const view = renderReorder();

    const preventDefault = pressKey(view, 'goal-2', 'Enter', extra);

    expect(preventDefault).toHaveBeenCalled();
    expect(view.result.current.pickedId).toBeNull();
    expect(view.result.current.line).toBeNull();
    expect(view.onCommit).not.toHaveBeenCalled();
  });

  it('keeps a picked row picked on Ctrl+Enter (FR-051, AC-2)', () => {
    const view = renderReorder();
    pickUp(view, 'goal-2');

    const preventDefault = pressKey(view, 'goal-2', 'Enter', { ctrlKey: true });

    expect(preventDefault).toHaveBeenCalled();
    expect(view.result.current.pickedId).toBe('goal-2');
    expect(view.onCommit).not.toHaveBeenCalled();
  });
});

describe('usePlanReorder while saving or with one row (AC-1)', () => {
  it.each([
    ['saving', ROWS, true],
    ['one row', [row('goal-1')], false],
  ])('picks nothing up and moves nothing while %s (AC-1)', (_name, rows, isSaving) => {
    const view = renderReorder(rows, isSaving);

    pickUp(view, 'goal-1');
    pressKey(view, 'goal-1', 'ArrowDown');
    pressKey(view, 'goal-1', 'Tab');
    act(() =>
      view.result.current.handleDragEnd({ active: { id: 'goal-1' }, over: { id: 'goal-1' } }),
    );

    expect(view.result.current.pickedId).toBeNull();
    expect(view.result.current.line).toBeNull();
    expect(view.result.current.shownRows).toEqual(rows);
    expect(view.onCommit).not.toHaveBeenCalled();
  });
});

describe('usePlanReorder drag (AC-1)', () => {
  it('commits the dragged order on release and shows the drop line (AC-1, AC-3)', () => {
    const view = renderReorder();

    act(() => view.result.current.handleDragStart());
    act(() =>
      view.result.current.handleDragEnd({ active: { id: 'goal-1' }, over: { id: 'goal-3' } }),
    );

    expect(view.onCommit).toHaveBeenCalledTimes(1);
    expect(view.onCommit).toHaveBeenCalledWith(['goal-2', 'goal-3', 'goal-1']);
    expect(view.result.current.line).toEqual({ kind: 'dropped', goalId: 'goal-1', position: 3 });
    expect(view.result.current.pickedId).toBeNull();
  });

  it('commits nothing for a release on the same row or on nothing (AC-3)', () => {
    const view = renderReorder();

    act(() =>
      view.result.current.handleDragEnd({ active: { id: 'goal-2' }, over: { id: 'goal-2' } }),
    );
    act(() => view.result.current.handleDragEnd({ active: { id: 'goal-2' }, over: null }));

    expect(view.onCommit).not.toHaveBeenCalled();
    expect(ids(view)).toEqual(['goal-1', 'goal-2', 'goal-3']);
  });

  it('empties the line and cancels a pick-up when a drag starts (AC-1)', () => {
    const view = renderReorder();
    pickUp(view, 'goal-2');
    pressKey(view, 'goal-2', 'ArrowDown');

    act(() => view.result.current.handleDragStart());

    expect(view.result.current.pickedId).toBeNull();
    expect(view.result.current.line).toBeNull();
    expect(ids(view)).toEqual(['goal-1', 'goal-2', 'goal-3']);
    expect(view.onCommit).not.toHaveBeenCalled();
  });

  it('keeps the drop line with no focused handle until the focus enters elsewhere (AC-1)', () => {
    const view = renderReorder();
    const handle = document.createElement('button');
    const other = document.createElement('input');
    act(() => {
      (view.result.current.registerHandle('goal-1') as (node: HTMLButtonElement) => void)(handle);
    });
    act(() =>
      view.result.current.handleDragEnd({ active: { id: 'goal-1' }, over: { id: 'goal-2' } }),
    );
    expect(view.result.current.line).toEqual({ kind: 'dropped', goalId: 'goal-1', position: 2 });

    act(() => view.result.current.handleFocusIn({ target: handle }));
    expect(view.result.current.line).not.toBeNull();
    act(() => view.result.current.handleFocusIn({ target: other }));

    expect(view.result.current.line).toBeNull();
  });

  it('does not pick the row up by the click that ends a drag, then picks up on a later click (AC-1)', async () => {
    const view = renderReorder();
    act(() =>
      view.result.current.handleDragEnd({ active: { id: 'goal-1' }, over: { id: 'goal-1' } }),
    );

    pickUp(view, 'goal-1');
    expect(view.result.current.pickedId).toBeNull();
    expect(view.result.current.line?.kind).not.toBe('moving');

    await nextTask();
    pickUp(view, 'goal-1');
    expect(view.result.current.pickedId).toBe('goal-1');
  });

  it('picks the row up on a click in a later task when a drag ended with no click (AC-1)', async () => {
    const view = renderReorder();
    act(() =>
      view.result.current.handleDragEnd({ active: { id: 'goal-1' }, over: { id: 'goal-3' } }),
    );

    await nextTask();
    pickUp(view, 'goal-1');

    expect(view.result.current.pickedId).toBe('goal-1');
    expect(view.result.current.line).toEqual({ kind: 'moving', goalId: 'goal-1', position: 3 });
  });

  it('starts a pick-up from the committed rows, not an earlier drop, when the rows change (AC-2)', async () => {
    const view = renderReorder();
    act(() =>
      view.result.current.handleDragEnd({ active: { id: 'goal-1' }, over: { id: 'goal-3' } }),
    );
    act(() => view.result.current.setRows(ROWS));

    await nextTask();
    pickUp(view, 'goal-1');

    expect(ids(view)).toEqual(['goal-1', 'goal-2', 'goal-3']);
    expect(view.result.current.line).toEqual({ kind: 'moving', goalId: 'goal-1', position: 1 });
  });

  it('picks the row up on a click after a keydown on the handle that followed a drag (AC-1)', () => {
    const view = renderReorder();
    act(() =>
      view.result.current.handleDragEnd({ active: { id: 'goal-1' }, over: { id: 'goal-1' } }),
    );

    pressKey(view, 'goal-1', ' ');
    pickUp(view, 'goal-1');

    expect(view.result.current.pickedId).toBe('goal-1');
  });
});
