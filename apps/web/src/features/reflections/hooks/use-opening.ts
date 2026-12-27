'use client';

import { useLayoutEffect, useState } from 'react';

/** A number that rises each time the page is left, so that what it keys starts anew. */
export function useOpening(): number {
  const [opening, setOpening] = useState(0);
  // A layout cleanup runs when Activity hides the page.
  useLayoutEffect(() => () => setOpening((previous) => previous + 1), []);
  return opening;
}
