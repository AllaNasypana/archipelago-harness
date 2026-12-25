import { Eye, Pencil } from 'lucide-react';
import type { ReactElement } from 'react';
import { ButtonLink } from '@/components/ui/button-link';
import { weeklyFocusHref } from '@/features/focus';
import { getMessages } from '@/features/i18n';
import { dashboardQuerySchema } from '../../schemas/dashboard-query-schema';
import type { DashboardGateProps } from '../../types';
import { requireDashboard } from '../../utils/require-dashboard';
import { KeptContent } from '../kept-content';

/** The header link to the week's plan; nothing without a confirmed plan. */
export async function PlanLinkGate({
  locale,
  searchParams,
}: DashboardGateProps): Promise<ReactElement> {
  const { period } = dashboardQuerySchema.parse(await searchParams);
  const week = await requireDashboard(locale, period);
  if (!week?.current) return <KeptContent isFailed={!week}>{null}</KeptContent>;

  const { dashboard, focus } = getMessages(locale);
  const isPast = week.period === 'previous';
  const Icon = isPast ? Eye : Pencil;

  return (
    <KeptContent isFailed={false}>
      <ButtonLink
        href={weeklyFocusHref(locale, { week: week.weekStart, tab: 'plan' })}
        variant="outline"
        className="w-full whitespace-nowrap sm:w-auto"
      >
        <Icon aria-hidden="true" className="size-4" />
        {isPast ? dashboard.viewPlan : focus.plan.edit}
      </ButtonLink>
    </KeptContent>
  );
}
