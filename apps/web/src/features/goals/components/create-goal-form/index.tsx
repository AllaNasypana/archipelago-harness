'use client';

import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { ButtonLink } from '@/components/ui/button-link';
import { useI18n } from '@/features/i18n';
import { handleFormEnterKeyDown } from '@/lib/utils/form-enter-keydown';
import { isModifiedClick } from '@/lib/utils/is-modified-click';
import type { CreatedGoal } from '@/types/goal';
import type { ProjectOption } from '@/types/project';
import { useCreateGoalForm } from '../../hooks/use-create-goal-form';
import { GoalFields } from '../goal-fields';

type CreateGoalFormProps = {
  projects: ProjectOption[];
  initialProjectId?: string;
  /** The api's today, for the Deadline calendar. */
  today: string;
  returnHref?: string;
  onCreated?: (goal: CreatedGoal) => void;
  /** Replaces Cancel. */
  backAction?: ReactNode;
  submitLabels?: { submit: string; submitting: string };
  isNameFocusedOnOpen?: boolean;
};

export function CreateGoalForm({
  projects,
  initialProjectId,
  today,
  returnHref,
  onCreated,
  backAction,
  submitLabels,
  isNameFocusedOnOpen,
}: CreateGoalFormProps) {
  const { messages } = useI18n();
  const { form: texts } = messages.goals;
  const {
    register,
    control,
    handleProjectChange,
    handleDeadlineChange,
    fieldErrors,
    descriptionLength,
    isDescriptionOverLimit,
    isLoading,
    onSubmit,
    handleCancel,
    lockedProject,
    offeredProjects,
    cancelHref,
  } = useCreateGoalForm({ projects, initialProjectId, returnHref, onCreated, isNameFocusedOnOpen });
  const { submit, submitting } = submitLabels ?? texts;

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      onKeyDown={handleFormEnterKeyDown}
      className="flex flex-col gap-6"
    >
      <GoalFields
        register={register}
        today={today}
        control={control}
        onDeadlineChange={handleDeadlineChange}
        fieldErrors={fieldErrors}
        project={
          lockedProject
            ? { kind: 'text', name: lockedProject.name }
            : {
                kind: 'select',
                projects: offeredProjects,
                error: fieldErrors.projectId,
                control,
                onChange: handleProjectChange,
              }
        }
        showProgress
        descriptionLength={descriptionLength}
        isDescriptionOverLimit={isDescriptionOverLimit}
      />
      <div className="form-actions">
        {backAction ?? (
          <ButtonLink
            href={cancelHref}
            variant="outline"
            onClick={(event) => !isModifiedClick(event) && handleCancel(event)}
          >
            {texts.cancel}
          </ButtonLink>
        )}
        <Button type="submit" isLoading={isLoading}>
          {isLoading ? submitting : submit}
          <ArrowRight aria-hidden="true" className="size-4" />
        </Button>
      </div>
    </form>
  );
}
