import type { WeekdaysProps } from 'react-day-picker';

/** The weekday names stay in the accessibility tree: each header has its long name. */
export function DatePickerWeekdays(props: WeekdaysProps) {
  return (
    <thead>
      <tr {...props} />
    </thead>
  );
}
