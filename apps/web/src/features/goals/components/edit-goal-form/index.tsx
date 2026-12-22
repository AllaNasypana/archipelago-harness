'use client';

import { ArrowRight, Check } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { ButtonLink } from '@/components/ui/button-link';
import { useI18n } from '@/features/i18n';
import type { Goal } from '@/lib/api/get-goal';
import { handleFormEnterKeyDown } from '@/lib/utils/form-enter-keydown';
import { isModifiedClick } from '@/lib/utils/is-modified-click';
import { useEditGoalForm } from '../../hooks/use-edit-goal-form';
import { GoalFields } from '../goal-fields';

type EditGoalFormProps = {
  goal: Goal;
  /** The api's today, for the Deadline calendar. */
  today: string;
  returnHref: string;
  isStale: boolean;
  onStale: () => void;
  onSubmitStart: () => void;
  /** Replaces Cancel. */
  backAction?: ReactNode;
  /** Labels the submit button; with them it carries the forward arrow, not the check. */
  submitLabels?: { submit: string; submitting: string };
  onSaved?: () => void;
  archivedHref?: string;
};

export function EditGoalForm({
  goal,
  today,
  returnHref,
  isStale,
  onStale,
  onSubmitStart,
  backAction,
  submitLabels,
  onSaved,
  archivedHref,
}: EditGoalFormProps) {
  const { messages } = useI18n();
  const { form: texts, edit: editTexts } = messages.goals;
  const {
    register,
    control,
    handleDeadlineChange,
    fieldErrors,
    descriptionLength,
    isDescriptionOverLimit,
    isLoading,
    onSubmit,
    handleCancel,
  } = useEditGoalForm({
    goal,
    returnHref,
    isStale,
    onStale,
    onSubmitStart,
    onSaved,
    archivedHref,
  });
  const { submit, submitting } = submitLabels ?? editTexts;
  const SubmitIcon = submitLabels ? ArrowRight : Check;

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
        project={{ kind: 'text', name: goal.project.name }}
        showProgress={false}
        descriptionLength={descriptionLength}
        isDescriptionOverLimit={isDescriptionOverLimit}
      />
      <div className="form-actions">
        {backAction ?? (
          <ButtonLink
            href={returnHref}
            variant="outline"
            onClick={(event) => !isModifiedClick(event) && handleCancel(event)}
          >
            {texts.cancel}
          </ButtonLink>
        )}
        <Button type="submit" isLoading={isLoading}>
          {isLoading ? submitting : submit}
          <SubmitIcon aria-hidden="true" className="size-4" />
        </Button>
      </div>
    </form>
  );
}
