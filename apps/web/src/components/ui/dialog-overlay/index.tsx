'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { useRereadHold } from '@/hooks/use-reread-hold';

/**
 * The dimmed backdrop behind every modal (`FormDialog`, `ConfirmDialog`, `UnsavedChangesDialog`,
 * `Sheet`). It is mounted only while one is open, so it holds the page re-read (D-05-19).
 */
export function DialogOverlay() {
  useRereadHold(true);
  return <Dialog.Overlay className="fixed inset-0 z-40 bg-foreground/40" />;
}
