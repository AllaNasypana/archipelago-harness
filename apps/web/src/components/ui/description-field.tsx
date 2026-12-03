'use client';

import { useId } from 'react';
import type { UseFormRegisterReturn } from 'react-hook-form';
import { formatMessage, useI18n } from '@/features/i18n';
import { DESCRIPTION_MAX } from '@/lib/utils/description-length';
import { cn } from '@/lib/utils/cn';
import { Field } from './field';
import { Textarea } from './textarea';

type DescriptionFieldProps = {
  label: string;
  placeholder: string;
  registration: UseFormRegisterReturn<'description'>;
  error?: string;
  length: number;
  isOverLimit: boolean;
};

export function DescriptionField({
  label,
  placeholder,
  registration,
  error,
  length,
  isOverLimit,
}: DescriptionFieldProps) {
  const { messages } = useI18n();
  const counterId = useId();

  return (
    <div className="flex flex-col gap-1.5">
      <Field label={label} error={error} describedBy={counterId}>
        {(control) => <Textarea {...control} {...registration} placeholder={placeholder} />}
      </Field>
      <p
        id={counterId}
        className={cn(
          'numeric text-right text-xs text-muted-foreground',
          isOverLimit && 'text-destructive',
        )}
      >
        {formatMessage(messages.fields.descriptionCounter, { count: length, max: DESCRIPTION_MAX })}
      </p>
    </div>
  );
}
