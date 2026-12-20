import type { Locale } from '@/features/i18n';
import type { VersionAttention, WeekAttention } from '@/lib/api/get-week-attention';
import type { ComparedVersion, WeekView } from '../../types';
import { planTabHref } from '../../utils/plan-tab-href';
import { weekBadgeKind } from '../../utils/week-badge-kind';
import { ComparisonTable } from './comparison-table';
import { NoActualData } from './no-actual-data';
import { NoPlanBlock } from './no-plan-block';
import { WeekComparison } from './week-comparison';
import { WeekTabHeading } from './week-tab-heading';

type ComparisonBodyProps = {
  locale: Locale;
  view: WeekView;
  attention: WeekAttention;
  title: string;
};

/** The Comparison card: the no-plan block, or the heading with the body of each version. */
export function ComparisonBody({ locale, view, attention, title }: ComparisonBodyProps) {
  const { current, original, trackedMinutes } = attention;
  if (current === null) {
    return (
      <>
        <WeekTabHeading title={title} />
        <NoPlanBlock locale={locale} tab="comparison" planHref={planTabHref(locale, view)} />
      </>
    );
  }

  const compared = (version: VersionAttention): ComparedVersion => ({
    number: version.version,
    body:
      trackedMinutes === 0 ? (
        <NoActualData locale={locale} isCurrent={weekBadgeKind(view) === 'current'} />
      ) : (
        <ComparisonTable locale={locale} version={version} trackedMinutes={trackedMinutes} />
      ),
  });

  return (
    <WeekComparison
      key={view.weekStart}
      title={title}
      current={compared(current)}
      original={original && original.version !== current.version ? compared(original) : null}
    />
  );
}
