import { useEffect } from 'react';

/** Runs `effect` once, after the first render; later renders never re-run it. */
export function useMountEffect(effect: () => void): void {
  // eslint-disable-next-line react-hooks/exhaustive-deps -- once on mount, by definition
  useEffect(effect, []);
}
