import type { PlanReorderAction, PlanReorderLine, PlanReorderState } from '../types';

export const initialReorderState: PlanReorderState = { pickedId: null, shown: null, line: null };

export function sameOrder(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((id, index) => id === b[index]);
}

function lineOf(kind: PlanReorderLine['kind'], goalId: string, order: string[]): PlanReorderLine {
  return { kind, goalId, position: order.indexOf(goalId) + 1 };
}

/** The order shown and stepped from: the committed one, or the shown one while a row is picked. */
export function startOrder(committed: string[], state: PlanReorderState): string[] {
  return state.pickedId !== null && state.shown !== null ? state.shown : committed;
}

/** A drop keeps the new order only when it differs from the committed one. */
function dropped(committed: string[], goalId: string, order: string[]): PlanReorderState {
  return {
    pickedId: null,
    shown: sameOrder(order, committed) ? null : order,
    line: lineOf('dropped', goalId, order),
  };
}

function moved(order: string[], goalId: string, index: number): string[] {
  const rest = order.filter((id) => id !== goalId);
  return [...rest.slice(0, index), goalId, ...rest.slice(index)];
}

/** One step of the pick-up model over the committed order (AC-1, AC-2); positions are 1-based. */
export function planReorderStep(
  committed: string[],
  state: PlanReorderState,
  action: PlanReorderAction,
): PlanReorderState {
  const { pickedId } = state;
  const order = startOrder(committed, state);

  switch (action.type) {
    case 'activate':
      if (pickedId !== null) return dropped(committed, pickedId, order);
      return {
        pickedId: action.goalId,
        shown: order,
        line: lineOf('moving', action.goalId, order),
      };
    case 'move': {
      if (pickedId === null) return state;
      const index = order.indexOf(pickedId) + action.delta;
      if (index < 0 || index >= order.length) return state;
      const next = moved(order, pickedId, index);
      return { pickedId, shown: next, line: lineOf('moving', pickedId, next) };
    }
    case 'drop':
      return pickedId === null ? state : dropped(committed, pickedId, order);
    case 'drop_at':
      return dropped(committed, action.goalId, moved(committed, action.goalId, action.index));
    case 'cancel':
      if (pickedId === null) return state;
      return { pickedId: null, shown: null, line: lineOf('cancelled', pickedId, committed) };
    case 'leave':
      return initialReorderState;
  }
}
