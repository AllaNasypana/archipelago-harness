'use client';

import type { ReactNode } from 'react';
import { useKeptContent } from '../../hooks/use-kept-content';

type KeptContentProps = {
  isFailed: boolean;
  /** The week that was read; only the body names it. */
  weekStart?: string;
  children: ReactNode;
};

/** Keeps what a gate showed over a failed background re-read. */
export function KeptContent({ isFailed, weekStart, children }: KeptContentProps): ReactNode {
  return useKeptContent(children, isFailed, weekStart);
}
