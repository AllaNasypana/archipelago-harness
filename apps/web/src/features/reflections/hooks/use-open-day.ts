'use client';

import { useState } from 'react';

/** The one day whose card is open. An open wins; a day's close counts only while it is the one. */
export function useOpenDay() {
  const [openDay, setOpenDay] = useState<number | null>(null);

  return {
    openDay,
    setDayOpen: (day: number, open: boolean) => {
      setOpenDay((current) => (open ? day : current === day ? null : current));
    },
  };
}
