'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { DialogOverlay } from '@/components/ui/dialog-overlay';
import { useFormDialogValue } from '@/hooks/use-form-dialog-value';
import { useFormDialogContent } from '@/hooks/use-form-dialog-content';
import { useFormDialogState } from '@/hooks/use-form-dialog-state';
import { FormDialogContext, type FormDialogValue } from '@/providers/form-dialog-context';

/**
 * One modal form dialog with any number of triggers; the state is local, no route (pattern 03).
 * An owner that needs to open it with data passes the `state` it made with `useFormDialogState`.
 */
export function FormDialog({ children, state }: { children: ReactNode; state?: FormDialogValue }) {
  return state ? (
    <FormDialogRoot dialog={state}>{children}</FormDialogRoot>
  ) : (
    <OwnFormDialog>{children}</OwnFormDialog>
  );
}

function OwnFormDialog({ children }: { children: ReactNode }) {
  const dialog = useFormDialogState();
  return <FormDialogRoot dialog={dialog}>{children}</FormDialogRoot>;
}

function FormDialogRoot({ dialog, children }: { dialog: FormDialogValue; children: ReactNode }) {
  return (
    <FormDialogContext value={dialog}>
      <Dialog.Root open={dialog.isOpen} onOpenChange={dialog.handleOpenChange}>
        {children}
      </Dialog.Root>
    </FormDialogContext>
  );
}

/** Opens the dialog and remembers the control. */
export function FormDialogTrigger({
  asChild,
  children,
}: {
  asChild?: boolean;
  children: ReactNode;
}) {
  const { rememberOpener } = useFormDialogValue();

  return (
    <Dialog.Trigger asChild={asChild} onClick={rememberOpener}>
      {children}
    </Dialog.Trigger>
  );
}

type FormDialogContentProps = {
  title: string;
  closeLabel: string;
  /** While busy, the close control, Escape and an outside click do nothing. */
  isBusy?: boolean;
  /** Takes over the close control, Escape and an outside click; the owner then calls `close()`. */
  onDismiss?: () => void;
  /** A selector for the element that takes the focus on open; the first field when absent. */
  initialFocus?: string;
  children: ReactNode;
};

/** The modal panel: full width minus 16 px at 320 px, scrolls inside, focus starts on the first field. */
export function FormDialogContent({
  title,
  closeLabel,
  isBusy = false,
  onDismiss,
  initialFocus,
  children,
}: FormDialogContentProps) {
  const {
    dismiss,
    handleEscapeKeyDown,
    handlePointerDownOutside,
    handleOpenAutoFocus,
    handleCloseAutoFocus,
  } = useFormDialogContent({ isBusy, onDismiss, initialFocus });

  return (
    <Dialog.Portal>
      <DialogOverlay />
      <Dialog.Content
        aria-modal="true"
        aria-describedby={undefined}
        onOpenAutoFocus={handleOpenAutoFocus}
        onCloseAutoFocus={handleCloseAutoFocus}
        onEscapeKeyDown={handleEscapeKeyDown}
        onPointerDownOutside={handlePointerDownOutside}
        className="fixed left-1/2 top-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col gap-4 overflow-y-auto rounded-lg border bg-card p-4 xs:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <Dialog.Title className="section-title wrap-anywhere">{title}</Dialog.Title>
          <Button
            type="button"
            variant="ghost"
            size="iconSm"
            keepFocus
            disabled={isBusy}
            onClick={dismiss}
          >
            <X aria-hidden="true" className="size-4" />
            <span className="sr-only">{closeLabel}</span>
          </Button>
        </div>
        {children}
      </Dialog.Content>
    </Dialog.Portal>
  );
}
