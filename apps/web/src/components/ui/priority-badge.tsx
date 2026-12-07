import { cn } from '@/lib/utils/cn';
import { priorityBadgeClass } from '@/lib/utils/priority-badge-class';
import type { Priority } from '@/types/priority';

type PriorityBadgeProps = { priority: Priority };

export function PriorityBadge({ priority }: PriorityBadgeProps) {
  return <span className={cn('badge', priorityBadgeClass(priority))}>{priority}</span>;
}
