'use client';

import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { ButtonLink } from '@/components/ui/button-link';
import { useI18n } from '@/features/i18n';
import { handleFormEnterKeyDown } from '@/lib/utils/form-enter-keydown';
import { isModifiedClick } from '@/lib/utils/is-modified-click';
import type { CreatedProject } from '@/types/project';
import { useCreateProjectForm } from '../../hooks/use-create-project-form';
import { ProjectFields } from '../project-fields';

type CreateProjectFormProps = {
  onCreated?: (project: CreatedProject) => void;
  /** Replaces Cancel. */
  backAction?: ReactNode;
  submitLabels?: { submit: string; submitting: string };
  isNameFocusedOnOpen?: boolean;
};

export function CreateProjectForm({
  onCreated,
  backAction,
  submitLabels,
  isNameFocusedOnOpen,
}: CreateProjectFormProps) {
  const { locale, messages } = useI18n();
  const { form: texts } = messages.projects;
  const {
    register,
    fieldErrors,
    descriptionLength,
    isDescriptionOverLimit,
    isLoading,
    onSubmit,
    handleCancel,
  } = useCreateProjectForm(onCreated, isNameFocusedOnOpen);
  const { submit, submitting } = submitLabels ?? texts;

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
        {backAction ?? (
          <ButtonLink
            href={`/${locale}/projects`}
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
