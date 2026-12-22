import type { WeekBadgeKind, WeekView } from '../types';

export function weekBadgeKind({ kind, finalized, plannable }: WeekView): WeekBadgeKind {
  if (kind === 'current') return 'current';
  if (kind === 'future') return plannable ? 'future' : 'beyond';
  return finalized ? 'finalized' : 'past';
}
