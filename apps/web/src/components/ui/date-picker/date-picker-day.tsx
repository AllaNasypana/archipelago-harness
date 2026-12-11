import type { DayProps } from 'react-day-picker';

/** The library's cell plus `aria-current` on today (the ring is for sight, this is for the rest). */
export function DatePickerDay({
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- the library's day must not reach the <td>
  day,
  modifiers,
  ...cell
}: DayProps) {
  return <td {...cell} aria-current={modifiers.today ? 'date' : undefined} />;
}
