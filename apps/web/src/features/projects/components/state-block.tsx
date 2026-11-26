import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

type StateBlockProps = {
  icon: LucideIcon;
  tone: string;
  title: string;
  text: string;
  action?: ReactNode;
  /** Inside another card: no surface of its own and no heading. */
  inline?: boolean;
};

export function StateBlock({ icon: Icon, tone, title, text, action, inline }: StateBlockProps) {
  return (
    <div
      className={cn('flex flex-col items-center px-6 text-center', inline ? 'py-8' : 'card py-12')}
    >
      <span className={cn('status-icon', tone)}>
        <Icon aria-hidden="true" className="size-7" />
      </span>
      {inline ? (
        <p className="text-sm font-medium">{title}</p>
      ) : (
        <h2 className="section-title">{title}</h2>
      )}
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{text}</p>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}
