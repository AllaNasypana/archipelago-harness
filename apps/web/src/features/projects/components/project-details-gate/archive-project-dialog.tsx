'use client';

import { Banner } from '@/components/ui/banner';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { ImpactError } from '@/components/ui/impact-error';
import { ImpactLoadingLine } from '@/components/ui/impact-loading-line';
import { formatMessage, useI18n } from '@/features/i18n';
import { useProjectArchiveImpact } from '../../hooks/use-project-archive-impact';

type ArchiveProjectDialogProps = {
  projectId: string;
  name: string;
  open: boolean;
  isBusy: boolean;
  hasError: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  onCloseFocus: (event: Event) => void;
};

export function ArchiveProjectDialog({
  projectId,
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
  const { state, goalsLine, weeksLine, isRetrying, retry, retryRef, cancelRef } =
    useProjectArchiveImpact({ projectId, isOpen: open });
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
            {text.confirm}
          </Button>
        </>
      }
    >
      <ul className="consequence-list">
        {state === 'loading' ? <ImpactLoadingLine /> : null}
        {goalsLine ? <li>{goalsLine}</li> : null}
        <li>{text.blocksWork}</li>
        {weeksLine ? <li>{weeksLine}</li> : null}
        <li>{text.nothingDeleted}</li>
      </ul>
      {state === 'failed' ? (
        <ImpactError isRetrying={isRetrying} onRetry={retry} retryRef={retryRef} />
      ) : null}
      {hasError ? <Banner tone="destructive" title={text.error} /> : null}
    </ConfirmDialog>
  );
}
