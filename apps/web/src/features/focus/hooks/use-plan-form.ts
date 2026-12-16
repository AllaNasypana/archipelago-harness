'use client';

import { useMutation } from '@tanstack/react-query';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { showErrorToast } from '@/components/ui/error-toast';
import { formatMessage, useI18n } from '@/features/i18n';
import { useErrorToast } from '@/hooks/use-error-toast';
import { useMountEffect } from '@/hooks/use-mount-effect';
import { useSessionEndedRedirect } from '@/hooks/use-session-ended-redirect';
import { MAX_PLAN_GOALS, WEEK_REFUSAL_TEXT } from '../constants';
import { postConfirmPlan } from '../requests/post-confirm-plan';
import { plannedAttentionSchema } from '../schemas/planned-attention-schema';
import { planAllocationOf } from '../utils/plan-allocation';
import { useExpectedAttention } from './use-expected-attention';
import { usePlanReorder } from './use-plan-reorder';
import type { ConfirmPlanBody, PlanFormProps, PlanRow } from '../types';

/** The state of the plan form: the rows, the Goals still offered and the confirm (AC-1 to AC-6). */
export function usePlanForm({
  week,
  eligibleGoals,
  onConfirmed,
  onPlanExists,
  onGoalsRefused,
  onCancel,
}: PlanFormProps) {
  const { messages } = useI18n();
  const text = messages.focus.plan.form;
  const redirectIfEnded = useSessionEndedRedirect();
  const errorToast = useErrorToast();
  const [rows, setRows] = useState<PlanRow[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const isLocked = useRef(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const fieldRefs = useRef(new Map<string, HTMLInputElement>());
  const pendingFocus = useRef<string | null>(null);
  const afterClose = useRef<string | null>(null);
  const mutation = useMutation({
    mutationFn: (body: ConfirmPlanBody) => postConfirmPlan(week, body, redirectIfEnded),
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

  /** The form opens on Add a goal, or on Cancel when no Goal is offered. */
  useMountEffect(() => {
    (triggerRef.current ?? cancelRef.current)?.focus();
  });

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
    const goal = offered.find((candidate) => candidate.goalId === goalId);
    if (!goal || isAtMax) return;
    pendingFocus.current = goalId;
    afterClose.current = rows.length + 1 < MAX_PLAN_GOALS ? goalId : null;
    setRows([...rows, { ...goal, plannedAttention: '', refusal: null }]);
  }

  function remove(goalId: string) {
    afterClose.current = null;
    const index = rows.findIndex((row) => row.goalId === goalId);
    pendingFocus.current = rows[index + 1]?.goalId ?? '';
    setRows(rows.filter((row) => row.goalId !== goalId));
  }

  /** The Select hands the focus back to Add a goal when its list closes: the new field takes it. */
  function handleTriggerFocus() {
    const goalId = afterClose.current;
    afterClose.current = null;
    if (goalId !== null) fieldRefs.current.get(goalId)?.focus();
  }

  function change(goalId: string, plannedAttention: string) {
    setRows(rows.map((row) => (row.goalId === goalId ? { ...row, plannedAttention } : row)));
  }

  /** The committed order of a drop: the Goals in `ids` order, an unknown id ignored (AC-3). */
  function reorder(ids: string[]) {
    setRows(ids.flatMap((goalId) => rows.find((row) => row.goalId === goalId) ?? []));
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

  /** The lock is set synchronously, and held after a `201` or a 409 until the form unmounts. */
  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isLocked.current || allocation.isBlocked) return;
    isLocked.current = true;
    setIsSaving(true);
    errorToast.clear();
    const outcome = await mutation.mutateAsync({
      version: 0,
      goals: rows.map(({ goalId, plannedAttention }) => ({
        goalId,
        plannedAttention: plannedAttentionSchema.parse(plannedAttention),
      })),
    });
    if (outcome.kind === 'confirmed') {
      onConfirmed();
    } else if (outcome.kind === 'plan_exists') {
      showErrorToast({ tone: 'warning', title: text.planExists, description: text.planExistsText });
      onPlanExists();
    } else if (outcome.kind === 'goals_refused') {
      const refused = new Map(outcome.goals.map(({ goalId, state }) => [goalId, state]));
      pendingFocus.current = rows.find((row) => refused.has(row.goalId))?.goalId ?? null;
      setRows(rows.map((row) => ({ ...row, refusal: refused.get(row.goalId) ?? row.refusal })));
      isLocked.current = false;
      setIsSaving(false);
      onGoalsRefused();
    } else if (outcome.kind === 'week_refused') {
      errorToast.show({
        tone: 'destructive',
        title: text.saveFailed,
        description: text.weekRefused[WEEK_REFUSAL_TEXT[outcome.reason]],
      });
      isLocked.current = false;
      setIsSaving(false);
    } else if (outcome.kind === 'failed') {
      errorToast.show({
        tone: 'destructive',
        title: text.saveFailed,
        description: text.saveFailedText,
      });
      isLocked.current = false;
      setIsSaving(false);
    }
  }

  function handleCancel() {
    if (!isSaving) onCancel();
  }

  return {
    rows,
    options,
    isAtMax,
    isSaving,
    allocation,
    triggerRef,
    cancelRef,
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
