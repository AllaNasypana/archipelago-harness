import { Banner } from '@/components/ui/banner';
import { getMessages } from '@/features/i18n';
import type { WeekGateProps } from '../../types';
import { readWeekQuery } from '../../utils/read-week-query';
import { requireWeekView } from '../../utils/require-week-view';

/** A past week says it is read-only, and whether it is finalized, above the tabs (AC-5). */
export async function WeekBannerGate(props: WeekGateProps) {
  const { locale, week, tab } = await readWeekQuery(props);
  const view = await requireWeekView(locale, week, tab);
  if (view?.kind !== 'past') return null;

  const { pastBanner, finalizedBanner } = getMessages(locale).focus.page;
  const text = view.finalized ? finalizedBanner : pastBanner;
  return <Banner tone="info" title={text.title} description={text.description} />;
}
