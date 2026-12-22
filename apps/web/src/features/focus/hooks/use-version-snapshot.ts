'use client';

import { useEffect, useRef, useState } from 'react';
import type { UseVersionSnapshot } from '../types';

/** Which version's snapshot is open, and the focus on its heading once it renders (AC-2, AC-3). */
export function useVersionSnapshot(): UseVersionSnapshot {
  const [openNumber, setOpenNumber] = useState<number | null>(null);
  const headingRef = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    if (openNumber !== null) headingRef.current?.focus();
  }, [openNumber]);

  return {
    openNumber,
    headingRef,
    toggle: (number) => setOpenNumber((open) => (open === number ? null : number)),
  };
}
