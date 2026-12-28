'use client';

import { Lock } from 'lucide-react';
import type { ReactElement, RefObject } from 'react';
import { Banner } from '@/components/ui/banner';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { formatCalendarRange, formatMessage, useI18n } from '@/features/i18n';
import type { FinalizeDialogState } from '../../types';

type FinalizeDialogProps = {
  dialog: FinalizeDialogState | null;
  cancelRef: RefObject<HTMLButtonElement | null>;
  onCancel: () => void;
  onConfirm: () => void;
  onCloseFocus: (event: Event) => void;
};

/** The confirmation of Finalize Week; after a failure only Cancel is left. */
export function FinalizeDialog({
  dialog,
  cancelRef,
  onCancel,
  onConfirm,
  onCloseFocus,
}: FinalizeDialogProps): ReactElement {
  const { locale, messages } = useI18n();
  const finalize = messages.reflections.week.finalize;
  const text = finalize.dialog;
  const isBusy = dialog?.step === 'finalizing';
  const hasError = dialog?.step === 'error';
  const week = dialog ? formatCalendarRange(locale, dialog.weekStart, dialog.weekEnd) : '';

  return (
    <ConfirmDialog
      open={dialog !== null}
      onOpenChange={onCancel}
      isBusy={isBusy}
      title={text.title}
      description={formatMessage(text.description, { week })}
      onCloseAutoFocus={onCloseFocus}
      actions={
        <>
          <Button
            ref={cancelRef}
            type="button"
            variant="outline"
            keepFocus
            disabled={isBusy}
            onClick={() => !isBusy && onCancel()}
          >
            {text.cancel}
          </Button>
          {hasError ? null : (
            <Button type="button" keepFocus isLoading={isBusy} onClick={onConfirm}>
              <Lock aria-hidden="true" className="size-4" />
              {finalize.action}
            </Button>
          )}
        </>
      }
    >
      <div className="field-group">
        <p className="text-sm font-medium">{text.locked}</p>
        <ul className="consequence-list">
          <li>{text.contributions}</li>
          <li>{text.progress}</li>
          <li>{text.plan}</li>
          <li>{text.answers}</li>
        </ul>
      </div>
      <p role="status" className="sr-only">
        {isBusy ? text.finalizing : null}
      </p>
      {hasError ? (
        <Banner tone="destructive" title={text.errorTitle} description={text.errorText} />
      ) : null}
    </ConfirmDialog>
  );
}
