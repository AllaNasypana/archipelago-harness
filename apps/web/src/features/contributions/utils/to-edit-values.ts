import type { ContributionFormInput, EditableContribution } from '../types';

/** The stored entry as the form holds it: Hours whole, Minutes the remainder in two digits. */
export function toEditValues({
  goal,
  date,
  durationMinutes,
  note,
}: EditableContribution): ContributionFormInput {
  return {
    goalId: goal.id,
    date,
    hours: String(Math.floor(durationMinutes / 60)),
    minutes: String(durationMinutes % 60).padStart(2, '0'),
    note: note ?? '',
  };
}
