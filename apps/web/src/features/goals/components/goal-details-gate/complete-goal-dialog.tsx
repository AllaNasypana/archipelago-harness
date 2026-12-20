'use client';

import { CircleCheck } from 'lucide-react';
import { Banner } from '@/components/ui/banner';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useGoalImpact } from '../../hooks/use-goal-impact';
import { GoalImpactError } from './goal-impact-error';
import { GoalImpactLines } from './goal-impact-lines';
import { formatMessage, formatPercent, useI18n } from '@/features/i18n';

type CompleteGoalDialogProps = {
  goalId: string;
  name: string;
  progress: number;
  open: boolean;
  isBusy: boolean;
  hasError: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  onCloseFocus: (event: Event) => void;
};

export function CompleteGoalDialog({
  goalId,
  name,
  progress,
  open,
  isBusy,
  hasError,
  onOpenChange,
  onConfirm,
  onCloseFocus,
}: CompleteGoalDialogProps) {
  const { locale, messages } = useI18n();
  const text = messages.goals.details.completeDialog;
  const { state, lines, isRetrying, retry, retryRef, cancelRef } = useGoalImpact({
    goalId,
    kind: 'completion',
    isOpen: open,
  });
  const isReady = state === 'ready';

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      isBusy={isBusy}
      title={text.title}
      description={formatMessage(text.intro, { name })}
      onCloseAutoFocus={onCloseFocus}
      actions={
        <>
          <Button
            ref={cancelRef}
            type="button"
            variant="outline"
            keepFocus
            disabled={isBusy}
            onClick={() => !isBusy && onOpenChange(false)}
          >
            {text.cancel}
          </Button>
          <Button
            type="button"
            keepFocus
            disabled={!isReady}
            isLoading={isBusy}
            onClick={() => isReady && onConfirm()}
          >
            <CircleCheck aria-hidden="true" className="size-4" />
            {text.confirm}
          </Button>
        </>
      }
    >
      <ul className="consequence-list">
        <li>{formatMessage(text.progressLocked, { percent: formatPercent(locale, progress) })}</li>
        <li>{text.blocksWork}</li>
        <GoalImpactLines
          state={state}
          lines={lines}
          loadingText={messages.goals.details.impact.loading}
        />
        <li>{text.nothingDeleted}</li>
      </ul>
      {state === 'failed' ? (
        <GoalImpactError isRetrying={isRetrying} onRetry={retry} retryRef={retryRef} />
      ) : null}
      {hasError ? <Banner tone="destructive" title={text.error} /> : null}
    </ConfirmDialog>
  );
}
