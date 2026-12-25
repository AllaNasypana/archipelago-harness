'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useRef, useState, type BaseSyntheticEvent } from 'react';
import { useForm, useWatch, type FieldError } from 'react-hook-form';
import { useFormDialog } from '@/hooks/use-form-dialog';
import { errorText, useI18n } from '@/features/i18n';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { useRefreshTransition } from '@/hooks/use-refresh-transition';
import { useSessionEndedRedirect } from '@/hooks/use-session-ended-redirect';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes-guard';
import { reportDashboardSave } from '@/lib/utils/dashboard-save-store';
import { descriptionLength, NOTE_MAX } from '@/lib/utils/description-length';
import {
  CONTRIBUTIONS_QUERY_KEY,
  CREATE_CONTRIBUTION_FIELDS,
  DURATION_ERROR_KEY,
  FIELD_FOCUS_TARGET,
} from '../constants';
import { postCreateContribution } from '../requests/post-create-contribution';
import { contributionFormSchema } from '../schemas/contribution-form-schema';
import { clearOnChangeRegister } from '../utils/clear-on-change-register';
import { isGoalRefusal } from '../utils/is-goal-refusal';
import type {
  ContributionFormData,
  ContributionFormInput,
  CreateContributionFieldErrors,
  CreateContributionOutcome,
  CreateContributionValues,
  ContributionFormOptions,
} from '../types';
import { useDayTotalWarning } from './use-day-total-warning';

/** The error code a refused Goal is shown with; its text is `contributions.form.goalUnavailable`. */
const GOAL_UNAVAILABLE = 'goal_unavailable';

export function useContributionForm(
  data: ContributionFormData | null,
  { fixedGoal: givenGoal, onSaved }: ContributionFormOptions = {},
) {
  const { messages } = useI18n();
  const router = useRouter();
  const [, startRefresh] = useRefreshTransition();
  const queryClient = useQueryClient();
  const redirectIfEnded = useSessionEndedRedirect();
  const { leave, request } = useLeaveGuard();
  const { close } = useFormDialog();
  const allGoals = data?.goals ?? [];
  const projects = data?.projects ?? [];
  /** The date of the opening: the default Date, the Date `max`, and the baseline of "changed". */
  const [today] = useState(() => data?.today ?? '');
  /** The fixed Goal of the opening: a re-read never swaps it (fixed mode only). */
  const [fixedGoal] = useState(givenGoal);
  const openingGoalId = fixedGoal?.id ?? '';
  /** One per opening, kept on every retry, so a repeat is recognised by the api (ADR-016 §3). */
  const [requestId] = useState(() => crypto.randomUUID());
  const [hasSaveFailed, setHasSaveFailed] = useState(false);
  /** The Goal NestJS refused: once a re-read no longer offers it, it counts as none chosen. */
  const [refusedGoalId, setRefusedGoalId] = useState('');
  /** The Project the user chose or a chosen Goal filled; a UI aid, never sent. */
  const [chosenProjectId, setChosenProjectId] = useState('');
  const isLocked = useRef(false);
  const hasSucceeded = useRef(false);
  const submitRef = useRef<HTMLButtonElement>(null);
  const fixedGoalRef = useRef<HTMLDivElement>(null);
  const mutation = useMutation({
    mutationFn: (values: CreateContributionValues) =>
      postCreateContribution({ ...values, requestId }, redirectIfEnded),
    onSettled: (outcome: CreateContributionOutcome | undefined) => {
      if (outcome?.kind === 'created') reportDashboardSave();
      if (outcome?.kind === 'session_ended') return;
      return queryClient.invalidateQueries({ queryKey: CONTRIBUTIONS_QUERY_KEY });
    },
  });
  const form = useForm<ContributionFormInput, unknown, CreateContributionValues>({
    resolver: zodResolver(contributionFormSchema),
    defaultValues: { goalId: openingGoalId, date: today, hours: '', minutes: '', note: '' },
    reValidateMode: 'onSubmit',
    shouldFocusError: false,
  });
  const [goalValue, date, hours, minutes, note] = useWatch({
    control: form.control,
    name: ['goalId', 'date', 'hours', 'minutes', 'note'],
  });
  const isRefusedGoalGone =
    !fixedGoal && goalValue === refusedGoalId && !allGoals.some(({ id }) => id === goalValue);
  const goalId = isRefusedGoalGone ? '' : goalValue;
  const projectId = projects.some(({ id }) => id === chosenProjectId) ? chosenProjectId : '';
  const goals = projectId ? allGoals.filter((goal) => goal.projectId === projectId) : allGoals;
  const dayTotalWarning = useDayTotalWarning(date, hours, minutes);
  const hasChanges =
    projectId !== '' ||
    goalId !== openingGoalId ||
    date !== today ||
    Boolean(hours || minutes || note);
  useUnsavedChangesGuard(hasChanges, close, 'dialog');
  const { errors } = form.formState;
  const noteLength = descriptionLength(note);

  const register = clearOnChangeRegister(form);

  function handleGoalChange(value: string, onChange: (value: string) => void) {
    form.clearErrors('goalId');
    onChange(value);
    if (projectId === '') {
      setChosenProjectId(allGoals.find(({ id }) => id === value)?.projectId ?? '');
    }
  }

  function handleProjectChange(value: string) {
    setChosenProjectId(value);
    if (goalId && allGoals.find(({ id }) => id === goalId)?.projectId !== value) {
      form.setValue('goalId', '');
      form.clearErrors('goalId');
    }
  }

  function handleDateChange(value: string, onChange: (value: string) => void) {
    form.clearErrors('date');
    onChange(value);
  }

  /** The first failing field in tab order takes the focus: react-hook-form does not know Duration. */
  function focusFirstFailing(failing: string[]) {
    const field = CREATE_CONTRIBUTION_FIELDS.find((name) => failing.includes(name));
    if (field === 'goalId' && fixedGoal) fixedGoalRef.current?.focus();
    else if (field) form.setFocus(FIELD_FOCUS_TARGET[field]);
  }

  function showFieldErrors(fieldErrors: CreateContributionFieldErrors, sentGoalId: string) {
    const failing = CREATE_CONTRIBUTION_FIELDS.filter((field) => fieldErrors[field]);
    for (const field of failing) {
      const code = fieldErrors[field]?.[0] ?? '';
      const message = field === 'goalId' && isGoalRefusal(code) ? GOAL_UNAVAILABLE : code;
      form.setError(field === 'durationMinutes' ? DURATION_ERROR_KEY : field, {
        type: 'server',
        message,
      });
    }
    focusFirstFailing(failing);
    if (failing.includes('goalId') && fieldErrors.goalId?.some(isGoalRefusal)) {
      setRefusedGoalId(sentGoalId);
      startRefresh(() => router.refresh());
    }
  }

  async function handleValid(values: CreateContributionValues) {
    const outcome = await mutation.mutateAsync(values);
    if (outcome.kind === 'created') {
      hasSucceeded.current = true;
      await leave();
      onSaved?.(outcome.saved);
      close();
    } else if (outcome.kind === 'field_errors') {
      showFieldErrors(outcome.fieldErrors, values.goalId);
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
    if (goalId !== goalValue) form.setValue('goalId', goalId);
    try {
      await form.handleSubmit(handleValid, (invalid) => focusFirstFailing(Object.keys(invalid)))();
    } finally {
      isLocked.current = false;
    }
  }

  const isBusy = form.formState.isSubmitting || mutation.data?.kind === 'created';

  /** Cancel is exempt from the guard: it takes the sentinel off, then closes. */
  async function handleCancel() {
    if (isBusy) return;
    await leave();
    close();
  }

  const textOf = (error?: FieldError) => {
    if (!error?.message) return undefined;
    return error.message === GOAL_UNAVAILABLE
      ? messages.contributions.form.goalUnavailable
      : errorText(messages, error.message);
  };

  return {
    register,
    control: form.control,
    goals,
    goalId,
    ...(fixedGoal ? {} : { projects, projectId, handleProjectChange }),
    today,
    fixedGoal,
    fixedGoalRef,
    handleGoalChange,
    handleDateChange,
    fieldErrors: {
      goalId: textOf(errors.goalId),
      date: textOf(errors.date),
      duration: textOf(errors[DURATION_ERROR_KEY]),
      note: textOf(errors.note),
    },
    noteLength,
    isNoteOverLimit: noteLength > NOTE_MAX,
    dayTotalWarning,
    hasSaveFailed,
    isBusy,
    submitRef,
    onSubmit,
    handleCancel,
    /** Esc, an outside click and the close control: ask first when values changed. */
    handleDismiss: () => request(close),
  };
}
