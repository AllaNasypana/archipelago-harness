'use client';

import { Banner } from '@/components/ui/banner';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { formatMessage, useI18n } from '@/features/i18n';

type ArchiveProjectDialogProps = {
  name: string;
  open: boolean;
  isBusy: boolean;
  hasError: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  onCloseFocus: (event: Event) => void;
};

export function ArchiveProjectDialog({
  name,
  open,
  isBusy,
  hasError,
  onOpenChange,
  onConfirm,
  onCloseFocus,
}: ArchiveProjectDialogProps) {
  const { messages } = useI18n();
  const text = messages.projects.details.archiveDialog;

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
            {text.confirm}
          </Button>
        </>
      }
    >
      <ul className="list-disc space-y-1 pl-5 text-sm text-foreground">
        <li>{text.keepsStatuses}</li>
        <li>{text.blocksWork}</li>
        <li>{text.weeklyFocus}</li>
        <li>{text.nothingDeleted}</li>
      </ul>
      {hasError ? <Banner tone="destructive" title={text.error} /> : null}
    </ConfirmDialog>
  );
}
