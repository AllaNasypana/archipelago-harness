'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState, type BaseSyntheticEvent } from 'react';
import { useForm, useWatch, type FieldError } from 'react-hook-form';
import { errorText, useI18n } from '@/features/i18n';
import { useFormDialog } from '@/hooks/use-form-dialog';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { useSessionEndedRedirect } from '@/hooks/use-session-ended-redirect';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes-guard';
import { reportDashboardSave } from '@/lib/utils/dashboard-save-store';
import { descriptionLength, NOTE_MAX } from '@/lib/utils/description-length';
import {
  CONTRIBUTIONS_QUERY_KEY,
  DURATION_ERROR_KEY,
  FIELD_FOCUS_TARGET,
  UPDATE_CONTRIBUTION_FIELDS,
} from '../constants';
import { patchUpdateContribution } from '../requests/patch-update-contribution';
import { contributionFormSchema } from '../schemas/contribution-form-schema';
import { clearOnChangeRegister } from '../utils/clear-on-change-register';
import { toEditValues } from '../utils/to-edit-values';
import { useCrossWeekLine } from './use-cross-week-line';
import { useDayTotalWarning } from './use-day-total-warning';
import { useEditContributionReload } from './use-edit-contribution-reload';
import type {
  ContributionFormInput,
  ContributionFormState,
  CreateContributionValues,
  EditableContribution,
  EditSection,
  UpdateContributionFieldErrors,
  UpdateContributionOutcome,
} from '../types';

/**
 * Edit's form state: prefilled from the row, saved with the `version` of the row it stands on;
 * mount it per opening. `today` is the api's, the Date `max`. `onDeleted` runs when the entry is
 * gone (AC-4); on a Goal Details `section`, a conflict reads the row from its newest entries and
 * `section.onLeft` runs when the entry left them (C1); a conflict or a lock changes the row in
 * place, the form is never remounted.
 */
export function useEditContributionForm(
  row: EditableContribution,
  today: string,
  onDeleted: () => void,
  section?: EditSection,
): ContributionFormState {
  const { messages } = useI18n();
  const queryClient = useQueryClient();
  const redirectIfEnded = useSessionEndedRedirect();
  const { arm, leave, request } = useLeaveGuard();
  const { close } = useFormDialog();
  /** The opening values: the form's defaults. */
  const [opening] = useState(() => toEditValues(row));
  const [hasSaveFailed, setHasSaveFailed] = useState(false);
  const isSubmitting = useRef(false);
  const hasSucceeded = useRef(false);
  const submitRef = useRef<HTMLButtonElement>(null);
  const fixedGoalRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const form = useForm<ContributionFormInput, unknown, CreateContributionValues>({
    resolver: zodResolver(contributionFormSchema),
    defaultValues: opening,
    reValidateMode: 'onSubmit',
    shouldFocusError: false,
  });
  const reload = useEditContributionReload({
    row,
    section,
    reset: (fresh) => form.reset(toEditValues(fresh)),
    onDeleted,
    onUnchanged: () => {
      setHasSaveFailed(true);
      submitRef.current?.focus();
      arm(close, 'dialog');
    },
  });
  const mutation = useMutation({
    mutationFn: ({ date, durationMinutes, note }: CreateContributionValues) =>
      patchUpdateContribution(
        reload.current.id,
        { date, durationMinutes, note, version: reload.current.version },
        redirectIfEnded,
      ),
    onSettled: (outcome: UpdateContributionOutcome | undefined) => {
      if (outcome?.kind === 'updated') reportDashboardSave();
      if (outcome?.kind === 'session_ended') return;
      return queryClient.invalidateQueries({ queryKey: CONTRIBUTIONS_QUERY_KEY });
    },
  });
  const [date, hours, minutes, note] = useWatch({
    control: form.control,
    name: ['date', 'hours', 'minutes', 'note'],
  });
  const baseline = toEditValues(reload.current);
  const hasChanges =
    date !== baseline.date ||
    hours !== baseline.hours ||
    minutes !== baseline.minutes ||
    note !== baseline.note;
  const { isLocked, lockReason } = reload;
  useUnsavedChangesGuard(hasChanges && !isLocked, close, 'dialog');
  const crossWeekLine = useCrossWeekLine(reload.current.date, date);
  const dayTotalWarning = useDayTotalWarning(date, hours, minutes, reload.current.id);

  /** A reset drops the registered fields until the next render, so Date takes the focus after it; a lock gives it to Close. */
  const { current } = reload;
  useEffect(() => {
    if (isLocked) closeRef.current?.focus();
    else if (current !== row) form.setFocus('date');
  }, [isLocked, current, row, form]);
  const { errors } = form.formState;
  const noteLength = descriptionLength(note);

  function handleDateChange(value: string, onChange: (value: string) => void) {
    form.clearErrors('date');
    onChange(value);
  }

  /** The first failing field in tab order takes the focus: react-hook-form does not know Duration. */
  function focusFirstFailing(failing: string[]) {
    const field = UPDATE_CONTRIBUTION_FIELDS.find((name) => failing.includes(name));
    if (field) form.setFocus(FIELD_FOCUS_TARGET[field]);
  }

  function showFieldErrors(fieldErrors: UpdateContributionFieldErrors) {
    const failing = UPDATE_CONTRIBUTION_FIELDS.filter((field) => fieldErrors[field]);
    for (const field of failing) {
      form.setError(field === 'durationMinutes' ? DURATION_ERROR_KEY : field, {
        type: 'server',
        message: fieldErrors[field]?.[0] ?? '',
      });
    }
    focusFirstFailing(failing);
  }

  async function handleValid(values: CreateContributionValues) {
    const outcome = await mutation.mutateAsync(values);
    if (outcome.kind === 'updated') {
      hasSucceeded.current = true;
      await leave();
      close();
    } else if (outcome.kind === 'field_errors') {
      showFieldErrors(outcome.fieldErrors);
    } else if (outcome.kind === 'week_finalized') {
      if (reload.handleWeekFinalized() === 'under_date') showFieldErrors(outcome.fieldErrors);
    } else if (outcome.kind === 'stale') {
      await reload.handleStale();
    } else if (outcome.kind === 'goal_completed') {
      reload.lock('goal_completed');
    } else if (outcome.kind === 'not_editable') {
      reload.lock('other');
    } else if (outcome.kind === 'deleted') {
      onDeleted();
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
    reload.onSubmitStart();
    try {
      await form.handleSubmit(handleValid, (invalid) => focusFirstFailing(Object.keys(invalid)))();
    } finally {
      isSubmitting.current = false;
    }
  }

  const isBusy =
    form.formState.isSubmitting || mutation.data?.kind === 'updated' || reload.isRereading;

  /** Cancel is exempt from the guard: it takes the sentinel off, then closes. */
  async function handleCancel() {
    if (isBusy) return;
    await leave();
    close();
  }

  const textOf = (error?: FieldError) =>
    error?.message ? errorText(messages, error.message) : undefined;

  return {
    register: clearOnChangeRegister(form),
    control: form.control,
    today,
    fixedGoal: { id: row.goal.id, name: row.goal.name, projectName: row.project.name },
    fixedGoalRef,
    handleDateChange,
    fieldErrors: {
      date: textOf(errors.date),
      duration: textOf(errors[DURATION_ERROR_KEY]),
      note: textOf(errors.note),
    },
    noteLength,
    isNoteOverLimit: noteLength > NOTE_MAX,
    dayTotalWarning: isLocked ? null : dayTotalWarning,
    crossWeekLine: isLocked ? null : crossWeekLine,
    isStale: reload.isStale && !reload.isRereading,
    isLocked,
    lockReason,
    closeRef,
    hasSaveFailed,
    isBusy,
    submitRef,
    onSubmit,
    handleCancel,
    handleDismiss: () => request(close),
  };
}
