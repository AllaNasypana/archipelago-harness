'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState, type BaseSyntheticEvent } from 'react';
import { useForm, useWatch, type FieldError, type UseFormRegister } from 'react-hook-form';
import { useErrorToast } from '@/hooks/use-error-toast';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { useSessionEndedRedirect } from '@/hooks/use-session-ended-redirect';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes-guard';
import { errorText, useI18n } from '@/features/i18n';
import { DESCRIPTION_MAX, descriptionLength } from '@/lib/utils/description-length';
import { GOAL_LIST_QUERY_KEY } from '@/lib/utils/goal-list-query-key';
import { PROJECTS_QUERY_KEY } from '@/lib/utils/projects-query-key';
import { nextMacrotask } from '@/lib/utils/next-macrotask';
import type { CreatedGoal } from '@/types/goal';
import { CREATE_GOAL_FIELDS } from '../constants';
import { postCreateGoal } from '../requests/post-create-goal';
import type {
  CreateGoalFormInput,
  CreateGoalOutcome,
  CreateGoalValues,
  ProjectOption,
} from '../types';
import { createGoalSchema } from '../schemas/create-goal-schema';
import { goalResolver } from '../utils/goal-resolver';

type UseCreateGoalFormOptions = {
  projects: ProjectOption[];
  initialProjectId?: string;
  returnHref?: string;
  onCreated?: (goal: CreatedGoal) => void;
};

export function useCreateGoalForm({
  projects,
  initialProjectId,
  returnHref,
  onCreated,
}: UseCreateGoalFormOptions) {
  const { locale, messages } = useI18n();
  const router = useRouter();
  const queryClient = useQueryClient();
  const errorToast = useErrorToast();
  const redirectIfEnded = useSessionEndedRedirect();
  const { leave } = useLeaveGuard();
  /** Projects NestJS refused as archived while the form was open; they are no longer offered. */
  const [refusedProjectIds, setRefusedProjectIds] = useState<string[]>([]);
  const openingProjectId = initialProjectId ?? '';
  const isLocked = useRef(false);
  const hasSucceeded = useRef(false);
  const isDiscarded = useRef(false);
  const deadlineInput = useRef<HTMLInputElement | null>(null);
  /** Read at each submit, not during render: only the input knows a partly typed date. */
  function readDeadline() {
    const input = deadlineInput.current;
    return { value: input?.value ?? '', badInput: input?.validity.badInput ?? false };
  }
  const mutation = useMutation({
    mutationFn: (values: CreateGoalValues) => postCreateGoal(values, redirectIfEnded),
    onSettled: (outcome: CreateGoalOutcome | undefined) => {
      if (outcome?.kind === 'session_ended') return;
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: GOAL_LIST_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEY }),
      ]);
    },
  });
  const form = useForm<CreateGoalFormInput, unknown, CreateGoalValues>({
    resolver: (values, context, options) =>
      goalResolver(createGoalSchema, readDeadline)(values, context, options),
    defaultValues: { name: '', projectId: openingProjectId, description: '', deadline: '' },
    reValidateMode: 'onSubmit',
  });
  const [nameValue, projectIdValue, priorityValue, descriptionValue, deadlineValue] = useWatch({
    control: form.control,
    name: ['name', 'projectId', 'priority', 'description', 'deadline'],
  });
  /** Raw values against the opening ones: an unchecked radio reads `null`, which RHF's `isDirty` counts as a change. */
  const hasChanges =
    [nameValue, priorityValue, descriptionValue, deadlineValue].some(Boolean) ||
    (projectIdValue ?? '') !== openingProjectId;
  useUnsavedChangesGuard(hasChanges, () => {
    isDiscarded.current = true;
  });
  /** The Project of a usable `?projectId=` is fixed until NestJS refuses it as archived (D-03-36, D-03-38). */
  const isInitialRefused =
    initialProjectId !== undefined && refusedProjectIds.includes(initialProjectId);
  const lockedProject = isInitialRefused
    ? undefined
    : projects.find(({ id }) => id === initialProjectId);
  const { setFocus } = form;
  /** `setError({ shouldFocus })` cannot focus the select before it mounts; this runs after the unlock render. */
  useEffect(() => {
    if (isInitialRefused) setFocus('projectId');
  }, [isInitialRefused, setFocus]);
  const { reset: resetForm } = form;
  const { reset: resetMutation } = mutation;
  const { errors } = form.formState;
  const length = descriptionLength(descriptionValue ?? '');

  /**
   * Activity keeps the page after the navigation to the new Goal; once hidden after a create,
   * the form starts fresh (`02-guides/preserving-ui-state.md` → Resetting stale status messages);
   * so does a form left by Discard Changes. A draft that was not submitted or discarded is kept.
   */
  useLayoutEffect(
    () => () => {
      if (!hasSucceeded.current && !isDiscarded.current) return;
      hasSucceeded.current = false;
      isDiscarded.current = false;
      resetForm();
      resetMutation();
    },
    [resetForm, resetMutation],
  );

  /**
   * Editing a field removes its error; it is checked again on the next submit only (AC-2). The
   * Deadline input is kept: only it knows a partly typed date (`validity.badInput`, D-03-19).
   */
  const register: UseFormRegister<CreateGoalFormInput> = (name, options) => {
    const field = form.register(name, options);
    return {
      ...field,
      ref: (element) => {
        if (name === 'deadline') deadlineInput.current = element as HTMLInputElement | null;
        field.ref(element);
      },
      onChange: (event) => {
        form.clearErrors(name);
        return field.onChange(event);
      },
    };
  };

  /** Choosing a Project removes its error, as editing any other field does (AC-2, pattern 10a). */
  function handleProjectChange(value: string, onChange: (value: string) => void) {
    form.clearErrors('projectId');
    onChange(value);
  }

  async function handleValid(values: CreateGoalValues) {
    const outcome = await mutation.mutateAsync(values);
    if (outcome.kind === 'created') {
      hasSucceeded.current = true;
      await leave();
      if (onCreated) onCreated(outcome.goal);
      else router.replace(`/${locale}/goals/${outcome.goal.id}`);
      return;
    }
    if (outcome.kind === 'session_ended') return;

    if (outcome.kind === 'field_errors') {
      CREATE_GOAL_FIELDS.filter((field) => outcome.fieldErrors[field]).forEach((field, index) => {
        form.setError(
          field,
          { type: 'server', message: outcome.fieldErrors[field]?.[0] },
          { shouldFocus: index === 0 },
        );
      });
      return;
    }

    if (outcome.kind === 'project_archived') {
      setRefusedProjectIds((ids) => [...ids, values.projectId]);
      form.setValue('projectId', '');
      form.setError(
        'projectId',
        { type: 'server', message: 'project_archived' },
        { shouldFocus: true },
      );
      return;
    }

    form.setFocus('name');
    await nextMacrotask(); // react-hook-form focuses in a timeout; the toast comes after it
    errorToast.show({ tone: 'destructive', title: messages.errors.unexpected });
  }

  /** The lock is set synchronously: a disabled button alone cannot stop two submits in one tick. */
  async function onSubmit(event?: BaseSyntheticEvent) {
    event?.preventDefault();
    if (isLocked.current || hasSucceeded.current) return;
    isLocked.current = true;
    errorToast.clear();
    try {
      await form.handleSubmit(handleValid)();
    } finally {
      isLocked.current = false;
    }
  }

  const cancelHref = returnHref ?? `/${locale}/goals`;

  /** Cancel is exempt from the guard: it takes the sentinel off, then goes back to where the form was opened from. */
  async function handleCancel(event: { preventDefault(): void }) {
    event.preventDefault();
    await leave();
    router.push(cancelHref);
  }

  const textOf = (error?: FieldError) =>
    error?.message ? errorText(messages, error.message) : undefined;

  return {
    register,
    control: form.control,
    handleProjectChange,
    fieldErrors: {
      name: textOf(errors.name),
      projectId: textOf(errors.projectId),
      priority: textOf(errors.priority),
      description: textOf(errors.description),
      deadline: textOf(errors.deadline),
    },
    descriptionLength: length,
    isDescriptionOverLimit: errors.description !== undefined && length > DESCRIPTION_MAX,
    isLoading: form.formState.isSubmitting || mutation.data?.kind === 'created',
    onSubmit,
    handleCancel,
    lockedProject,
    offeredProjects: projects.filter(({ id }) => !refusedProjectIds.includes(id)),
    cancelHref,
  };
}
