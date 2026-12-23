import { Info } from 'lucide-react';
import type { ReactElement } from 'react';
import { Banner } from '@/components/ui/banner';
import { getMessages, type Locale } from '@/features/i18n';
import type { DashboardWeek } from '@/lib/api/get-dashboard';

type PastWeekNoticeProps = { locale: Locale; finalization: DashboardWeek['finalization'] };

/** What can still change in a past week, or why it has no review; nothing on the Current Week. */
export function PastWeekNotice({ locale, finalization }: PastWeekNoticeProps): ReactElement | null {
  if (!finalization) return null;

  const text = getMessages(locale).dashboard.pastWeek;
  if (finalization === 'outside_reflection') {
    return (
      <p className="hint-line">
        <Info aria-hidden="true" className="line-icon" />
        {text.beforeFirstWeek}
      </p>
    );
  }
  const banner = finalization === 'finalized' ? text.finalized : text.notFinalized;

  return <Banner title={banner.title} description={banner.description} />;
}
