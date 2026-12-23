import type { LucideIcon } from 'lucide-react';
import type { ReactElement } from 'react';
import { cn } from '@/lib/utils/cn';

type SummaryCardProps = {
  icon: LucideIcon;
  tone: string;
  label: string;
  /** `null` draws a dash; `line` then says why, also to assistive technology. */
  value: string | null;
  line: string;
};

export function SummaryCard({
  icon: Icon,
  tone,
  label,
  value,
  line,
}: SummaryCardProps): ReactElement {
  return (
    <div className="card relative flex flex-col gap-1">
      <dt className="pr-12 text-sm text-muted-foreground">
        {label}
        <span
          aria-hidden="true"
          className={cn(
            'absolute top-5 right-5 flex size-10 items-center justify-center rounded-full',
            tone,
          )}
        >
          <Icon className="size-5" />
        </span>
      </dt>
      <dd className="numeric pr-12 text-2xl font-semibold">
        {value ?? (
          <>
            <span aria-hidden="true">—</span>
            <span className="sr-only">{line}</span>
          </>
        )}
      </dd>
      <dd className="text-xs text-muted-foreground">{line}</dd>
    </div>
  );
}
