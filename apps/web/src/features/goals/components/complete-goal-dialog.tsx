'use client';

import { CircleCheck } from 'lucide-react';
import { Banner } from '@/components/ui/banner';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { formatMessage, formatPercent, useI18n } from '@/features/i18n';

type CompleteGoalDialogProps = {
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
            type="button"
            variant="outline"
            keepFocus
            disabled={isBusy}
            onClick={() => !isBusy && onOpenChange(false)}
          >
            {text.cancel}
          </Button>
          <Button type="button" keepFocus isLoading={isBusy} onClick={onConfirm}>
            <CircleCheck aria-hidden="true" className="size-4" />
            {text.confirm}
          </Button>
        </>
      }
    >
      <ul className="consequence-list">
        <li>{formatMessage(text.progressLocked, { percent: formatPercent(locale, progress) })}</li>
        <li>{text.blocksWork}</li>
        <li>{text.weeklyFocus}</li>
        <li>{text.nothingDeleted}</li>
      </ul>
      {hasError ? <Banner tone="destructive" title={text.error} /> : null}
    </ConfirmDialog>
  );
}
