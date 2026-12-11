import { useRef, useState, type MouseEvent } from 'react';
import type { FormDialogValue } from '@/providers/form-dialog-context';

/** Radix only opens the dialog; every close goes through `close()` or the content's own dismissal. */
export function useFormDialogState(): FormDialogValue {
  const [isOpen, setIsOpen] = useState(false);
  const openerRef = useRef<HTMLElement | null>(null);

  function close() {
    setIsOpen(false);
  }

  function handleOpenChange(next: boolean) {
    if (next) setIsOpen(true);
  }

  /** Safari does not focus a clicked button, so the opener is remembered here. */
  function rememberOpener(event: MouseEvent<HTMLElement>) {
    openerRef.current = event.currentTarget;
  }

  function forgetOpener() {
    openerRef.current = null;
  }

  return { isOpen, close, openerRef, handleOpenChange, rememberOpener, forgetOpener };
}
