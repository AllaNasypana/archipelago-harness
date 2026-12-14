import { formatCalendarDate, formatDuration, getMessages, type Locale } from '@/features/i18n';
import type { ContributionListItem } from '../../types';
import { contributionRestriction } from '../../utils/contribution-restriction';
import { ContributionEditAction } from '../contribution-edit-action';
import { ContributionDeleteAction } from '../contribution-delete-action';
import { ContributionRestrictionBadge } from '../contribution-restriction-badge';

/**
 * The newest entries of a Goal: Date, Duration, Note, Edit and Delete; a read-only row has its
 * badge.
 */
export function GoalContributionTable({
  locale,
  entries,
}: {
  locale: Locale;
  entries: ContributionListItem[];
}) {
  const { columns } = getMessages(locale).contributions.list;

  return (
    <table aria-labelledby="contributions-title" className="data-table">
      <thead>
        <tr className="data-table-head">
          <th scope="col" className="w-32 px-4">
            {columns.date}
          </th>
          <th scope="col" className="hidden w-28 px-4 sm:table-cell">
            {columns.duration}
          </th>
          <th scope="col" className="hidden px-4 sm:table-cell">
            {columns.note}
          </th>
          <th scope="col" className="px-2 text-right sm:w-24 sm:px-4">
            {columns.actions}
          </th>
        </tr>
      </thead>
      <tbody>
        {entries.map((entry) => {
          const { id, date, durationMinutes, note } = entry;
          const restriction = contributionRestriction(entry);
          const durationText = formatDuration(locale, durationMinutes);
          return (
            <tr key={id} className="group data-table-row align-top">
              <th scope="row" className="numeric px-4 py-3 text-left font-normal">
                <span className="block whitespace-nowrap">{formatCalendarDate(locale, date)}</span>
                <p className="data-table-figures sm:hidden">{durationText}</p>
                {note ? <p className="data-table-meta line-clamp-2 sm:hidden">{note}</p> : null}
                {restriction ? (
                  <span className="data-table-tags mt-1.5">
                    <ContributionRestrictionBadge
                      restriction={restriction}
                      locale={locale}
                      canWrap
                    />
                  </span>
                ) : null}
              </th>
              <td className="numeric hidden px-4 py-3 whitespace-nowrap sm:table-cell">
                {durationText}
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
              <td className="px-2 py-1.5 sm:px-4">
                <span className="data-table-actions">
                  <ContributionEditAction row={entry} locale={locale} />
                  <ContributionDeleteAction row={entry} locale={locale} />
                </span>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
