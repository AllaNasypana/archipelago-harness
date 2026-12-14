'use client';

import { Trash2 } from 'lucide-react';
import { Banner } from '@/components/ui/banner';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { formatMessage, useI18n } from '@/features/i18n';
import type { useDeleteContributionState } from '../../hooks/use-delete-contribution-state';
import { entryMessageValues } from '../../utils/entry-message-values';

export function DeleteContributionDialog({
  state,
}: {
  state: ReturnType<typeof useDeleteContributionState>;
}) {
  const { locale, messages } = useI18n();
  const {
    row,
    isOpen,
    notice,
    lockReason,
    isBusy,
    cancelRef,
    onOpenChange,
    confirm,
    onCloseFocus,
  } = state;
  const text = messages.contributions.delete;
  if (!row) return null;

  return (
    <ConfirmDialog
      open={isOpen}
      onOpenChange={onOpenChange}
      isBusy={isBusy}
      title={text.title}
      description={formatMessage(text.entry, entryMessageValues(locale, row))}
      onCloseAutoFocus={onCloseFocus}
      actions={
        <>
          <Button
            ref={cancelRef}
            type="button"
            variant="outline"
            keepFocus
            disabled={isBusy}
            onClick={() => onOpenChange(false)}
          >
            {text.cancel}
          </Button>
          {notice === 'locked' ? null : (
            <Button
              type="button"
              variant="destructive"
              keepFocus
              isLoading={isBusy}
              onClick={confirm}
            >
              <Trash2 aria-hidden="true" className="size-4" />
              {text.confirm}
            </Button>
          )}
        </>
      }
    >
      <ul className="consequence-list">
        <li>{text.totals}</li>
        <li>{text.progress}</li>
        <li>{text.undo}</li>
      </ul>
      {notice === 'failed' ? <Banner tone="destructive" title={text.failed} /> : null}
      {notice === 'locked' ? (
        <Banner
          tone="warning"
          title={text.locked.title}
          description={
            lockReason === 'goal_completed' ? text.locked.completedText : text.locked.text
          }
        />
      ) : null}
      {notice === 'stale' ? (
        <Banner tone="warning" title={text.stale.title} description={text.stale.text} />
      ) : null}
    </ConfirmDialog>
  );
}
