import { isCalendarDate } from './is-calendar-date';

/**
 * What the Deadline input holds: an empty one is no Deadline; a partly typed one (`badInput`)
 * or an impossible date is not usable (D-03-16, D-03-19).
 */
export function deadlineValue({
  value,
  badInput,
}: {
  value: string;
  badInput: boolean;
}): { ok: true; value: string | null } | { ok: false } {
  if (badInput) return { ok: false };
  if (value === '') return { ok: true, value: null };
  return isCalendarDate(value) ? { ok: true, value } : { ok: false };
}
