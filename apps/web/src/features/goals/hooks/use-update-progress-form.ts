'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import {
  startTransition,
  useRef,
  useState,
  type BaseSyntheticEvent,
  type ChangeEvent,
} from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useFormDialogValue } from '@/hooks/use-form-dialog-value';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { useSessionEndedRedirect } from '@/hooks/use-session-ended-redirect';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes-guard';
import { descriptionLength, NOTE_MAX } from '@/lib/utils/description-length';
import { GOAL_LIST_QUERY_KEY } from '@/lib/utils/goal-list-query-key';
import { patchUpdateGoalProgress } from '../requests/patch-update-goal-progress';
import { goalProgressEventsQueryKey } from '../utils/goal-progress-events-query';
import { parseProgressText } from '../utils/parse-progress-text';
import type {
  UpdateGoalProgressBody,
  UpdateGoalProgressOutcome,
  UpdateProgressFormInput,
  UpdateProgressGoal,
} from '../types';

/**
 * The state of the Update Progress dialog; mount it per opening. The id, percentage and version
 * of the opening are fixed: a page re-read never swaps them (R9, ADR-012).
 */
export function useUpdateProgressForm(goal: UpdateProgressGoal) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const redirectIfEnded = useSessionEndedRedirect();
  const { leave, request } = useLeaveGuard();
  const { close, openerRef, forgetOpener } = useFormDialogValue();
  const [opening] = useState(goal);
  const { id: openingId, progress: openingProgress, version: openingVersion } = opening;
  const [sliderValue, setSliderValue] = useState(openingProgress);
  const [hasSaveFailed, setHasSaveFailed] = useState(false);
  const isSubmitting = useRef(false);
  const hasSucceeded = useRef(false);
  const submitRef = useRef<HTMLButtonElement>(null);
  const form = useForm<UpdateProgressFormInput>({
    defaultValues: { progress: String(openingProgress), note: '' },
  });
  const mutation = useMutation({
    mutationFn: (body: UpdateGoalProgressBody) =>
      patchUpdateGoalProgress(openingId, body, redirectIfEnded),
    onSettled: (outcome: UpdateGoalProgressOutcome | undefined) => {
      if (outcome?.kind === 'session_ended') return;
      startTransition(() => router.refresh());
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: goalProgressEventsQueryKey(openingId) }),
        queryClient.invalidateQueries({ queryKey: GOAL_LIST_QUERY_KEY }),
      ]);
    },
  });
  const [progressText, note] = useWatch({ control: form.control, name: ['progress', 'note'] });
  const hasChanges = parseProgressText(progressText) !== openingProgress || note !== '';
  useUnsavedChangesGuard(hasChanges, close, 'dialog');
  const noteLength = descriptionLength(note);

  /** Valid text moves the slider; invalid text leaves it at the last valid value. */
  function register(name: keyof UpdateProgressFormInput) {
    if (name === 'note') return form.register('note');
    return form.register('progress', {
      onChange: (event: { target: { value: string } }) => {
        const value = parseProgressText(event.target.value);
        if (value !== null) setSliderValue(value);
      },
    });
  }

  function handleSliderChange(event: ChangeEvent<HTMLInputElement>) {
    const value = Number(event.target.value);
    setSliderValue(value);
    form.setValue('progress', String(value));
  }

  async function save() {
    const text = form.getValues('progress');
    const noteText = form.getValues('note');
    const outcome = await mutation.mutateAsync({
      progress: parseProgressText(text) ?? text,
      note: noteText === '' ? null : noteText,
      version: openingVersion,
    });
    if (outcome.kind === 'updated') {
      hasSucceeded.current = true;
      await leave();
      if (openerRef.current?.hasAttribute('data-empty-history')) forgetOpener();
      close();
    } else if (outcome.kind === 'unexpected') {
      setHasSaveFailed(true);
      submitRef.current?.focus();
    }
  }

  /** The lock is set synchronously: a disabled button alone cannot stop two submits in one tick. */
  async function onSubmit(event?: BaseSyntheticEvent) {
    event?.preventDefault();
    if (isSubmitting.current || hasSucceeded.current) return;
    isSubmitting.current = true;
    setHasSaveFailed(false);
    try {
      await save();
    } finally {
      isSubmitting.current = false;
    }
  }

  const isBusy = mutation.isPending || mutation.data?.kind === 'updated';

  /** Cancel is exempt from the guard: it takes the sentinel off, then closes. */
  async function handleCancel() {
    if (isBusy) return;
    await leave();
    close();
  }

  return {
    opening,
    register,
    sliderValue,
    handleSliderChange,
    noteLength,
    isNoteOverLimit: noteLength > NOTE_MAX,
    hasSaveFailed,
    isBusy,
    submitRef,
    onSubmit,
    handleCancel,
    handleDismiss: () => request(close),
  };
}
