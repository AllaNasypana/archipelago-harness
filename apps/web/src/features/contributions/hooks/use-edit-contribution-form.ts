'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef, useState, type BaseSyntheticEvent } from 'react';
import { useForm, useWatch, type FieldError } from 'react-hook-form';
import { errorText, useI18n } from '@/features/i18n';
import { useFormDialog } from '@/hooks/use-form-dialog';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { useSessionEndedRedirect } from '@/hooks/use-session-ended-redirect';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes-guard';
import { descriptionLength } from '@/lib/utils/description-length';
import {
  CONTRIBUTIONS_QUERY_KEY,
  DURATION_ERROR_KEY,
  FIELD_FOCUS_TARGET,
  NOTE_MAX,
  UPDATE_CONTRIBUTION_FIELDS,
} from '../constants';
import { patchUpdateContribution } from '../requests/patch-update-contribution';
import { contributionFormSchema } from '../schemas/contribution-form-schema';
import { clearOnChangeRegister } from '../utils/clear-on-change-register';
import { toEditValues } from '../utils/to-edit-values';
import type {
  ContributionFormInput,
  ContributionFormState,
  CreateContributionValues,
  EditableContribution,
  UpdateContributionFieldErrors,
  UpdateContributionOutcome,
} from '../types';

/** Edit's form state: prefilled from the row, saved with the row's `version`; mount it per opening. `today` is the api's, the Date `max`. */
export function useEditContributionForm(
  row: EditableContribution,
  today: string,
): ContributionFormState {
  const { messages } = useI18n();
  const queryClient = useQueryClient();
  const redirectIfEnded = useSessionEndedRedirect();
  const { leave, request } = useLeaveGuard();
  const { close } = useFormDialog();
  /** The opening values: the defaults and the baseline of "changed". */
  const [opening] = useState(() => toEditValues(row));
  const [hasSaveFailed, setHasSaveFailed] = useState(false);
  const isLocked = useRef(false);
  const hasSucceeded = useRef(false);
  const submitRef = useRef<HTMLButtonElement>(null);
  const fixedGoalRef = useRef<HTMLDivElement>(null);
  const mutation = useMutation({
    mutationFn: ({ date, durationMinutes, note }: CreateContributionValues) =>
      patchUpdateContribution(
        row.id,
        { date, durationMinutes, note, version: row.version },
        redirectIfEnded,
      ),
    onSettled: (outcome: UpdateContributionOutcome | undefined) => {
      if (outcome?.kind === 'session_ended') return;
      return queryClient.invalidateQueries({ queryKey: CONTRIBUTIONS_QUERY_KEY });
    },
  });
  const form = useForm<ContributionFormInput, unknown, CreateContributionValues>({
    resolver: zodResolver(contributionFormSchema),
    defaultValues: opening,
    reValidateMode: 'onSubmit',
    shouldFocusError: false,
  });
  const [date, hours, minutes, note] = useWatch({
    control: form.control,
    name: ['date', 'hours', 'minutes', 'note'],
  });
  const hasChanges =
    date !== opening.date ||
    hours !== opening.hours ||
    minutes !== opening.minutes ||
    note !== opening.note;
  useUnsavedChangesGuard(hasChanges, close, 'dialog');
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
    } else if (outcome.kind === 'unexpected') {
      setHasSaveFailed(true);
      submitRef.current?.focus();
    }
  }

  /** The lock is set synchronously: a disabled button alone cannot stop two submits in one tick. */
  async function onSubmit(event?: BaseSyntheticEvent) {
    event?.preventDefault();
    if (isLocked.current || hasSucceeded.current) return;
    isLocked.current = true;
    setHasSaveFailed(false);
    try {
      await form.handleSubmit(handleValid, (invalid) => focusFirstFailing(Object.keys(invalid)))();
    } finally {
      isLocked.current = false;
    }
  }

  const isBusy = form.formState.isSubmitting || mutation.data?.kind === 'updated';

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
    hasSaveFailed,
    isBusy,
    submitRef,
    onSubmit,
    handleCancel,
    handleDismiss: () => request(close),
  };
}
