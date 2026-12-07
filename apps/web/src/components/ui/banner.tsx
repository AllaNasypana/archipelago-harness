import { CircleAlert, Info, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

type BannerProps = {
  id?: string;
  title: string;
  description?: string;
  /** Under the description, e.g. a link to the cause. */
  action?: ReactNode;
  tone?: 'info' | 'warning' | 'destructive';
};

const TONES = {
  info: { role: 'status', box: 'border-info bg-info-soft', Icon: Info, icon: 'text-info' },
  warning: {
    role: 'alert',
    box: 'border-warning bg-warning-soft',
    Icon: TriangleAlert,
    icon: 'text-warning',
  },
  destructive: {
    role: 'alert',
    box: 'border-destructive bg-card',
    Icon: CircleAlert,
    icon: 'text-destructive',
  },
} as const;

export function Banner({ id, title, description, action, tone = 'info' }: BannerProps) {
  const { role, box, Icon, icon } = TONES[tone];

  return (
    <div id={id} role={role} className={cn('flex items-start gap-3 rounded-lg border p-4', box)}>
      <Icon aria-hidden="true" className={cn('size-5 shrink-0', icon)} />
      <div className="min-w-0 flex-1">
        <h2 className="section-title wrap-anywhere">{title}</h2>
        {description ? (
          <p className="mt-1 text-sm text-foreground wrap-anywhere">{description}</p>
        ) : null}
        {action ? <div className="mt-2">{action}</div> : null}
      </div>
    </div>
  );
}
