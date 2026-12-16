import { Info } from 'lucide-react';
import type { ReactNode } from 'react';

type PlanFormHintProps = { children: ReactNode };

/** One hint line of the plan form, led by the Info icon. */
export function PlanFormHint({ children }: PlanFormHintProps) {
  return (
    <p className="hint-line">
      <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      {children}
    </p>
  );
}
