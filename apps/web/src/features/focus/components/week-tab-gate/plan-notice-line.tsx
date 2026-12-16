import {
  CircleAlert,
  CircleCheck,
  GripVertical,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

export type PlanNoticeLineProps = {
  tone: 'destructive' | 'warning' | 'success' | 'neutral';
  children: ReactNode;
};

const TONES: Record<PlanNoticeLineProps['tone'], { Icon: LucideIcon; line: string; icon: string }> =
  {
    destructive: {
      Icon: CircleAlert,
      line: 'border-destructive bg-card text-destructive',
      icon: '',
    },
    warning: { Icon: TriangleAlert, line: 'border-warning bg-warning-soft', icon: 'text-warning' },
    success: { Icon: CircleCheck, line: 'border-success bg-success-soft', icon: 'text-success' },
    neutral: { Icon: GripVertical, line: 'border-border bg-muted', icon: '' },
  };

/** A status-line `.notice-line` with the icon and colors of its tone (AC-2). */
export function PlanNoticeLine({ tone, children }: PlanNoticeLineProps) {
  const { Icon, line, icon } = TONES[tone];
  return (
    <p className={cn('notice-line', line)}>
      <Icon aria-hidden="true" className={cn('notice-line-icon', icon)} />
      {children}
    </p>
  );
}
