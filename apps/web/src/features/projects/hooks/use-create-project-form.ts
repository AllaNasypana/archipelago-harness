'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useLayoutEffect, useRef, type BaseSyntheticEvent } from 'react';
import { useForm, useWatch, type FieldError, type UseFormRegister } from 'react-hook-form';
import { useErrorToast } from '@/hooks/use-error-toast';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { useMountEffect } from '@/hooks/use-mount-effect';
import { useSessionEndedRedirect } from '@/hooks/use-session-ended-redirect';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes-guard';
import { errorText, useI18n } from '@/features/i18n';
import { DESCRIPTION_MAX, descriptionLength } from '@/lib/utils/description-length';
import { nextMacrotask } from '@/lib/utils/next-macrotask';
import type { CreatedProject } from '@/types/project';
import { CREATE_PROJECT_FIELDS } from '../constants';
import { postCreateProject } from '../requests/post-create-project';
import { createProjectSchema } from '../schemas/create-project-schema';
import type { CreateProjectFormInput, CreateProjectOutcome, CreateProjectValues } from '../types';
import { PROJECTS_QUERY_KEY } from '@/lib/utils/projects-query-key';

export function useCreateProjectForm(
  onCreated?: (project: CreatedProject) => void,
  isNameFocusedOnOpen = false,
) {
  const { locale, messages } = useI18n();
  const router = useRouter();
  const queryClient = useQueryClient();
  const errorToast = useErrorToast();
  const redirectIfEnded = useSessionEndedRedirect();
  const { leave } = useLeaveGuard();
  const isLocked = useRef(false);
  const hasSucceeded = useRef(false);
  const isDiscarded = useRef(false);
  const mutation = useMutation({
    mutationFn: (values: CreateProjectValues) => postCreateProject(values, redirectIfEnded),
    onSettled: (outcome: CreateProjectOutcome | undefined) => {
      if (outcome?.kind === 'session_ended') return;
      return queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEY });
    },
  });
  const form = useForm<CreateProjectFormInput, unknown, CreateProjectValues>({
    resolver: zodResolver(createProjectSchema),
    defaultValues: { name: '', description: '' },
    reValidateMode: 'onSubmit',
  });
  const [nameValue, priorityValue, descriptionValue] = useWatch({
    control: form.control,
    name: ['name', 'priority', 'description'],
  });
  /** Raw values against the opening ones: an unchecked radio reads `null`, which RHF's `isDirty` counts as a change. */
  const hasChanges = Boolean(nameValue) || Boolean(priorityValue) || Boolean(descriptionValue);
  useUnsavedChangesGuard(hasChanges, () => {
    isDiscarded.current = true;
  });
  const { reset: resetForm } = form;
  const { reset: resetMutation } = mutation;
  const { errors } = form.formState;
  const length = descriptionLength(descriptionValue ?? '');

  /**
   * Activity keeps the page after the navigation to the new Project; once hidden after a create,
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

  useMountEffect(() => {
    if (isNameFocusedOnOpen) form.setFocus('name');
  });

  /** Editing a field removes its error; it is checked again on the next submit only (AC-2). */
  const register: UseFormRegister<CreateProjectFormInput> = (name, options) => {
    const field = form.register(name, options);
    return {
      ...field,
      onChange: (event) => {
        form.clearErrors(name);
        return field.onChange(event);
      },
    };
  };

  async function handleValid(values: CreateProjectValues) {
    const outcome = await mutation.mutateAsync(values);
    if (outcome.kind === 'created') {
      hasSucceeded.current = true;
      await leave();
      if (onCreated) onCreated(outcome.project);
      else router.replace(`/${locale}/projects/${outcome.project.id}`);
      return;
    }
    if (outcome.kind === 'session_ended') return;

    if (outcome.kind === 'field_errors') {
      CREATE_PROJECT_FIELDS.filter((field) => outcome.fieldErrors[field]).forEach(
        (field, index) => {
          form.setError(
            field,
            { type: 'server', message: outcome.fieldErrors[field]?.[0] },
            { shouldFocus: index === 0 },
          );
        },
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

  /** Cancel is exempt from the guard: it takes the sentinel off, then goes to the list. */
  async function handleCancel(event: { preventDefault(): void }) {
    event.preventDefault();
    await leave();
    router.push(`/${locale}/projects`);
  }

  const textOf = (error?: FieldError) =>
    error?.message ? errorText(messages, error.message) : undefined;

  return {
    register,
    fieldErrors: {
      name: textOf(errors.name),
      priority: textOf(errors.priority),
      description: textOf(errors.description),
    },
    descriptionLength: length,
    isDescriptionOverLimit: errors.description !== undefined && length > DESCRIPTION_MAX,
    isLoading: form.formState.isSubmitting || mutation.data?.kind === 'created',
    onSubmit,
    handleCancel,
  };
}
