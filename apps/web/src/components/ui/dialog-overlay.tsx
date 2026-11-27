'use client';

import * as Dialog from '@radix-ui/react-dialog';

/** The dimmed backdrop behind every modal (`Sheet`, `ConfirmDialog`). */
export function DialogOverlay() {
  return <Dialog.Overlay className="fixed inset-0 z-40 bg-foreground/40" />;
}
