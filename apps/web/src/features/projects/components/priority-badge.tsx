import { cn } from '@/lib/utils/cn';
import type { Priority } from '../types';
import { priorityBadgeClass } from '../utils/priority-badge-class';

type PriorityBadgeProps = { priority: Priority };

export function PriorityBadge({ priority }: PriorityBadgeProps) {
  return <span className={cn('badge', priorityBadgeClass(priority))}>{priority}</span>;
}
