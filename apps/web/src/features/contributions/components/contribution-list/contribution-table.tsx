import Link from 'next/link';
import { formatCalendarDate, formatDuration, getMessages, type Locale } from '@/features/i18n';
import type { ContributionListItem } from '../../types';
import { contributionRestriction } from '../../utils/contribution-restriction';
import { ContributionDeleteAction } from './contribution-delete-action';
import { ContributionEditAction } from './contribution-edit-action';
import { ContributionRowRestriction } from './contribution-row-restriction';
import { ContributionTableFrame } from '../contribution-table-frame';

export function ContributionTable({
  locale,
  contributions,
  busy,
}: {
  locale: Locale;
  contributions: ContributionListItem[];
  busy?: boolean;
}) {
  const { list } = getMessages(locale).contributions;

  return (
    <ContributionTableFrame columns={list.columns} busy={busy}>
      {contributions.map((contribution) => {
        const { id, date, durationMinutes, note, goal, project } = contribution;
        const restriction = contributionRestriction(contribution);
        const dateText = formatCalendarDate(locale, date);
        const durationText = formatDuration(locale, durationMinutes);
        return (
          <tr key={id} className="group data-table-row align-top">
            <td className="numeric hidden px-4 py-3 whitespace-nowrap sm:table-cell">{dateText}</td>
            <th scope="row" className="px-4 py-3 text-left font-normal">
              <p className="numeric text-xs text-muted-foreground sm:hidden">
                {dateText} · {durationText}
              </p>
              <Link href={`/${locale}/goals/${goal.id}`} className="link wrap-anywhere font-medium">
                {goal.name}
              </Link>
              <p className="data-table-meta lg:hidden">{project.name}</p>
              {note ? <p className="data-table-meta line-clamp-2 xl:hidden">{note}</p> : null}
              {restriction ? (
                <ContributionRowRestriction
                  row={contribution}
                  restriction={restriction}
                  locale={locale}
                />
              ) : null}
            </th>
            <td className="hidden px-4 py-3 lg:table-cell">
              <span className="wrap-anywhere">{project.name}</span>
            </td>
            <td className="numeric hidden px-4 py-3 whitespace-nowrap sm:table-cell">
              {durationText}
            </td>
            <td className="hidden px-4 py-3 xl:table-cell">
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
                <ContributionEditAction row={contribution} locale={locale} />
                <ContributionDeleteAction row={contribution} locale={locale} />
              </span>
            </td>
          </tr>
        );
      })}
    </ContributionTableFrame>
  );
}
