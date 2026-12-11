import { useState } from 'react';

/** Open state only: the Radix Dialog handles Escape, the focus trap and focus return. */
export function useNavDrawer() {
  const [isOpen, setIsOpen] = useState(false);

  return { isOpen, setIsOpen, close: () => setIsOpen(false) };
}
