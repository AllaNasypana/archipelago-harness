'use client';

import { useId } from 'react';
import type { UseFormRegisterReturn } from 'react-hook-form';
import { useI18n } from '@/features/i18n';
import { PRIORITIES } from '../constants';

type PriorityFieldProps = {
  legend: string;
  error?: string;
  registration: UseFormRegisterReturn<'priority'>;
};

export function PriorityField({ legend, error, registration }: PriorityFieldProps) {
  const { messages } = useI18n();
  const id = useId();
  const errorId = `${id}-error`;
  const options = messages.projects.form.priorityOptions;

  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-sm font-medium">
        {legend}
        <span aria-hidden="true" className="text-primary">
          {' *'}
        </span>
      </legend>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {PRIORITIES.map((priority) => {
          const radioId = `${id}-${priority}`;
          return (
            <label
              key={priority}
              htmlFor={radioId}
              className="group flex cursor-pointer items-start gap-3 rounded-md border border-input bg-card p-3 transition-colors hover:not-has-checked:bg-muted has-checked:border-primary has-checked:bg-primary-soft has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-2 has-aria-invalid:border-destructive"
            >
              <input
                {...registration}
                id={radioId}
                type="radio"
                value={priority}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? errorId : undefined}
                className="mt-0.5 accent-primary outline-hidden"
              />
              <span className="flex flex-col">
                <span className="text-sm font-medium text-foreground">
                  {options[priority].label}
                </span>{' '}
                <span className="text-xs text-muted-foreground group-hover:text-foreground group-has-checked:text-foreground">
                  {options[priority].hint}
                </span>
              </span>
            </label>
          );
        })}
      </div>
      {error ? (
        <p id={errorId} className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
