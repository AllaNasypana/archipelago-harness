import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { initialsOf } from '@/lib/utils/initials';

/** Disclosure state: focus stays on the button; Escape and a click outside close the panel. */
export function useProfileMenu(fullName: string | null, locale: string) {
  const [isOpen, setIsOpen] = useState(false);
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    function handlePointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false);
    }
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [isOpen]);

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setIsOpen(true);
    } else if (event.key === 'Escape' && isOpen) {
      setIsOpen(false);
      buttonRef.current?.focus();
    }
  }

  return {
    isOpen,
    toggle: () => setIsOpen((open) => !open),
    panelId,
    buttonRef,
    rootRef,
    handleKeyDown,
    initials: fullName ? initialsOf(fullName, locale) : '',
  };
}
