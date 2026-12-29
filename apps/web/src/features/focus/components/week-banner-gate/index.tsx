import Link from 'next/link';
import { Banner } from '@/components/ui/banner';
import { getMessages } from '@/features/i18n';
import { reflectionWeekHref } from '@/features/reflections';
import type { WeekGateProps } from '../../types';
import { readWeekQuery } from '../../utils/read-week-query';
import { requireWeekView } from '../../utils/require-week-view';

/**
 * A past week says it is read-only, and whether it is finalized, above the tabs (AC-5). A week that
 * Reflection reviews and that is not finalized links to its review.
 */
export async function WeekBannerGate(props: WeekGateProps) {
  const { locale, week, tab } = await readWeekQuery(props);
  const view = await requireWeekView(locale, week, tab);
  if (view?.kind !== 'past') return null;

  const { pastBanner, finalizedBanner } = getMessages(locale).focus.page;
  const text = view.finalized ? finalizedBanner : pastBanner;
  const action =
    view.reviewable && !view.finalized ? (
      <Link href={reflectionWeekHref(locale, view.weekStart)} className="link text-sm">
        {pastBanner.review}
      </Link>
    ) : undefined;
  return <Banner tone="info" title={text.title} description={text.description} action={action} />;
}
