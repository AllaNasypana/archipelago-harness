'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import type { ComponentProps } from 'react';
import { useI18n } from '@/features/i18n';
import { Button } from '@/components/ui/button';
import { DialogOverlay } from '@/components/ui/dialog-overlay';
import { cn } from '@/lib/utils/cn';
import { focusFirstControl } from '@/lib/utils/focus-first-control';

export const Sheet = Dialog.Root;
export const SheetTrigger = Dialog.Trigger;
export const SheetTitle = Dialog.Title;

/** Left-side modal panel. Radix provides the focus trap, Escape, outside click and focus return. */
export function SheetContent({
  className,
  children,
  ...props
}: ComponentProps<typeof Dialog.Content>) {
  const { messages } = useI18n();

  return (
    <Dialog.Portal>
      <DialogOverlay />
      <Dialog.Content
        aria-modal="true"
        aria-describedby={undefined}
        onOpenAutoFocus={focusFirstControl}
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-72 max-w-full flex-col gap-4 border-r bg-card p-4',
          className,
        )}
        {...props}
      >
        {children}
        <Dialog.Close asChild>
          <Button variant="ghost" size="icon" className="absolute right-3 top-3">
            <X aria-hidden="true" className="size-4" />
            <span className="sr-only">{messages.appShell.closeMenu}</span>
          </Button>
        </Dialog.Close>
      </Dialog.Content>
    </Dialog.Portal>
  );
}
