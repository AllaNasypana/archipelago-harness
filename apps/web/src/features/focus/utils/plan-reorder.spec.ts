import type { PlanReorderAction, PlanReorderState } from '../types';
import { initialReorderState, planReorderStep, sameOrder } from './plan-reorder';

const COMMITTED = ['goal-1', 'goal-2', 'goal-3'];
const step = (state: PlanReorderState, action: PlanReorderAction, committed = COMMITTED) =>
  planReorderStep(committed, state, action);
const orderOf = (state: PlanReorderState, committed = COMMITTED) => state.shown ?? committed;
const pickedUp = (goalId: string) => step(initialReorderState, { type: 'activate', goalId });

describe('sameOrder (AC-3)', () => {
  it.each([
    [['a', 'b'], ['a', 'b'], true],
    [['a', 'b'], ['b', 'a'], false],
    [['a'], ['a', 'b'], false],
    [[], [], true],
  ])('compares %j with %j as %s (AC-3)', (a, b, same) => {
    expect(sameOrder(a, b)).toBe(same);
  });
});

describe('planReorderStep activate (AC-2)', () => {
  it('picks the row up and says its 1-based position (AC-2)', () => {
    const state = pickedUp('goal-2');

    expect(state.pickedId).toBe('goal-2');
    expect(orderOf(state)).toEqual(COMMITTED);
    expect(state.line).toEqual({ kind: 'moving', goalId: 'goal-2', position: 2 });
  });

  it('drops the picked row where it is when activated again (AC-2)', () => {
    const state = step(pickedUp('goal-2'), { type: 'activate', goalId: 'goal-2' });

    expect(state.pickedId).toBeNull();
    expect(orderOf(state)).toEqual(COMMITTED);
    expect(state.line).toEqual({ kind: 'dropped', goalId: 'goal-2', position: 2 });
  });

  it('replaces the drop line by the moving line on a new pick-up (AC-2)', () => {
    const dropped = step(pickedUp('goal-2'), { type: 'drop' });

    const state = step(dropped, { type: 'activate', goalId: 'goal-3' });

    expect(state.line).toEqual({ kind: 'moving', goalId: 'goal-3', position: 3 });
  });
});

describe('planReorderStep move (AC-2)', () => {
  it('moves the picked row one place down and up, and the line follows (AC-2)', () => {
    const down = step(pickedUp('goal-2'), { type: 'move', delta: 1 });

    expect(orderOf(down)).toEqual(['goal-1', 'goal-3', 'goal-2']);
    expect(down.line).toEqual({ kind: 'moving', goalId: 'goal-2', position: 3 });

    const up = step(down, { type: 'move', delta: -1 });
    expect(orderOf(up)).toEqual(COMMITTED);
    expect(up.line).toEqual({ kind: 'moving', goalId: 'goal-2', position: 2 });
  });

  it.each([
    ['first', 'goal-1', -1],
    ['last', 'goal-3', 1],
  ] as const)('does not wrap at the %s place (AC-2)', (_place, goalId, delta) => {
    const state = pickedUp(goalId);

    const moved = step(state, { type: 'move', delta });

    expect(orderOf(moved)).toEqual(COMMITTED);
    expect(moved.pickedId).toBe(goalId);
    expect(moved.line).toEqual(state.line);
  });

  it('keeps moving from the shown order, not the committed one (AC-2)', () => {
    let state = pickedUp('goal-1');
    state = step(state, { type: 'move', delta: 1 });
    state = step(state, { type: 'move', delta: 1 });

    expect(orderOf(state)).toEqual(['goal-2', 'goal-3', 'goal-1']);
    expect(state.line).toEqual({ kind: 'moving', goalId: 'goal-1', position: 3 });
  });

  it('does nothing while no row is picked up (AC-2)', () => {
    const state = step(initialReorderState, { type: 'move', delta: 1 });

    expect(state.pickedId).toBeNull();
    expect(orderOf(state)).toEqual(COMMITTED);
    expect(state.line).toBeNull();
  });
});

describe('planReorderStep drop, cancel and leave (AC-2)', () => {
  it('drops the row at its new place with the drop line (AC-2)', () => {
    const moved = step(pickedUp('goal-1'), { type: 'move', delta: 1 });

    const state = step(moved, { type: 'drop' });

    expect(state.pickedId).toBeNull();
    expect(state.shown).toEqual(['goal-2', 'goal-1', 'goal-3']);
    expect(state.line).toEqual({ kind: 'dropped', goalId: 'goal-1', position: 2 });
  });

  it('cancels: the order before the pick-up returns and the line says so (AC-2)', () => {
    const moved = step(pickedUp('goal-2'), { type: 'move', delta: 1 });

    const state = step(moved, { type: 'cancel' });

    expect(state.pickedId).toBeNull();
    expect(orderOf(state)).toEqual(COMMITTED);
    expect(state.line).toEqual({ kind: 'cancelled', goalId: 'goal-2', position: 2 });
  });

  it('leaves while picked: the order returns and the line is empty (AC-2)', () => {
    const moved = step(pickedUp('goal-2'), { type: 'move', delta: -1 });

    const state = step(moved, { type: 'leave' });

    expect(state.pickedId).toBeNull();
    expect(orderOf(state)).toEqual(COMMITTED);
    expect(state.line).toBeNull();
  });

  it('leaves while idle: the drop line is emptied (AC-1)', () => {
    const dropped = step(pickedUp('goal-2'), { type: 'drop' });

    const state = step(dropped, { type: 'leave' });

    expect(state.line).toBeNull();
    expect(state.pickedId).toBeNull();
  });

  it.each(['drop', 'cancel'] as const)('does nothing on %s while idle (AC-2)', (type) => {
    const state = step(initialReorderState, { type });

    expect(state.pickedId).toBeNull();
    expect(orderOf(state)).toEqual(COMMITTED);
    expect(state.line).toBeNull();
  });
});

describe('planReorderStep drop_at (AC-1)', () => {
  it.each([
    ['goal-1', 2, ['goal-2', 'goal-3', 'goal-1']],
    ['goal-3', 0, ['goal-3', 'goal-1', 'goal-2']],
    ['goal-2', 0, ['goal-2', 'goal-1', 'goal-3']],
  ])('moves %s to index %i and gives the drop line (AC-1)', (goalId, index, order) => {
    const state = step(initialReorderState, { type: 'drop_at', goalId, index });

    expect(state.pickedId).toBeNull();
    expect(orderOf(state)).toEqual(order);
    expect(state.line).toEqual({ kind: 'dropped', goalId, position: index + 1 });
  });

  it('starts the next pick-up from the committed order it is given, not the drop (AC-2)', () => {
    const dropped = step(initialReorderState, { type: 'drop_at', goalId: 'goal-1', index: 2 });

    const fed = step(dropped, { type: 'activate', goalId: 'goal-1' }, orderOf(dropped));
    const reset = step(dropped, { type: 'activate', goalId: 'goal-1' });

    expect(fed.line).toEqual({ kind: 'moving', goalId: 'goal-1', position: 3 });
    expect(orderOf(reset)).toEqual(COMMITTED);
    expect(reset.line).toEqual({ kind: 'moving', goalId: 'goal-1', position: 1 });
  });

  it('commits the same order and still gives the drop line at the original index (AC-1)', () => {
    const state = step(initialReorderState, { type: 'drop_at', goalId: 'goal-2', index: 1 });

    expect(orderOf(state)).toEqual(COMMITTED);
    expect(state.line).toEqual({ kind: 'dropped', goalId: 'goal-2', position: 2 });
  });
});
