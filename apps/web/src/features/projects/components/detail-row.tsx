import type { ReactNode } from 'react';

export type DetailRowProps = { label: string; children: ReactNode };

export function DetailRow({ label, children }: DetailRowProps) {
  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:gap-6">
      <dt className="shrink-0 text-sm text-muted-foreground sm:w-32">{label}</dt>
      <dd className="min-w-0 text-sm">{children}</dd>
    </div>
  );
}
