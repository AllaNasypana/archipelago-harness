import Link from 'next/link';
import { formatCalendarRange, formatDateTime, useI18n } from '@/features/i18n';
import type { PastWeek } from '../../types';
import { reflectionWeekHref } from '../../utils/reflection-week-href';
import { WeekStatusBadge } from '../week-status-badge';
import { WeekTableFrame } from '../week-table-frame';

/** The past weeks as given: the week as a link, its status and when it was finalized. */
export function WeekTable({ weeks }: { weeks: PastWeek[] }) {
  const { locale, messages } = useI18n();
  const { notFinalized } = messages.reflections.overview;

  return (
    <WeekTableFrame>
      {weeks.map(({ weekStart, weekEnd, timeZone, status, finalizedAt }) => {
        const finalizedTime =
          finalizedAt === null ? null : (
            <time dateTime={finalizedAt}>{formatDateTime(locale, finalizedAt, timeZone)}</time>
          );
        return (
          <tr key={weekStart} className="group data-table-row align-top">
            <th scope="row" className="px-4 py-3 text-left font-normal md:px-2 lg:px-4">
              <Link
                href={reflectionWeekHref(locale, weekStart)}
                className="link numeric font-medium"
              >
                {formatCalendarRange(locale, weekStart, weekEnd)}
              </Link>
              <div className="mt-1 sm:hidden">
                <WeekStatusBadge status={status} />
              </div>
              {finalizedTime ? (
                <p className="data-table-meta numeric md:hidden">{finalizedTime}</p>
              ) : null}
            </th>
            <td className="hidden px-4 py-3 sm:table-cell md:px-2 lg:px-4">
              <WeekStatusBadge status={status} />
            </td>
            <td className="numeric hidden px-4 py-3 text-muted-foreground group-hover:text-foreground md:table-cell md:px-2 lg:px-4">
              {finalizedTime ?? (
                <>
                  <span aria-hidden="true">—</span>
                  <span className="sr-only">{notFinalized}</span>
                </>
              )}
            </td>
          </tr>
        );
      })}
    </WeekTableFrame>
  );
}
