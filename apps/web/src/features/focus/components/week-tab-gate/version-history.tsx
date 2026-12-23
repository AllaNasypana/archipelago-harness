'use client';

import { Lock } from 'lucide-react';
import {
  formatInteger,
  formatMessage,
  formatPercent,
  formatPlural,
  useI18n,
} from '@/features/i18n';
import { cn } from '@/lib/utils/cn';
import { VERSION_SNAPSHOT_ID, VERSION_SNAPSHOT_TITLE_ID, WEEK_TAB_TITLE_ID } from '../../constants';
import { useVersionSnapshot } from '../../hooks/use-version-snapshot';
import type { VersionHistoryRow } from '../../types';
import { NeedsReviewBadge } from '@/components/ui/needs-review-badge';

type VersionHistoryProps = { rows: VersionHistoryRow[] };

/** Every version of a week, newest first, and the read-only snapshot of the one opened. */
export function VersionHistory({ rows }: VersionHistoryProps) {
  const { locale, messages } = useI18n();
  const { openNumber, headingRef, toggle } = useVersionSnapshot();
  const text = messages.focus.history;
  const plan = messages.focus.plan;
  const open = rows.find(({ item }) => item.number === openNumber) ?? null;
  const name = (number: number) =>
    formatMessage(text.version, { number: formatInteger(locale, number) });

  return (
    <>
      <div className="card data-table-card">
        <table className="data-table" aria-labelledby={WEEK_TAB_TITLE_ID}>
          <thead>
            <tr className="data-table-head">
              <th scope="col" className="px-4 text-left">
                {text.columns.version}
              </th>
              <th scope="col" className="hidden px-4 text-left sm:table-cell">
                {plan.confirmed}
              </th>
              <th scope="col" className="hidden px-4 text-right md:table-cell">
                {text.columns.goals}
              </th>
              <th scope="col" className="hidden px-4 text-right md:table-cell">
                {plan.total}
              </th>
              <th scope="col" className="px-4">
                <span className="sr-only">{plan.form.actions}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ item, confirmed }) => {
              const isOpen = item.number === openNumber;
              const goalsFigure = formatPlural(locale, text.goals, item.goals.length);
              const total = formatPercent(locale, item.totalPlannedAttention);
              const time = (
                <time dateTime={item.confirmedAt} className="numeric">
                  {confirmed}
                </time>
              );
              return (
                <tr
                  key={item.number}
                  className={cn('data-table-row align-top', isOpen && 'bg-muted')}
                >
                  <th scope="row" className="px-4 py-3 text-left font-normal">
                    <span className="data-table-tags">
                      <span className="numeric font-medium">{name(item.number)}</span>
                      {item.original ? (
                        <span className="badge badge-neutral">{text.original}</span>
                      ) : null}
                      {item.current ? (
                        <span className="badge badge-accent">{text.current}</span>
                      ) : null}
                    </span>
                    <p className="data-table-meta sm:hidden">{time}</p>
                    <p className="data-table-figures inline-flex flex-wrap items-center gap-x-2 md:hidden">
                      <span>
                        {goalsFigure} · {total}
                      </span>
                      {item.needsReview ? <NeedsReviewBadge label={plan.needsReview} /> : null}
                    </p>
                  </th>
                  <td className="hidden px-4 py-3 sm:table-cell">{time}</td>
                  <td className="numeric hidden px-4 py-3 text-right md:table-cell">
                    {formatInteger(locale, item.goals.length)}
                  </td>
                  <td className="hidden px-4 py-3 md:table-cell">
                    <span className="data-table-tags justify-end">
                      <span className="numeric font-medium">{total}</span>
                      {item.needsReview ? <NeedsReviewBadge label={plan.needsReview} /> : null}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      className="link whitespace-nowrap text-sm"
                      aria-expanded={isOpen}
                      aria-controls={VERSION_SNAPSHOT_ID}
                      onClick={() => toggle(item.number)}
                    >
                      {isOpen ? text.hide : text.view}{' '}
                      <span className="sr-only">
                        {formatMessage(text.versionName, {
                          number: formatInteger(locale, item.number),
                        })}
                      </span>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div
        id={VERSION_SNAPSHOT_ID}
        hidden={open === null}
        className={open ? 'flex flex-col gap-3 rounded-lg bg-muted p-4' : undefined}
      >
        {open ? (
          <>
            <div className="split-row">
              <h3
                id={VERSION_SNAPSHOT_TITLE_ID}
                ref={headingRef}
                tabIndex={-1}
                className="focus-ring text-sm font-semibold"
              >
                {formatMessage(text.snapshotTitle, {
                  number: formatInteger(locale, open.item.number),
                })}
              </h3>
              <p className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                <Lock aria-hidden="true" className="size-3.5" />
                <span className="sr-only">{plan.confirmed}</span>
                <time dateTime={open.item.confirmedAt} className="numeric">
                  {open.confirmed}
                </time>
              </p>
            </div>
            {open.snapshot}
          </>
        ) : null}
      </div>
    </>
  );
}
