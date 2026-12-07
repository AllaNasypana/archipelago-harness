'use client';

import {
  Controller,
  type Control,
  type FieldValues,
  type Path,
  type UseFormRegister,
} from 'react-hook-form';
import { DescriptionField } from '@/components/ui/description-field';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { PriorityField } from '@/components/ui/priority-field';
import { ProgressBar } from '@/components/ui/progress-bar';
import { Select } from '@/components/ui/select';
import { formatMessage, formatPercent, useI18n } from '@/features/i18n';
import type { CreateGoalField, CreateGoalFormInput, ProjectOption } from '../types';
import { GoalProjectText } from './goal-project-text';

/** The four fields Create and Edit share, plus the Project only Create registers. */
type GoalFormShape = Omit<CreateGoalFormInput, 'projectId'> & { projectId?: string };

const PROJECT_FIELD = 'projectId';

type GoalFieldsProps<TForm extends FieldValues> = {
  register: UseFormRegister<GoalFormShape>;
  fieldErrors: Partial<Record<CreateGoalField, string>>;
  /** Create picks the Project, or shows it as text while it is locked; Edit shows it as text. */
  project:
    | {
        kind: 'select';
        projects: ProjectOption[];
        error?: string;
        control: Control<TForm, unknown, FieldValues>;
        /** Clears the Project error, then hands the chosen id to the form (`fieldOnChange`). */
        onChange: (value: string, fieldOnChange: (value: string) => void) => void;
      }
    | { kind: 'text'; name: string };
  /** Create shows Progress 0%; Edit does not. */
  showProgress: boolean;
  descriptionLength: number;
  isDescriptionOverLimit: boolean;
};

/** `TForm` is the caller's form values: `Control` is invariant, and only `projectId` is read. */
export function GoalFields<TForm extends FieldValues>({
  register,
  fieldErrors,
  project,
  showProgress,
  descriptionLength,
  isDescriptionOverLimit,
}: GoalFieldsProps<TForm>) {
  const { locale, messages } = useI18n();
  const { form: texts } = messages.goals;
  const percent = formatPercent(locale, 0);

  // Registered in tab order: react-hook-form focuses the first failing field in registration order.
  // The Project's `Controller` registers later, so `register('projectId')` only reserves its slot
  // between Name and Priority (its props are not spread; the Controller's ref replaces it).
  const name = register('name');
  if (project.kind === 'select') register('projectId');
  const fields = {
    name,
    priority: register('priority'),
    description: register('description'),
    deadline: register('deadline'),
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
      {project.kind === 'select' ? (
        <Field required label={texts.project} error={project.error}>
          {(control) => (
            <Controller
              name={PROJECT_FIELD as Path<TForm>}
              control={project.control}
              render={({ field }) => (
                <Select
                  {...control}
                  ref={field.ref}
                  onBlur={field.onBlur}
                  placeholder={texts.projectPlaceholder}
                  searchPlaceholder={texts.projectSearch}
                  options={project.projects.map(({ id, name: label }) => ({ value: id, label }))}
                  value={String(field.value ?? '')}
                  onValueChange={(value) => project.onChange(value, field.onChange)}
                />
              )}
            />
          )}
        </Field>
      ) : null}
      {project.kind === 'text' ? <GoalProjectText name={project.name} /> : null}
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
      <Field label={texts.deadline} error={fieldErrors.deadline}>
        {(control) => (
          <Input {...control} {...fields.deadline} type="date" className="sm:max-w-56" />
        )}
      </Field>
      {showProgress ? (
        <div className="flex flex-col gap-1.5">
          <p className="text-sm font-medium">{texts.progress}</p>
          <div className="flex items-center gap-3">
            <span className="numeric text-sm font-medium">{percent}</span>
            <div className="w-32">
              <ProgressBar value={0} />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            {formatMessage(texts.progressHint, { percent })}
          </p>
        </div>
      ) : null}
    </>
  );
}
