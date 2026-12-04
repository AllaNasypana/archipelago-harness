'use client';

import type { UseFormRegister } from 'react-hook-form';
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

type GoalFieldsProps = {
  register: UseFormRegister<GoalFormShape>;
  fieldErrors: Partial<Record<CreateGoalField, string>>;
  /** Create picks the Project and shows Progress; Edit shows the Project as text, no Progress. */
  project:
    | { kind: 'select'; projects: ProjectOption[]; initialId?: string; error?: string }
    | { kind: 'text'; name: string };
  descriptionLength: number;
  isDescriptionOverLimit: boolean;
};

export function GoalFields({
  register,
  fieldErrors,
  project,
  descriptionLength,
  isDescriptionOverLimit,
}: GoalFieldsProps) {
  const { locale, messages } = useI18n();
  const { form: texts } = messages.goals;
  const percent = formatPercent(locale, 0);

  // Registered in tab order: react-hook-form focuses the first failing field in registration order.
  const fields = {
    name: register('name'),
    projectId: project.kind === 'select' ? register('projectId') : undefined,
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
      {project.kind === 'select' && fields.projectId ? (
        <Field required label={texts.project} error={project.error}>
          {(control) => (
            // `defaultValue` puts the opening choice into the server HTML; react-hook-form owns it after hydration.
            <Select {...control} {...fields.projectId} defaultValue={project.initialId ?? ''}>
              <option value="" disabled hidden>
                {texts.projectPlaceholder}
              </option>
              {project.projects.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.name}
                </option>
              ))}
            </Select>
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
      {project.kind === 'select' ? (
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
