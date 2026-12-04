/** The spec's Test vectors (US-03-11-api): instants carry explicit offsets, no Temporal needed. */
export interface WeekVector {
  timeZone: string;
  instant: Date;
  monday: string;
  today: string;
}

const v = (
  timeZone: string,
  instant: string,
  monday: string,
  today: string,
): WeekVector => ({ timeZone, instant: new Date(instant), monday, today });

export const WEEK_VECTORS: readonly WeekVector[] = [
  v(
    'America/New_York',
    '2026-03-15T23:59:59.999-04:00',
    '2026-03-09',
    '2026-03-15',
  ),
  v(
    'America/New_York',
    '2026-03-16T00:00:00-04:00',
    '2026-03-16',
    '2026-03-16',
  ),
  v('Asia/Tokyo', '2026-03-15T23:59:59.999+09:00', '2026-03-09', '2026-03-15'),
  v('Asia/Tokyo', '2026-03-16T00:00:00+09:00', '2026-03-16', '2026-03-16'),
  v('Europe/Kyiv', '2026-03-29T23:30:00+03:00', '2026-03-23', '2026-03-29'),
  v('Europe/Kyiv', '2026-03-30T00:00:00+03:00', '2026-03-30', '2026-03-30'),
  v('Europe/Kyiv', '2026-10-25T23:30:00+02:00', '2026-10-19', '2026-10-25'),
  v('Europe/Kyiv', '2026-10-26T00:00:00+02:00', '2026-10-26', '2026-10-26'),
  v('UTC', '2026-03-16T00:00:00Z', '2026-03-16', '2026-03-16'),
  v(
    'Asia/Kathmandu',
    '2026-03-15T23:59:59.999+05:45',
    '2026-03-09',
    '2026-03-15',
  ),
  v('Asia/Kathmandu', '2026-03-16T00:00:00+05:45', '2026-03-16', '2026-03-16'),
  v('Europe/Kyiv', '2027-01-01T12:00:00+02:00', '2026-12-28', '2027-01-01'),
];
