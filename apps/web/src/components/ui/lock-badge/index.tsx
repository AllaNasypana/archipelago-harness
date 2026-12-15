import { Lock } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

type LockBadgeProps = { children: ReactNode; canWrap?: boolean };

/** The neutral badge of a locked state: a lock icon and its label, unwrapped unless `canWrap`. */
export function LockBadge({ children, canWrap = false }: LockBadgeProps) {
  return (
    <span className={cn('badge badge-neutral', !canWrap && 'whitespace-nowrap')}>
      <Lock aria-hidden="true" className={cn('size-3', canWrap && 'shrink-0')} />
      {children}
    </span>
  );
}
