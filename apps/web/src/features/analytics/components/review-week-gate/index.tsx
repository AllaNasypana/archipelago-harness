import { NotebookPen } from 'lucide-react';
import type { ReactElement } from 'react';
import { ButtonLink } from '@/components/ui/button-link';
import { getMessages } from '@/features/i18n';
import { reflectionWeekHref } from '@/features/reflections';
import { dashboardQuerySchema } from '../../schemas/dashboard-query-schema';
import type { DashboardGateProps } from '../../types';
import { requireDashboard } from '../../utils/require-dashboard';
import { KeptContent } from '../kept-content';

/** The header link to the review of a week that is not finalized. */
export async function ReviewWeekGate({
  locale,
  searchParams,
}: DashboardGateProps): Promise<ReactElement> {
  const { period } = dashboardQuerySchema.parse(await searchParams);
  const week = await requireDashboard(locale, period);
  if (week?.finalization !== 'not_finalized') {
    return <KeptContent isFailed={!week}>{null}</KeptContent>;
  }

  return (
    <KeptContent isFailed={false}>
      <ButtonLink
        href={reflectionWeekHref(locale, week.weekStart)}
        variant="outline"
        className="w-full whitespace-nowrap sm:w-auto"
      >
        <NotebookPen aria-hidden="true" className="size-4" />
        {getMessages(locale).dashboard.reviewWeek}
      </ButtonLink>
    </KeptContent>
  );
}
