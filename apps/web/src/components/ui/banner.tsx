import { CircleAlert, Info, TriangleAlert } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

type BannerProps = {
  title: string;
  description?: string;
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

export function Banner({ title, description, tone = 'info' }: BannerProps) {
  const { role, box, Icon, icon } = TONES[tone];

  return (
    <div role={role} className={cn('flex items-start gap-3 rounded-lg border p-4', box)}>
      <Icon aria-hidden="true" className={cn('size-5 shrink-0', icon)} />
      <div className="min-w-0 flex-1">
        <h2 className="section-title">{title}</h2>
        {description ? <p className="mt-1 text-sm text-foreground">{description}</p> : null}
      </div>
    </div>
  );
}
