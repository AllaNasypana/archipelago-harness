'use client';

import { useId } from 'react';
import { Layers, Target } from 'lucide-react';
import { Controller } from 'react-hook-form';
import { Banner } from '@/components/ui/banner';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-picker';
import { DescriptionField } from '@/components/ui/description-field';
import { Field } from '@/components/ui/field';
import { FormDialogContent } from '@/components/ui/form-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { useI18n } from '@/features/i18n';
import { cn } from '@/lib/utils/cn';
import { NOTE_MAX } from '@/lib/utils/description-length';
import { handleFormEnterKeyDown } from '@/lib/utils/form-enter-keydown';
import type { ContributionFormState } from '../../types';
import { CrossWeekLine } from './cross-week-line';
import { DayTotalWarning } from './day-total-warning';

/** The dialog markup Add and Edit share; the state is the owner's, the words come in as props. */
export function ContributionFormView({
  state,
  title,
  submitLabel,
  goalHint,
  initialFocus,
}: {
  state: ContributionFormState;
  title: string;
  submitLabel: string;
  goalHint?: string;
  initialFocus?: string;
}) {
  const { messages } = useI18n();
  const { form: texts, edit } = messages.contributions;
  const {
    register,
    control,
    goals = [],
    goalId = '',
    projects,
    projectId = '',
    handleProjectChange,
    today,
    fixedGoal,
    fixedGoalRef,
    handleGoalChange,
    handleDateChange,
    fieldErrors,
    noteLength,
    isNoteOverLimit,
    dayTotalWarning,
    crossWeekLine,
    isStale = false,
    isLocked = false,
    lockReason = null,
    closeRef,
    hasSaveFailed,
    isBusy,
    submitRef,
    onSubmit,
    handleCancel,
    handleDismiss,
  } = state;
  const projectLabelId = useId();
  const goalLabelId = useId();
  const goalErrorId = useId();
  const goalHintId = useId();
  const durationTextId = useId();
  const hoursId = useId();
  const minutesId = useId();
  const durationInputs = [
    { id: hoursId, label: texts.hours, registration: register('hours') },
    { id: minutesId, label: texts.minutes, registration: register('minutes') },
  ];

  return (
    <FormDialogContent
      title={title}
      closeLabel={texts.close}
      isBusy={isBusy}
      onDismiss={handleDismiss}
      initialFocus={initialFocus}
    >
      <form
        noValidate
        onSubmit={onSubmit}
        onKeyDown={handleFormEnterKeyDown}
        className="flex flex-col gap-5"
      >
        {projects ? (
          <Field label={texts.project}>
            {(fieldControl) => (
              <Select
                {...fieldControl}
                placeholder={texts.projectPlaceholder}
                options={projects.map(({ id, name }) => ({ value: id, label: name }))}
                value={projectId}
                onValueChange={(value) => handleProjectChange?.(value)}
              />
            )}
          </Field>
        ) : null}
        {fixedGoal ? (
          <>
            <div className="flex flex-col gap-2">
              <p id={projectLabelId} className="text-sm font-medium">
                {texts.project}
              </p>
              <div
                role="group"
                aria-labelledby={projectLabelId}
                className="readonly-field min-h-10 items-start"
              >
                <Layers aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                <span className="wrap-anywhere">{fixedGoal.projectName}</span>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <p id={goalLabelId} className="text-sm font-medium">
                {texts.goal}
              </p>
              <div
                ref={fixedGoalRef}
                role="group"
                aria-labelledby={goalLabelId}
                aria-describedby={
                  fieldErrors.goalId ? goalErrorId : goalHint ? goalHintId : undefined
                }
                tabIndex={-1}
                className="focus-ring readonly-field min-h-10 items-start"
              >
                <Target aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                <span className="wrap-anywhere">{fixedGoal.name}</span>
              </div>
              {goalHint ? (
                <p id={goalHintId} className="text-xs text-muted-foreground">
                  {goalHint}
                </p>
              ) : null}
              {fieldErrors.goalId ? (
                <p id={goalErrorId} className="text-sm text-destructive">
                  {fieldErrors.goalId}
                </p>
              ) : null}
            </div>
          </>
        ) : (
          <Field required label={texts.goal} error={fieldErrors.goalId}>
            {(fieldControl) => (
              <Controller
                name="goalId"
                control={control}
                render={({ field }) => (
                  <Select
                    {...fieldControl}
                    ref={field.ref}
                    onBlur={field.onBlur}
                    placeholder={texts.goalPlaceholder}
                    options={goals.map(({ id, label }) => ({ value: id, label }))}
                    value={goalId}
                    onValueChange={(value) => handleGoalChange?.(value, field.onChange)}
                  />
                )}
              />
            )}
          </Field>
        )}
        <fieldset disabled={isLocked} className="contents">
          <Field required label={texts.date} error={fieldErrors.date}>
            {({ id, 'aria-invalid': invalid, 'aria-describedby': describedBy }) => (
              <Controller
                name="date"
                control={control}
                render={({ field }) => (
                  <DatePicker
                    id={id}
                    aria-invalid={invalid}
                    aria-describedby={describedBy}
                    ref={field.ref}
                    onBlur={field.onBlur}
                    className="xs:max-w-56"
                    today={today}
                    max={today}
                    value={field.value}
                    onValueChange={(value) => handleDateChange(value, field.onChange)}
                  />
                )}
              />
            )}
          </Field>
          <fieldset className="field-group">
            <legend className="field-group-legend">
              {texts.duration}
              <span aria-hidden="true" className="text-primary">
                {' *'}
              </span>
            </legend>
            <div className="grid grid-cols-2 gap-3 xs:max-w-56">
              {durationInputs.map(({ id, label, registration }) => (
                <div key={registration.name} className="flex flex-col gap-1">
                  <Label htmlFor={id} className="text-xs font-normal text-muted-foreground">
                    {label}
                  </Label>
                  <Input
                    id={id}
                    {...registration}
                    aria-describedby={durationTextId}
                    aria-invalid={fieldErrors.duration ? true : undefined}
                    inputMode="numeric"
                    maxLength={2}
                    autoComplete="off"
                    placeholder="0"
                    className="numeric"
                  />
                </div>
              ))}
            </div>
            <p
              id={durationTextId}
              className={cn(
                fieldErrors.duration ? 'text-sm text-destructive' : 'text-xs text-muted-foreground',
              )}
            >
              {fieldErrors.duration ?? texts.durationHint}
            </p>
          </fieldset>
          <DescriptionField
            label={texts.note}
            placeholder={texts.notePlaceholder}
            registration={register('note')}
            max={NOTE_MAX}
            error={fieldErrors.note}
            length={noteLength}
            isOverLimit={isNoteOverLimit}
          />
        </fieldset>
        {dayTotalWarning !== undefined ? <DayTotalWarning text={dayTotalWarning} /> : null}
        {crossWeekLine !== undefined ? <CrossWeekLine text={crossWeekLine} /> : null}
        {isLocked ? (
          <Banner
            tone="warning"
            title={edit.locked.title}
            description={
              lockReason === 'goal_completed' ? edit.locked.completedText : edit.locked.text
            }
          />
        ) : isStale ? (
          <Banner tone="warning" title={edit.stale.title} description={edit.stale.text} />
        ) : hasSaveFailed ? (
          <Banner tone="destructive" title={texts.saveFailed} />
        ) : null}
        <div className="form-actions">
          {isLocked ? (
            <Button
              ref={closeRef}
              type="button"
              variant="outline"
              keepFocus
              onClick={handleDismiss}
            >
              {texts.close}
            </Button>
          ) : (
            <>
              <Button
                type="button"
                variant="outline"
                keepFocus
                disabled={isBusy}
                onClick={() => void handleCancel()}
              >
                {texts.cancel}
              </Button>
              <Button ref={submitRef} type="submit" isLoading={isBusy} keepFocus>
                {submitLabel}
              </Button>
            </>
          )}
        </div>
      </form>
    </FormDialogContent>
  );
}
