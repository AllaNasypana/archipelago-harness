import type { Priority } from '@/types/priority';

const BADGE_CLASS: Record<Priority, string> = {
  P1: 'badge-accent',
  P2: 'badge-warning',
  P3: 'badge-neutral',
};

export function priorityBadgeClass(priority: Priority): string {
  return BADGE_CLASS[priority];
}
