import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

export type PageStateBlockProps = {
  icon: LucideIcon;
  tone: string;
  code?: string;
  title: string;
  text: string;
  actions?: ReactNode;
  /** Inside another card: no surface of its own. */
  bare?: boolean;
};

export function PageStateBlock({
  icon: Icon,
  tone,
  code,
  title,
  text,
  actions,
  bare,
}: PageStateBlockProps) {
  return (
    <div className={cn('state-block px-6', bare ? 'py-2' : 'card py-12')}>
      <span className={cn('status-icon', tone)}>
        <Icon aria-hidden="true" />
      </span>
      {code ? <p className="numeric text-sm font-medium text-muted-foreground">{code}</p> : null}
      <h1 className="page-title mt-1" tabIndex={-1}>
        {title}
      </h1>
      <p className="page-subtitle mt-2 max-w-sm">{text}</p>
      {actions ? (
        <div className="mt-6 flex w-full flex-col gap-3 *:w-full sm:w-auto sm:flex-row sm:justify-center sm:*:w-auto">
          {actions}
        </div>
      ) : null}
    </div>
  );
}
