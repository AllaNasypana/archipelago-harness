import { Info, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

type PlanFormHintProps = { children: ReactNode; icon?: LucideIcon };

/** One hint line of the plan form, led by an icon (Info by default). */
export function PlanFormHint({ children, icon: Icon = Info }: PlanFormHintProps) {
  return (
    <p className="hint-line">
      <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      {children}
    </p>
  );
}
