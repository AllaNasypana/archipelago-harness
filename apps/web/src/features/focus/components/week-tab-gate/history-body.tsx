import { formatDateTime, type Locale } from '@/features/i18n';
import type { PlanHistory } from '@/lib/api/list-weekly-plan-versions';
import { VERSION_SNAPSHOT_TITLE_ID } from '../../constants';
import type { WeekView } from '../../types';
import { planTabHref } from '../../utils/plan-tab-href';
import { NoPlanBlock } from './no-plan-block';
import { PlanTable } from './plan-table';
import { VersionHistory } from './version-history';

type HistoryBodyProps = { locale: Locale; view: WeekView; history: PlanHistory };

/** The History card below its heading: the versions with their snapshots, or the no-plan block. */
export function HistoryBody({ locale, view, history }: HistoryBodyProps) {
  if (history.items.length === 0) {
    return <NoPlanBlock locale={locale} tab="history" planHref={planTabHref(locale, view)} />;
  }

  return (
    <VersionHistory
      key={view.weekStart}
      rows={history.items.map((item) => ({
        item,
        confirmed: formatDateTime(locale, item.confirmedAt, history.timeZone),
        snapshot: (
          <PlanTable
            plan={item}
            locale={locale}
            labelledBy={VERSION_SNAPSHOT_TITLE_ID}
            isSnapshot
          />
        ),
      }))}
    />
  );
}
