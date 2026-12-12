import { Lock } from 'lucide-react';
import type { ReactNode } from 'react';

type LockBadgeProps = { children: ReactNode };

/** The neutral badge of a locked state: a lock icon and its label, never wrapped. */
export function LockBadge({ children }: LockBadgeProps) {
  return (
    <span className="badge badge-neutral whitespace-nowrap">
      <Lock aria-hidden="true" className="size-3" />
      {children}
    </span>
  );
}
