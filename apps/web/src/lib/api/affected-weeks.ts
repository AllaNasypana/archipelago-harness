import 'server-only';
import { isDateShape } from '@/lib/utils/is-date-shape';

/** One Week whose plan will need a review, as the api answers it. */
export type AffectedWeek = { weekStart: string; weekEnd: string };

/** The `weeks` array of an impact answer, or `null` when its shape is not the contract's. */
export function parseAffectedWeeks(value: unknown): AffectedWeek[] | null {
  if (!Array.isArray(value)) return null;
  const weeks: AffectedWeek[] = [];
  for (const item of value as unknown[]) {
    if (typeof item !== 'object' || item === null) return null;
    const { weekStart, weekEnd } = item as Record<string, unknown>;
    if (!isDateShape(weekStart) || !isDateShape(weekEnd)) return null;
    weeks.push({ weekStart, weekEnd });
  }
  return weeks;
}
