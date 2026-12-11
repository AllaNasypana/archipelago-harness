import { formatCalendarDate, formatDuration, getMessages, type Locale } from '@/features/i18n';
import type { LatestContribution } from '../../types';

/** The newest entries of a Goal: Date, Duration and Note, with no row actions. */
export function GoalContributionTable({
  locale,
  entries,
}: {
  locale: Locale;
  entries: LatestContribution[];
}) {
  const { columns } = getMessages(locale).contributions.list;

  return (
    <table aria-labelledby="contributions-title" className="data-table">
      <thead>
        <tr className="data-table-head">
          <th scope="col" className="w-32 px-4">
            {columns.date}
          </th>
          <th scope="col" className="w-28 px-4">
            {columns.duration}
          </th>
          <th scope="col" className="hidden px-4 sm:table-cell">
            {columns.note}
          </th>
        </tr>
      </thead>
      <tbody>
        {entries.map(({ id, date, durationMinutes, note }) => (
          <tr key={id} className="group data-table-row align-top">
            <th scope="row" className="numeric px-4 py-3 text-left font-normal">
              <span className="block whitespace-nowrap">{formatCalendarDate(locale, date)}</span>
              {note ? <p className="data-table-meta line-clamp-2 sm:hidden">{note}</p> : null}
            </th>
            <td className="numeric px-4 py-3 whitespace-nowrap">
              {formatDuration(locale, durationMinutes)}
            </td>
            <td className="hidden px-4 py-3 sm:table-cell">
              {note ? (
                <span className="line-clamp-2 wrap-anywhere">{note}</span>
              ) : (
                <span aria-hidden="true" className="text-muted-foreground">
                  —
                </span>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
