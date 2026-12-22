'use client';

import { PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent } from 'react';
import { initialReorderState, planReorderStep, sameOrder, startOrder } from '../utils/plan-reorder';
import type {
  PlanDragEnd,
  PlanReorderAction,
  PlanReorderHandlers,
  PlanReorderState,
  UsePlanReorder,
  UsePlanReorderOptions,
} from '../types';

/** A pointer must travel this far to start a drag, so a plain click never is one. */
const DRAG_DISTANCE = 4;

/**
 * The reorder of the plan rows: keys, click and focus run the pick-up model, the library's drag
 * start and end run the pointer path. Only a drop that changes the order commits (AC-1 to AC-3).
 */
export function usePlanReorder({
  rows,
  isSaving,
  onCommit,
}: UsePlanReorderOptions): UsePlanReorder {
  const [state, setState] = useState<PlanReorderState>(initialReorderState);
  const handles = useRef(new Map<string, HTMLButtonElement>());
  const ignoreClick = useRef(false);
  const ignoreTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const refocusId = useRef<string | null>(null);
  const press = useRef<{ end: AbortController; isLeavePending: boolean } | null>(null);
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: DRAG_DISTANCE } }),
  );

  const ids = rows.map((row) => row.goalId);
  const shownIds = startOrder(ids, state);
  const shownRows = shownIds.flatMap((id) => rows.find((row) => row.goalId === id) ?? []);
  const orderKey = shownIds.join();
  const isActive = !isSaving && rows.length > 1;

  /** A moved row may lose the focus in the DOM; the handle takes it back once drawn. */
  useEffect(() => {
    const goalId = refocusId.current;
    refocusId.current = null;
    if (goalId !== null) handles.current.get(goalId)?.focus();
  }, [orderKey]);

  useEffect(
    () => () => {
      if (ignoreTimer.current !== null) clearTimeout(ignoreTimer.current);
      if (pressTimer.current !== null) clearTimeout(pressTimer.current);
      press.current?.end.abort();
    },
    [],
  );

  function run(action: PlanReorderAction, from: PlanReorderState = state) {
    const next = planReorderStep(ids, from, action);
    const isPickedStep = from.pickedId !== null;
    const isDrop =
      action.type === 'drop_at' ||
      (isPickedStep && (action.type === 'drop' || action.type === 'activate'));
    const isRedrawn = (action.type === 'move' || action.type === 'cancel') && isPickedStep;
    if (isRedrawn && !sameOrder(shownIds, next.shown ?? ids)) refocusId.current = from.pickedId;
    setState(next);
    if (isDrop && next.shown !== null) onCommit(next.shown);
  }

  function handleDragStart() {
    if (!isActive) return;
    run({ type: 'leave' });
  }

  function handleDragEnd({ active, over }: PlanDragEnd) {
    if (!isActive) return;
    ignoreClick.current = true;
    if (ignoreTimer.current !== null) clearTimeout(ignoreTimer.current);
    ignoreTimer.current = setTimeout(() => {
      ignoreClick.current = false;
    }, 0);
    if (over === null) return;
    run({ type: 'drop_at', goalId: String(active.id), index: ids.indexOf(String(over.id)) });
  }

  /** A press moves the focus before its click lands; the leave waits so no row shifts under it. */
  function leave() {
    if (press.current) press.current.isLeavePending = true;
    else run({ type: 'leave' });
  }

  function handlePress() {
    if (press.current) return;
    const end = new AbortController();
    press.current = { end, isLeavePending: false };
    const settle = () => {
      end.abort();
      pressTimer.current = setTimeout(() => {
        const isLeavePending = press.current?.isLeavePending;
        press.current = null;
        if (isLeavePending) setState(initialReorderState);
      }, 0);
    };
    document.addEventListener('pointerup', settle, { signal: end.signal });
    document.addEventListener('pointercancel', settle, { signal: end.signal });
  }

  function handleFocusIn({ target }: { target: EventTarget }) {
    const isHandle = Array.from(handles.current.values()).some((node) => node === target);
    if (state.pickedId === null && state.line !== null && !isHandle) leave();
  }

  function handleFor(goalId: string): PlanReorderHandlers {
    return {
      onClick: () => {
        if (press.current) press.current.isLeavePending = false;
        if (!isActive || ignoreClick.current) return;
        const isOtherPicked = state.pickedId !== null && state.pickedId !== goalId;
        run({ type: 'activate', goalId }, isOtherPicked ? initialReorderState : state);
        handles.current.get(goalId)?.focus();
      },
      onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => {
        if (!isActive) return;
        ignoreClick.current = false;
        if (event.key === 'Enter' && (event.ctrlKey || event.metaKey || event.repeat)) {
          event.preventDefault();
          return;
        }
        if (state.pickedId !== goalId) return;
        if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
          event.preventDefault();
          run({ type: 'move', delta: event.key === 'ArrowUp' ? -1 : 1 });
        } else if (event.key === 'Tab') {
          event.preventDefault();
          run({ type: 'drop' });
        } else if (event.key === 'Escape') {
          run({ type: 'cancel' });
        }
      },
      onBlur: (event: FocusEvent<HTMLButtonElement>) => {
        if (!isActive || refocusId.current !== null) return;
        if (event.relatedTarget === handles.current.get(goalId)) return;
        if (state.pickedId !== null || state.line !== null) leave();
      },
    };
  }

  function registerHandle(goalId: string) {
    return (node: HTMLButtonElement | null) => {
      if (node) handles.current.set(goalId, node);
      else handles.current.delete(goalId);
    };
  }

  return {
    shownRows,
    pickedId: state.pickedId,
    line: state.line,
    sensors,
    handleDragStart,
    handleDragEnd,
    handleFocusIn,
    handlePress,
    handleFor,
    registerHandle,
  };
}
