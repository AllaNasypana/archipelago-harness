'use client';

import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ButtonLink } from '@/components/ui/button-link';
import { useI18n } from '@/features/i18n';
import type { CreatedProject } from '@/types/project';
import { useCreateProjectForm } from '../hooks/use-create-project-form';
import { ProjectFields } from './project-fields';

type CreateProjectFormProps = { onCreated?: (project: CreatedProject) => void };

export function CreateProjectForm({ onCreated }: CreateProjectFormProps) {
  const { locale, messages } = useI18n();
  const { form: texts } = messages.projects;
  const { register, fieldErrors, descriptionLength, isDescriptionOverLimit, isLoading, onSubmit } =
    useCreateProjectForm(onCreated);

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
      <ProjectFields
        register={register}
        fieldErrors={fieldErrors}
        descriptionLength={descriptionLength}
        isDescriptionOverLimit={isDescriptionOverLimit}
      />
      <div className="flex flex-col-reverse gap-3 border-t border-border pt-6 sm:flex-row sm:justify-end">
        <ButtonLink href={`/${locale}/projects`} variant="outline">
          {texts.cancel}
        </ButtonLink>
        <Button type="submit" isLoading={isLoading}>
          {isLoading ? texts.submitting : texts.submit}
          <ArrowRight aria-hidden="true" className="size-4" />
        </Button>
      </div>
    </form>
  );
}
