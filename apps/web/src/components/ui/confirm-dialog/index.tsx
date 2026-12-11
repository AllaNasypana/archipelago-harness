'use client';

import * as Dialog from '@radix-ui/react-dialog';
import type { ReactNode } from 'react';
import { focusFirstControl } from '@/lib/utils/focus-first-control';
import { DialogOverlay } from '@/components/ui/dialog-overlay';

type ConfirmDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** While busy, Escape and an outside click do not close the dialog. */
  isBusy: boolean;
  title: string;
  description: string;
  actions: ReactNode;
  onCloseAutoFocus: (event: Event) => void;
  children?: ReactNode;
};

/** Centered modal. Radix provides the focus trap, Escape, outside click and focus return. */
export function ConfirmDialog({
  open,
  onOpenChange,
  isBusy,
  title,
  description,
  actions,
  onCloseAutoFocus,
  children,
}: ConfirmDialogProps) {
  const keepOpenWhileBusy = (event: Event) => {
    if (isBusy) event.preventDefault();
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <DialogOverlay />
        <Dialog.Content
          aria-modal="true"
          onOpenAutoFocus={focusFirstControl}
          onCloseAutoFocus={onCloseAutoFocus}
          onEscapeKeyDown={keepOpenWhileBusy}
          onInteractOutside={keepOpenWhileBusy}
          className="fixed left-1/2 top-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 flex-col gap-4 overflow-y-auto rounded-lg border bg-card p-6"
        >
          <Dialog.Title className="section-title wrap-anywhere">{title}</Dialog.Title>
          <Dialog.Description className="text-sm text-foreground wrap-anywhere">
            {description}
          </Dialog.Description>
          {children}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">{actions}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
