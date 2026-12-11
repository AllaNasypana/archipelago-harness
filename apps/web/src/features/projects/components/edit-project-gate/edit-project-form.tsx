'use client';

import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ButtonLink } from '@/components/ui/button-link';
import { useI18n } from '@/features/i18n';
import type { Project } from '@/lib/api/get-project';
import { handleFormEnterKeyDown } from '@/lib/utils/form-enter-keydown';
import { isModifiedClick } from '@/lib/utils/is-modified-click';
import { useEditProjectForm } from '../../hooks/use-edit-project-form';
import { ProjectFields } from '../project-fields';

type EditProjectFormProps = {
  project: Project;
  returnHref: string;
  isStale: boolean;
  onStale: () => void;
  onSubmitStart: () => void;
};

export function EditProjectForm({
  project,
  returnHref,
  isStale,
  onStale,
  onSubmitStart,
}: EditProjectFormProps) {
  const { messages } = useI18n();
  const { form: texts, edit: editTexts } = messages.projects;
  const {
    register,
    fieldErrors,
    descriptionLength,
    isDescriptionOverLimit,
    isLoading,
    onSubmit,
    handleCancel,
  } = useEditProjectForm({ project, returnHref, isStale, onStale, onSubmitStart });

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      onKeyDown={handleFormEnterKeyDown}
      className="flex flex-col gap-6"
    >
      <ProjectFields
        register={register}
        fieldErrors={fieldErrors}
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
