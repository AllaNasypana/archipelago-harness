'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import {
  useEffect,
  useRef,
  useState,
  type BaseSyntheticEvent,
  type ChangeEvent,
  type MouseEvent,
} from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { errorText, useI18n } from '@/features/i18n';
import { useFormDialogValue } from '@/hooks/use-form-dialog-value';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { useRefreshTransition } from '@/hooks/use-refresh-transition';
import { useSessionEndedRedirect } from '@/hooks/use-session-ended-redirect';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes-guard';
import { reportDashboardSave } from '@/lib/utils/dashboard-save-store';
import { descriptionLength, NOTE_MAX } from '@/lib/utils/description-length';
import { GOAL_LIST_QUERY_KEY } from '@/lib/utils/goal-list-query-key';
import { UPDATE_PROGRESS_FIELDS } from '../constants';
import { patchUpdateGoalProgress } from '../requests/patch-update-goal-progress';
import { updateProgressFormSchema } from '../schemas/update-progress-form-schema';
import { goalProgressEventsQueryKey } from '../utils/goal-progress-events-query';
import { parseProgressText } from '../utils/parse-progress-text';
import { useProgressReread } from './use-progress-reread';
import type {
  ProgressDialogStatus,
  ReReadKind,
  UpdateGoalProgressBody,
  UpdateGoalProgressOutcome,
  UpdateProgressField,
  UpdateProgressFormInput,
  UpdateProgressGoal,
} from '../types';

/**
 * The state of the Update Progress dialog; mount it per opening. The id is the opening's; the
 * percentage and `version` it stands on change only through Reload (R4, R9, ADR-012).
 */
export function useUpdateProgressForm(goal: UpdateProgressGoal) {
  const { messages } = useI18n();
  const router = useRouter();
  const [, startRefresh] = useRefreshTransition();
  const queryClient = useQueryClient();
  const redirectIfEnded = useSessionEndedRedirect();
  const { leave, request } = useLeaveGuard();
  const { close, openerRef, forgetOpener } = useFormDialogValue();
  const [opening] = useState(goal);
  const { id: openingId } = opening;
  const [current, setCurrent] = useState({ progress: opening.progress, version: opening.version });
  const [status, setStatus] = useState<ProgressDialogStatus>('open');
  const [latestProgress, setLatestProgress] = useState(opening.progress);
  const [reloaded, setReloaded] = useState<{ percent: number } | null>(null);
  const [isUnchanged, setIsUnchanged] = useState(false);
  const [sliderValue, setSliderValue] = useState(opening.progress);
  const [hasSaveFailed, setHasSaveFailed] = useState(false);
  const isSubmitting = useRef(false);
  const hasSucceeded = useRef(false);
  const submitRef = useRef<HTMLButtonElement>(null);
  const reloadRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const sliderRef = useRef<HTMLInputElement>(null);
  const form = useForm<UpdateProgressFormInput>({
    defaultValues: { progress: String(opening.progress), note: '' },
  });
  const isStale = status === 'stale';
  const isLocked = status === 'locked';
  const { kind, reread } = useProgressReread(goal, judge);
  const isRereading = kind === 'answer';
  const mutation = useMutation({
    mutationFn: (body: UpdateGoalProgressBody) =>
      patchUpdateGoalProgress(openingId, body, redirectIfEnded),
    onSettled: (outcome: UpdateGoalProgressOutcome | undefined) => {
      if (outcome?.kind === 'updated') reportDashboardSave();
      if (outcome?.kind === 'session_ended') return;
      if (outcome?.kind === 'updated') startRefresh(() => router.refresh());
      else if (
        outcome?.kind === 'field_errors' ||
        // Offline, a re-read is a full page load: the failure stays on the page as it is.
        (outcome?.kind === 'unexpected' && navigator.onLine)
      ) {
        reread('settle');
      }
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: goalProgressEventsQueryKey(openingId) }),
        queryClient.invalidateQueries({ queryKey: GOAL_LIST_QUERY_KEY }),
      ]);
    },
  });
  const [progressText, note] = useWatch({ control: form.control, name: ['progress', 'note'] });
  const hasChanges = parseProgressText(progressText) !== current.progress || note !== '';
  useUnsavedChangesGuard(hasChanges && !isLocked, close, 'dialog');
  const noteLength = descriptionLength(note);

  /** Checked while typing (design README → Update Progress dialog); the first code per field. */
  const checked = updateProgressFormSchema.safeParse({ progress: progressText, note });
  const liveCode = (field: UpdateProgressField) =>
    checked.success ? undefined : checked.error.issues.find((i) => i.path[0] === field)?.message;
  const shownCode = (field: UpdateProgressField) =>
    liveCode(field) ?? form.formState.errors[field]?.message;
  const progressCode = shownCode('progress');
  const noteCode = shownCode('note');
  const progressError = progressCode && errorText(messages, progressCode);
  const noteError = noteCode && errorText(messages, noteCode);
  const isSameValue = parseProgressText(progressText) === current.progress;
  const isBlocked =
    liveCode('progress') !== undefined ||
    liveCode('note') !== undefined ||
    isSameValue ||
    status !== 'open';

  /** Judges the fresh Goal at the end of a re-read: not updatable first, then the `version`. */
  function judge(rereadKind: Exclude<ReReadKind, 'settle'>, fresh: UpdateProgressGoal) {
    if (!fresh.canUpdate) {
      forgetOpener();
      setStatus('locked');
    } else if (rereadKind === 'reload') {
      setCurrent({ progress: fresh.progress, version: fresh.version });
      setSliderValue(fresh.progress);
      form.setValue('progress', String(fresh.progress));
      form.clearErrors('progress');
      setStatus('open');
      setReloaded({ percent: fresh.progress });
    } else if (fresh.version !== current.version) {
      setLatestProgress(fresh.progress);
      setReloaded(null);
      setStatus('stale');
    } else {
      setIsUnchanged(true);
    }
  }

  /** Stale → Reload Current Progress, locked → Close, after a Reload → the slider. */
  useEffect(() => {
    if (status === 'stale') reloadRef.current?.focus();
    else if (status === 'locked') closeRef.current?.focus();
  }, [status]);
  useEffect(() => {
    if (reloaded) sliderRef.current?.focus();
  }, [reloaded]);

  /** Valid text moves the slider; invalid text leaves it at the last valid value. */
  function register(name: UpdateProgressField) {
    const field =
      name === 'note'
        ? form.register('note')
        : form.register('progress', {
            onChange: (event: { target: { value: string } }) => {
              const value = parseProgressText(event.target.value);
              if (value !== null) setSliderValue(value);
            },
          });
    return {
      ...field,
      onChange: (event: Parameters<typeof field.onChange>[0]) => {
        form.clearErrors(name);
        return field.onChange(event);
      },
    };
  }

  function handleSliderChange(event: ChangeEvent<HTMLInputElement>) {
    const value = Number(event.target.value);
    setSliderValue(value);
    form.setValue('progress', String(value));
    form.clearErrors('progress');
  }

  /** A press is cancelled only while the controls are disabled: it is what moves the focus. */
  function handleDisabledMouseDown(event: MouseEvent<HTMLDivElement>) {
    if (isStale || isLocked) event.preventDefault();
  }

  async function save() {
    const values = updateProgressFormSchema.parse(form.getValues());
    const outcome = await mutation.mutateAsync({ ...values, version: current.version });
    if (outcome.kind === 'updated') {
      hasSucceeded.current = true;
      await leave();
      if (openerRef.current?.hasAttribute('data-empty-history')) forgetOpener();
      close();
    } else if (outcome.kind === 'field_errors') {
      for (const field of UPDATE_PROGRESS_FIELDS) {
        const code = outcome.fieldErrors[field]?.[0];
        if (code) form.setError(field, { type: 'server', message: code });
      }
      const first = UPDATE_PROGRESS_FIELDS.find((field) => outcome.fieldErrors[field]);
      if (first) form.setFocus(first);
    } else if (outcome.kind === 'unexpected') {
      setHasSaveFailed(true);
      submitRef.current?.focus();
    } else if (outcome.kind === 'stale') {
      reread('answer');
    } else if (outcome.kind === 'locked') {
      forgetOpener();
      setStatus('locked');
      await leave();
      startRefresh(() => router.refresh());
    }
  }

  /** The lock is set synchronously: a disabled button alone cannot stop two submits in one tick. */
  async function onSubmit(event?: BaseSyntheticEvent) {
    event?.preventDefault();
    if (isSubmitting.current || hasSucceeded.current || isBlocked || isRereading) return;
    isSubmitting.current = true;
    setHasSaveFailed(false);
    setIsUnchanged(false);
    try {
      await save();
    } finally {
      isSubmitting.current = false;
    }
  }

  const isBusy = mutation.isPending || mutation.data?.kind === 'updated' || isRereading;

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
    handleDisabledMouseDown,
    noteLength,
    isNoteOverLimit: noteLength > NOTE_MAX,
    progressError,
    noteError,
    isSameValue,
    isBlocked,
    hasSaveFailed,
    isBusy,
    submitRef,
    onSubmit,
    handleCancel,
    current,
    isStale,
    isLocked,
    isReloading: kind === 'reload',
    isUnchanged,
    latestProgress,
    reloaded,
    handleReload: () => reread('reload'),
    reloadRef,
    closeRef,
    sliderRef,
    handleDismiss: () => request(close),
  };
}
