import { useRef, useState, type KeyboardEvent } from 'react';
import { adjacentTabbable } from '@/lib/utils/adjacent-tabbable';

type CloseAction =
  { kind: 'choose'; run: () => void } | { kind: 'tab'; direction: 'next' | 'previous' };

const FIRST_ITEM = '[role="menuitem"], [role="menuitemradio"]';

/**
 * The menu's open state and the one decision about where the focus goes after it closes: a choice
 * focuses the button, then runs (so the leave guard records the button); Tab moves on from the
 * button; anything else lets Radix focus the button.
 */
export function useDropdownMenu() {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeAction = useRef<CloseAction | null>(null);

  function choose(run: () => void) {
    closeAction.current = { kind: 'choose', run };
  }

  function handleOpenAutoFocus(event: Event) {
    event.preventDefault();
    (event.currentTarget as HTMLElement).querySelector<HTMLElement>(FIRST_ITEM)?.focus();
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key !== 'Tab' || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    closeAction.current = { kind: 'tab', direction: event.shiftKey ? 'previous' : 'next' };
    setOpen(false);
  }

  function handleCloseAutoFocus(event: Event) {
    const action = closeAction.current;
    closeAction.current = null;
    const trigger = triggerRef.current;
    if (!action || !trigger) return;
    event.preventDefault();
    if (action.kind === 'choose') {
      trigger.focus();
      action.run();
    } else {
      (adjacentTabbable(trigger, action.direction) ?? trigger).focus();
    }
  }

  return {
    open,
    onOpenChange: setOpen,
    triggerRef,
    choose,
    handleOpenAutoFocus,
    handleKeyDown,
    handleCloseAutoFocus,
  };
}
