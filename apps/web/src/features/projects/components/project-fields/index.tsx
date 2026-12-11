'use client';

import type { UseFormRegister } from 'react-hook-form';
import { DescriptionField } from '@/components/ui/description-field';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { PriorityField } from '@/components/ui/priority-field';
import { useI18n } from '@/features/i18n';
import type { CreateProjectFormInput } from '../../types';

type ProjectFieldsProps = {
  register: UseFormRegister<CreateProjectFormInput>;
  fieldErrors: { name?: string; priority?: string; description?: string };
  descriptionLength: number;
  isDescriptionOverLimit: boolean;
};

export function ProjectFields({
  register,
  fieldErrors,
  descriptionLength,
  isDescriptionOverLimit,
}: ProjectFieldsProps) {
  const { messages } = useI18n();
  const { form: texts } = messages.projects;

  // Registered in tab order (name, priority, description): react-hook-form focuses the first
  // failing field in registration order.
  const fields = {
    name: register('name'),
    priority: register('priority'),
    description: register('description'),
  };

  return (
    <>
      <Field required label={texts.name} error={fieldErrors.name}>
        {(control) => (
          <Input
            {...control}
            {...fields.name}
            placeholder={texts.namePlaceholder}
            autoComplete="off"
          />
        )}
      </Field>
      <PriorityField
        legend={texts.priority}
        error={fieldErrors.priority}
        registration={fields.priority}
      />
      <DescriptionField
        label={texts.description}
        placeholder={texts.descriptionPlaceholder}
        registration={fields.description}
        error={fieldErrors.description}
        length={descriptionLength}
        isOverLimit={isDescriptionOverLimit}
      />
    </>
  );
}
