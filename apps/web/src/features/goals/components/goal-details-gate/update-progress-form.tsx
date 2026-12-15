'use client';

import { Info, RefreshCw, Target } from 'lucide-react';
import { Banner } from '@/components/ui/banner';
import { Button } from '@/components/ui/button';
import { DescriptionField } from '@/components/ui/description-field';
import { FormDialogContent } from '@/components/ui/form-dialog';
import { Input } from '@/components/ui/input';
import { ProgressBar } from '@/components/ui/progress-bar';
import { formatMessage, formatPercent, useI18n } from '@/features/i18n';
import { cn } from '@/lib/utils/cn';
import { NOTE_MAX } from '@/lib/utils/description-length';
import { handleFormEnterKeyDown } from '@/lib/utils/form-enter-keydown';
import { useId } from 'react';
import { useUpdateProgressForm } from '../../hooks/use-update-progress-form';
import type { UpdateProgressGoal } from '../../types';

/** The dialog content; mount it per opening, its state lives with it. */
export function UpdateProgressForm({ goal }: { goal: UpdateProgressGoal }) {
  const { locale, messages } = useI18n();
  const { updateProgress, progressDialog: text } = messages.goals.details;
  const {
    opening,
    current,
    isStale,
    isLocked,
    isReloading,
    isUnchanged,
    latestProgress,
    reloaded,
    handleReload,
    reloadRef,
    closeRef,
    sliderRef,
    register,
    sliderValue,
    handleSliderChange,
    handleDisabledMouseDown,
    noteLength,
    isNoteOverLimit,
    progressError,
    noteError,
    isSameValue,
    isBlocked,
    hasSaveFailed,
    isBusy,
    submitRef,
    onSubmit,
    handleCancel,
    handleDismiss,
  } = useUpdateProgressForm(goal);
  const goalLabelId = useId();
  const legendId = useId();
  const percentErrorId = useId();
  const hintId = useId();
  const percentOf = (value: number) => formatPercent(locale, value);

  return (
    <FormDialogContent
      title={updateProgress}
      closeLabel={text.close}
      isBusy={isBusy}
      onDismiss={handleDismiss}
      initialFocus="input[type=range]"
    >
      <form
        noValidate
        onSubmit={onSubmit}
        onKeyDown={handleFormEnterKeyDown}
        className="flex flex-col gap-5"
      >
        <div className="flex flex-col gap-2">
          <p id={goalLabelId} className="text-sm font-medium">
            {text.goal}
          </p>
          <div
            role="group"
            aria-labelledby={goalLabelId}
            className="readonly-field min-h-10 items-start"
          >
            <Target aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <div className="flex min-w-0 flex-col">
              <span className="wrap-anywhere">{opening.name}</span>
              <span className="text-xs text-muted-foreground wrap-anywhere">
                {opening.projectName}
              </span>
            </div>
          </div>
          <p className="inline-row text-sm text-muted-foreground">
            <span>
              {text.current}{' '}
              <span className={cn('numeric', isStale && 'line-through')}>
                {percentOf(current.progress)}
              </span>
            </span>
            {isStale ? <span className="badge badge-warning">{text.outdated}</span> : null}
          </p>
          {reloaded ? (
            <p role="status" className="sr-only">
              {formatMessage(text.reloaded, { percent: percentOf(reloaded.percent) })}
            </p>
          ) : null}
        </div>
        <fieldset disabled={isStale || isLocked} className="field-group">
          <legend id={legendId} className="field-group-legend">
            {text.newProgress}
            <span aria-hidden="true" className="text-primary">
              {' *'}
            </span>
          </legend>
          <div
            className="relative in-disabled:cursor-not-allowed"
            onMouseDown={handleDisabledMouseDown}
          >
            <div className="pointer-events-none absolute inset-x-0 top-2 in-disabled:opacity-60">
              <ProgressBar value={sliderValue} className="block max-w-none" />
            </div>
            <input
              ref={sliderRef}
              type="range"
              min={0}
              max={100}
              step={1}
              value={sliderValue}
              onChange={handleSliderChange}
              aria-labelledby={legendId}
              className="range-slider relative block w-full"
            />
          </div>
          <div
            aria-hidden="true"
            className="numeric flex justify-between text-xs text-muted-foreground"
          >
            <span>{formatPercent(locale, 0)}</span>
            <span>{formatPercent(locale, 100)}</span>
          </div>
          <div
            className={cn('relative flex items-center gap-2', !progressError && 'pb-12 sm:pb-7')}
          >
            <div
              className="w-full min-w-0 xs:max-w-28 in-disabled:cursor-not-allowed"
              onMouseDown={handleDisabledMouseDown}
            >
              <Input
                {...register('progress')}
                inputMode="numeric"
                autoComplete="off"
                aria-label={text.percentLabel}
                aria-invalid={progressError ? 'true' : undefined}
                aria-describedby={progressError ? percentErrorId : isSameValue ? hintId : undefined}
                className="numeric disabled:pointer-events-none"
              />
            </div>
            <span aria-hidden="true" className="text-sm text-muted-foreground">
              %
            </span>
            {isSameValue && !isStale && !isLocked ? (
              <p id={hintId} className="hint-line absolute inset-x-0 bottom-0">
                <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                <span>{text.sameValue}</span>
              </p>
            ) : null}
          </div>
          {progressError ? (
            <p id={percentErrorId} className="text-sm text-destructive">
              {progressError}
            </p>
          ) : null}
        </fieldset>
        <DescriptionField
          label={text.note}
          placeholder={text.notePlaceholder}
          registration={register('note')}
          error={noteError}
          max={NOTE_MAX}
          length={noteLength}
          isOverLimit={isNoteOverLimit}
          readOnly={isLocked}
        />
        {isLocked ? (
          <Banner tone="warning" title={text.locked.title} description={text.locked.text} />
        ) : isStale ? (
          <Banner
            tone="warning"
            title={text.stale.title}
            description={formatMessage(text.stale.text, { percent: percentOf(latestProgress) })}
            action={
              <Button
                ref={reloadRef}
                type="button"
                variant="outline"
                keepFocus
                isLoading={isReloading}
                onClick={handleReload}
                className="w-full xs:w-auto"
              >
                <RefreshCw aria-hidden="true" className="size-4" />
                {text.reload}
              </Button>
            }
          />
        ) : hasSaveFailed || isUnchanged ? (
          <Banner
            tone="destructive"
            title={hasSaveFailed ? text.saveFailed : messages.errors.unexpected}
          />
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
              {text.close}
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
                {text.cancel}
              </Button>
              <Button
                ref={submitRef}
                type="submit"
                isLoading={isBusy}
                disabled={isBlocked}
                aria-describedby={isSameValue ? hintId : undefined}
                keepFocus
              >
                {text.save}
              </Button>
            </>
          )}
        </div>
      </form>
    </FormDialogContent>
  );
}
