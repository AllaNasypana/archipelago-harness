'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useLayoutEffect, useRef, type BaseSyntheticEvent } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch, type FieldError, type UseFormRegister } from 'react-hook-form';
import { showErrorToast } from '@/components/ui/error-toast';
import { useErrorToast } from '@/hooks/use-error-toast';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { useMountEffect } from '@/hooks/use-mount-effect';
import { useSessionEndedRedirect } from '@/hooks/use-session-ended-redirect';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes-guard';
import { errorText, useI18n } from '@/features/i18n';
import type { Goal } from '@/lib/api/get-goal';
import { DESCRIPTION_MAX, descriptionLength } from '@/lib/utils/description-length';
import { GOAL_LIST_QUERY_KEY } from '@/lib/utils/goal-list-query-key';
import { nextMacrotask } from '@/lib/utils/next-macrotask';
import { UPDATE_GOAL_FIELDS } from '../constants';
import { patchUpdateGoal } from '../requests/patch-update-goal';
import { updateGoalSchema } from '../schemas/update-goal-schema';
import type { UpdateGoalFormInput, UpdateGoalOutcome, UpdateGoalValues } from '../types';

type UseEditGoalFormArgs = {
  goal: Goal;
  returnHref: string;
  isStale: boolean;
  onStale: () => void;
  onSubmitStart: () => void;
  /** Takes over after a save (and an unchanged submit) instead of the replace to `returnHref`. */
  onSaved?: () => void;
  /** Where an archived-meanwhile refusal leaves to; the Goal's Details by default. */
  archivedHref?: string;
};

export function useEditGoalForm({
  goal,
  returnHref,
  isStale,
  onStale,
  onSubmitStart,
  onSaved,
  archivedHref,
}: UseEditGoalFormArgs) {
  const { locale, messages } = useI18n();
  const router = useRouter();
  const queryClient = useQueryClient();
  const errorToast = useErrorToast();
  const redirectIfEnded = useSessionEndedRedirect();
  const isLocked = useRef(false);
  const hasLeft = useRef(false);
  const isSentinelDown = useRef(false);
  const isVisible = useRef(true);
  const mutation = useMutation({
    mutationFn: (values: UpdateGoalValues) =>
      patchUpdateGoal(goal.id, { ...values, version: goal.version }, redirectIfEnded),
    onSettled: (outcome: UpdateGoalOutcome | undefined) => {
      if (outcome?.kind === 'session_ended') return;
      return queryClient.invalidateQueries({ queryKey: GOAL_LIST_QUERY_KEY });
    },
  });
  const form = useForm<UpdateGoalFormInput, unknown, UpdateGoalValues>({
    resolver: zodResolver(updateGoalSchema),
    defaultValues: {
      name: goal.name,
      priority: goal.priority,
      description: goal.description ?? '',
      deadline: goal.deadline ?? '',
    },
    reValidateMode: 'onSubmit',
  });
  const { reset: resetForm, setFocus } = form;
  const { reset: resetMutation } = mutation;
  const { errors } = form.formState;
  const [name, priority, description, deadline] = useWatch({
    control: form.control,
    name: ['name', 'priority', 'description', 'deadline'],
  });
  const length = descriptionLength(description ?? '');
  const hasChanges =
    name !== goal.name ||
    priority !== goal.priority ||
    (description ?? '') !== (goal.description ?? '') ||
    (deadline ?? '') !== (goal.deadline ?? '');
  const { leave, dropSentinel, arm } = useLeaveGuard();
  useUnsavedChangesGuard(hasChanges, () => {});

  /**
   * After a conflict the sentinel is down while the form stays changed. A re-read that brings no
   * new version keeps the edits, so the sentinel and the Back listener come back (AC-5).
   */
  useLayoutEffect(() => {
    if (!isStale && isSentinelDown.current && hasChanges) {
      isSentinelDown.current = false;
      arm(() => {});
    }
  }, [isStale, hasChanges, arm]);

  /**
   * Activity keeps the page after the navigation away from it. Every time it is hidden the form
   * returns to the stored values of its mount, and an outcome that arrives meanwhile is dropped
   * (`02-guides/preserving-ui-state.md` → Resetting stale status messages; D-02-25).
   */
  useLayoutEffect(() => {
    isVisible.current = true;
    return () => {
      isVisible.current = false;
      hasLeft.current = false;
      resetForm();
      resetMutation();
    };
  }, [resetForm, resetMutation]);

  /** A form remounted by a conflict starts in Name; a later visit takes no focus (AC-3). */
  useMountEffect(() => {
    if (isStale) setFocus('name');
  });

  /**
   * Editing a field removes its error; it is checked again on the next submit only (AC-2).
   */
  const register: UseFormRegister<UpdateGoalFormInput> = (name, options) => {
    const field = form.register(name, options);
    return {
      ...field,
      onChange: (event) => {
        form.clearErrors(name);
        return field.onChange(event);
      },
    };
  };

  /** Choosing or clearing the Deadline removes its error (AC-6, pattern 10a). */
  function handleDeadlineChange(value: string, onChange: (value: string) => void) {
    form.clearErrors('deadline');
    onChange(value);
  }

  async function leaveFor(href: string) {
    hasLeft.current = true;
    await leave();
    router.replace(href);
  }

  async function finish() {
    if (!onSaved) return leaveFor(returnHref);
    hasLeft.current = true;
    await leave();
    onSaved();
  }

  async function handleValid(values: UpdateGoalValues) {
    const outcome = await mutation.mutateAsync(values);
    if (!isVisible.current) return;

    switch (outcome.kind) {
      case 'updated':
        await finish();
        return;
      case 'archived':
        showErrorToast({
          tone: 'warning',
          title:
            outcome.cause === 'goal'
              ? messages.goals.edit.goalArchivedNotSaved
              : messages.goals.edit.projectArchivedNotSaved,
        });
        await leaveFor(archivedHref ?? `/${locale}/goals/${goal.id}`);
        return;
      case 'stale':
        isSentinelDown.current = true;
        await dropSentinel();
        if (!isVisible.current) return;
        onStale();
        return;
      case 'session_ended':
        return;
      case 'field_errors':
        UPDATE_GOAL_FIELDS.filter((field) => outcome.fieldErrors[field]).forEach((field, index) => {
          form.setError(
            field,
            { type: 'server', message: outcome.fieldErrors[field]?.[0] },
            { shouldFocus: index === 0 },
          );
        });
        return;
      case 'unexpected':
        form.setFocus('name');
        await nextMacrotask(); // react-hook-form focuses in a timeout; the toast comes after it
        errorToast.show({ tone: 'destructive', title: messages.errors.unexpected });
    }
  }

  /** The lock is set synchronously: a disabled button alone cannot stop two submits in one tick. */
  async function onSubmit(event?: BaseSyntheticEvent) {
    event?.preventDefault();
    if (isLocked.current || hasLeft.current) return;
    isLocked.current = true;
    onSubmitStart();
    errorToast.clear();
    try {
      if (onSaved && !hasChanges) await finish();
      else await form.handleSubmit(handleValid)();
    } finally {
      isLocked.current = false;
    }
  }

  /** Cancel is exempt from the guard: it takes the sentinel off, then replaces Edit with the return target. */
  async function handleCancel(event: { preventDefault(): void }) {
    event.preventDefault();
    await leave();
    router.replace(returnHref);
  }

  const textOf = (error?: FieldError) =>
    error?.message ? errorText(messages, error.message) : undefined;
  const kind = mutation.data?.kind;

  return {
    register,
    control: form.control,
    handleDeadlineChange,
    fieldErrors: {
      name: textOf(errors.name),
      priority: textOf(errors.priority),
      description: textOf(errors.description),
      deadline: textOf(errors.deadline),
    },
    descriptionLength: length,
    isDescriptionOverLimit: errors.description !== undefined && length > DESCRIPTION_MAX,
    // Locked from submit until the route changes, or until the re-read after a conflict ends.
    isLoading:
      form.formState.isSubmitting ||
      kind === 'updated' ||
      kind === 'archived' ||
      (kind === 'stale' && isStale),
    onSubmit,
    handleCancel,
  };
}
