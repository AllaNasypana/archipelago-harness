'use client';

import { useMutation } from '@tanstack/react-query';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { showErrorToast } from '@/components/ui/error-toast';
import { formatMessage, useI18n } from '@/features/i18n';
import { useErrorToast } from '@/hooks/use-error-toast';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { useMountEffect } from '@/hooks/use-mount-effect';
import { useSessionEndedRedirect } from '@/hooks/use-session-ended-redirect';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes-guard';
import { reportDashboardSave } from '@/lib/utils/dashboard-save-store';
import { MAX_PLAN_GOALS, WEEK_REFUSAL_TEXT } from '../constants';
import { postConfirmPlan } from '../requests/post-confirm-plan';
import { putSavePlan } from '../requests/put-save-plan';
import { plannedAttentionSchema } from '../schemas/planned-attention-schema';
import { emptyRowOf } from '../utils/empty-row-of';
import { carriedRowsOf } from '../utils/carried-rows-of';
import { planAllocationOf } from '../utils/plan-allocation';
import { planChangeOf } from '../utils/plan-change';
import { isOpeningGoalOnly } from '../utils/is-opening-goal-only';
import { planRowsOf } from '../utils/plan-rows-of';
import { useExpectedAttention } from './use-expected-attention';
import { usePlanReorder } from './use-plan-reorder';
import type {
  ConfirmPlanBody,
  ConfirmPlanOutcome,
  PlanFormProps,
  PlanRow,
  SavePlanOutcome,
} from '../types';

/**
 * The state of the plan form: the rows, the Goals still offered and the confirm, or in edit mode
 * the save of the opened version (AC-1 to AC-6; US-06-07-web AC-1 to AC-6).
 */
export function usePlanForm(props: PlanFormProps) {
  const { week, eligibleGoals, onGoalsRefused, onCancel, onDiscard, edit, openingGoal } = props;
  const { messages } = useI18n();
  const text = messages.focus.plan.form;
  const redirectIfEnded = useSessionEndedRedirect();
  const errorToast = useErrorToast();
  const opening = props.edit ? undefined : props.opening;
  const [rows, setRows] = useState<PlanRow[]>(() =>
    edit
      ? planRowsOf(edit.current.goals)
      : openingGoal
        ? [emptyRowOf(openingGoal)]
        : opening
          ? carriedRowsOf(opening)
          : [],
  );
  const [isSaving, setIsSaving] = useState(false);
  const isLocked = useRef(false);
  const wasStale = useRef(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const saveRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const fieldRefs = useRef(new Map<string, HTMLInputElement>());
  const pendingFocus = useRef<string | null>(null);
  const afterClose = useRef<string | null>(null);
  const mutation = useMutation({
    mutationFn: (body: ConfirmPlanBody): Promise<ConfirmPlanOutcome | SavePlanOutcome> =>
      edit
        ? putSavePlan(week, body, redirectIfEnded)
        : postConfirmPlan(week, body, redirectIfEnded),
    onSettled: (outcome) => {
      if (outcome?.kind === 'confirmed' || outcome?.kind === 'saved') reportDashboardSave();
    },
  });

  const expectedOf = useExpectedAttention(rows.map((row) => row.goalId));
  const helpId = useId();
  const reorderState = usePlanReorder({ rows, isSaving, onCommit: reorder });

  const offered = eligibleGoals.filter((goal) => !rows.some((row) => row.goalId === goal.goalId));
  const options = offered.map((goal) => ({
    value: goal.goalId,
    label: formatMessage(text.goalOption, { goal: goal.name, project: goal.projectName }),
  }));
  const isAtMax = rows.length >= MAX_PLAN_GOALS;
  const allocation = planAllocationOf(rows);
  const planChange = edit ? planChangeOf(edit.current.goals, rows) : null;
  const isStale = edit?.isStale ?? false;
  const isSaveDisabled = allocation.isBlocked || planChange === 'unchanged' || isStale;
  const { leave } = useLeaveGuard();
  const isDirty = edit
    ? planChange !== 'unchanged'
    : openingGoal
      ? !isOpeningGoalOnly(rows, openingGoal.goalId)
      : opening
        ? planChangeOf(opening, rows) !== 'unchanged'
        : rows.length > 0;
  useUnsavedChangesGuard(isDirty, onDiscard);
  const onDirtyChange = props.edit ? undefined : props.onDirtyChange;
  useEffect(() => onDirtyChange?.(isDirty), [isDirty, onDirtyChange]);
  /** A form that goes away holds nothing: the owner of the draft hears it. */
  useMountEffect(() => () => onDirtyChange?.(false));

  /**
   * The form opens on Add a goal, or on Cancel when no Goal is offered; not when the page did.
   * The wizard's form opens on the field of its opening Goal.
   */
  useMountEffect(() => {
    if (openingGoal) fieldRefs.current.get(openingGoal.goalId)?.focus();
    else if (props.edit || !props.isPageOpened) (triggerRef.current ?? cancelRef.current)?.focus();
  });

  function markSaving(value: boolean) {
    setIsSaving(value);
    if (!props.edit) props.onSavingChange?.(value);
  }

  /**
   * A conflict puts the focus on Save Changes, which never loses it; when the conflict ends with
   * the form still open the lock of the refused save is released (US-06-07-web AC-5).
   */
  useEffect(() => {
    if (isStale) saveRef.current?.focus();
    else if (wasStale.current) isLocked.current = false;
    wasStale.current = isStale;
  }, [isStale]);

  /** The new row's field, a removed row's successor or Add a goal, once the rows are drawn. */
  useEffect(() => {
    const target = pendingFocus.current;
    if (target === null) return;
    pendingFocus.current = null;
    const timer = setTimeout(() => {
      (fieldRefs.current.get(target) ?? triggerRef.current)?.focus();
    }, 0);
    return () => clearTimeout(timer);
  }, [rows]);

  function add(goalId: string) {
    if (isSaving) return;
    const goal = offered.find((candidate) => candidate.goalId === goalId);
    if (!goal || isAtMax) return;
    pendingFocus.current = goalId;
    afterClose.current = rows.length + 1 < MAX_PLAN_GOALS ? goalId : null;
    setRows((current) => [...current, emptyRowOf(goal)]);
  }

  function remove(goalId: string) {
    if (isSaving) return;
    afterClose.current = null;
    const index = rows.findIndex((row) => row.goalId === goalId);
    pendingFocus.current = rows[index + 1]?.goalId ?? '';
    setRows((current) => current.filter((row) => row.goalId !== goalId));
  }

  /** The Select hands the focus back to Add a goal when its list closes: the new field takes it. */
  function handleTriggerFocus() {
    const goalId = afterClose.current;
    afterClose.current = null;
    if (goalId !== null) fieldRefs.current.get(goalId)?.focus();
  }

  function change(goalId: string, plannedAttention: string) {
    if (isSaving) return;
    setRows((current) =>
      current.map((row) => (row.goalId === goalId ? { ...row, plannedAttention } : row)),
    );
  }

  /** The committed order of a drop: the Goals in `ids` order, an unknown id ignored (AC-3). */
  function reorder(ids: string[]) {
    setRows((current) =>
      ids.flatMap((goalId) => current.find((row) => row.goalId === goalId) ?? []),
    );
  }

  function nameOf(goalId: string) {
    return rows.find((row) => row.goalId === goalId)?.name ?? '';
  }

  function fieldRef(goalId: string) {
    return (node: HTMLInputElement | null) => {
      if (node) fieldRefs.current.set(goalId, node);
      else fieldRefs.current.delete(goalId);
    };
  }

  /** The lock is set synchronously, and held after a `201`, a `200` or a conflict until freed. */
  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isLocked.current || isSaveDisabled) return;
    isLocked.current = true;
    if (document.activeElement === triggerRef.current) saveRef.current?.focus();
    markSaving(true);
    errorToast.clear();
    const outcome = await mutation.mutateAsync({
      version: edit ? edit.current.version : 0,
      goals: rows.map(({ goalId, plannedAttention }) => ({
        goalId,
        plannedAttention: plannedAttentionSchema.parse(plannedAttention),
      })),
    });
    if (outcome.kind === 'confirmed') {
      await leave();
      if (!props.edit) props.onConfirmed();
    } else if (outcome.kind === 'saved') {
      await leave();
      edit?.onSaved();
    } else if (outcome.kind === 'stale') {
      markSaving(false);
      edit?.onStale();
    } else if (outcome.kind === 'plan_exists') {
      showErrorToast({
        tone: 'warning',
        title: text.planExists,
        description: props.planExistsText ?? text.planExistsText,
      });
      await leave();
      if (!props.edit) props.onPlanExists();
    } else if (outcome.kind === 'goals_refused') {
      const refused = new Map(outcome.goals.map(({ goalId, state }) => [goalId, state]));
      pendingFocus.current = rows.find((row) => refused.has(row.goalId))?.goalId ?? null;
      setRows((current) =>
        current.map((row) => ({ ...row, refusal: refused.get(row.goalId) ?? row.refusal })),
      );
      isLocked.current = false;
      markSaving(false);
      onGoalsRefused();
    } else if (outcome.kind === 'week_refused') {
      errorToast.show({
        tone: 'destructive',
        title: text.saveFailed,
        description: text.weekRefused[WEEK_REFUSAL_TEXT[outcome.reason]],
      });
      isLocked.current = false;
      markSaving(false);
    } else if (outcome.kind === 'failed') {
      errorToast.show({
        tone: 'destructive',
        title: text.saveFailed,
        description: text.saveFailedText,
      });
      isLocked.current = false;
      markSaving(false);
    }
  }

  async function handleCancel() {
    if (isSaving) return;
    await leave();
    onCancel?.();
  }

  async function handleReload() {
    await leave();
    edit?.onReload();
  }

  return {
    handleReload,
    rows,
    options,
    isAtMax,
    isSaving,
    allocation,
    planChange,
    isStale,
    isSaveDisabled,
    triggerRef,
    cancelRef,
    saveRef,
    add,
    remove,
    handleTriggerFocus,
    change,
    reorder,
    ...reorderState,
    helpId,
    nameOf,
    fieldRef,
    onSubmit,
    handleCancel,
    expectedOf,
  };
}
