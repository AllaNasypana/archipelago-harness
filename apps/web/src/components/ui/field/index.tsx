'use client';

import { useId, type ReactNode } from 'react';
import { fieldLabelId } from '@/components/ui/field-label-id';
import { Label } from '@/components/ui/label';

export type FieldControlProps = {
  id: string;
  required?: true;
  'aria-invalid'?: true;
  'aria-describedby'?: string;
};

type FieldProps = {
  label: string;
  hint?: string;
  error?: ReactNode;
  /** Another element's id the control also points to, after the hint and error (e.g. a checklist). */
  describedBy?: string;
  required?: boolean;
  children: (control: FieldControlProps) => ReactNode;
};

export function Field({ label, hint, error, describedBy, required, children }: FieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedByIds = [hint ? hintId : null, error ? errorId : null, describedBy]
    .filter(Boolean)
    .join(' ');

  const control: FieldControlProps = { id };
  if (required) control.required = true;
  if (error) control['aria-invalid'] = true;
  if (describedByIds) control['aria-describedby'] = describedByIds;

  return (
    <div className="flex flex-col gap-1.5">
      <Label id={fieldLabelId(id)} htmlFor={id}>
        {label}
        {required ? (
          <span aria-hidden="true" className="text-primary">
            {' *'}
          </span>
        ) : null}
      </Label>
      {children(control)}
      {hint ? (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
