'use client';

import { useId } from 'react';
import type { UseFormRegister } from 'react-hook-form';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { formatMessage, useI18n } from '@/features/i18n';
import { cn } from '@/lib/utils/cn';
import { DESCRIPTION_MAX } from '../constants';
import type { CreateProjectFormInput } from '../types';
import { PriorityField } from './priority-field';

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
  const counterId = useId();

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
      <div className="flex flex-col gap-1.5">
        <Field label={texts.description} error={fieldErrors.description} describedBy={counterId}>
          {(control) => (
            <Textarea
              {...control}
              {...fields.description}
              placeholder={texts.descriptionPlaceholder}
            />
          )}
        </Field>
        <p
          id={counterId}
          className={cn(
            'numeric text-right text-xs text-muted-foreground',
            isDescriptionOverLimit && 'text-destructive',
          )}
        >
          {formatMessage(texts.descriptionCounter, {
            count: descriptionLength,
            max: DESCRIPTION_MAX,
          })}
        </p>
      </div>
    </>
  );
}
