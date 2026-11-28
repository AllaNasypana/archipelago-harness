'use client';

import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useI18n } from '@/features/i18n';

type UnsavedChangesDialogProps = {
  open: boolean;
  onStay: () => void;
  onDiscard: () => void;
  onCloseAutoFocus: (event: Event) => void;
};

export function UnsavedChangesDialog({
  open,
  onStay,
  onDiscard,
  onCloseAutoFocus,
}: UnsavedChangesDialogProps) {
  const { messages } = useI18n();
  const text = messages.unsavedChanges;

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(isOpen) => !isOpen && onStay()}
      isBusy={false}
      title={text.title}
      description={text.description}
      onCloseAutoFocus={onCloseAutoFocus}
      actions={
        <>
          <Button type="button" variant="outline" onClick={onStay}>
            {text.stay}
          </Button>
          <Button type="button" onClick={onDiscard}>
            {text.discard}
          </Button>
        </>
      }
    />
  );
}
