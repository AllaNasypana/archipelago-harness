'use client';

import { Check } from 'lucide-react';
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
};

export function EditGoalForm({
  goal,
  today,
  returnHref,
  isStale,
  onStale,
  onSubmitStart,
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
  } = useEditGoalForm({ goal, returnHref, isStale, onStale, onSubmitStart });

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
        <ButtonLink
          href={returnHref}
          variant="outline"
          onClick={(event) => !isModifiedClick(event) && handleCancel(event)}
        >
          {texts.cancel}
        </ButtonLink>
        <Button type="submit" isLoading={isLoading}>
          {isLoading ? editTexts.submitting : editTexts.submit}
          <Check aria-hidden="true" className="size-4" />
        </Button>
      </div>
    </form>
  );
}
