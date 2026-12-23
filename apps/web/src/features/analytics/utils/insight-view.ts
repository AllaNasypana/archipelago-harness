import { CalendarClock, TrendingDown, TrendingUp, TriangleAlert, Zap } from 'lucide-react';
import { addContributionHref } from '@/features/contributions';
import { weeklyFocusHref } from '@/features/focus';
import {
  formatDuration,
  formatMessage,
  formatPercent,
  formatPercentagePoints,
  formatShare,
  getMessages,
} from '@/features/i18n';
import type { DashboardInsight } from '@/lib/api/get-dashboard';
import type { InsightContext, InsightView } from '../types';

/** The icon, texts and link of an insight; the only place that knows the four kinds. */
export function insightView(
  insight: DashboardInsight,
  { locale, week, unplannedMinutes, canAddContribution }: InsightContext,
): InsightView {
  const { dashboard, contributions, focus } = getMessages(locale);
  const text = dashboard.insights;

  switch (insight.kind) {
    case 'missing_activity':
      return {
        icon: CalendarClock,
        tone: 'bg-info-soft text-info',
        title: text.missingActivity.title,
        text: text.missingActivity.text[week.period],
        link: canAddContribution
          ? { href: addContributionHref(locale), label: contributions.add.action }
          : null,
      };
    case 'underallocated_plan':
      return {
        icon: TriangleAlert,
        tone: 'bg-warning-soft text-warning-text',
        title: text.underallocatedPlan.title,
        text: formatMessage(text.underallocatedPlan.text, {
          percent: formatPercent(locale, insight.unallocated),
        }),
        link:
          week.period === 'current'
            ? {
                href: weeklyFocusHref(locale, { week: week.weekStart, tab: 'plan' }),
                label: focus.plan.edit,
              }
            : null,
      };
    case 'unplanned_attention':
      return {
        icon: Zap,
        tone: 'bg-muted text-muted-foreground',
        title: text.unplannedAttention.title,
        text: formatMessage(text.unplannedAttention.text, {
          share: formatShare(locale, insight.unplanned),
          duration: formatDuration(locale, unplannedMinutes),
        }),
        link: null,
      };
    case 'deviation': {
      const isAbove = insight.deviation > 0;
      return {
        icon: isAbove ? TrendingUp : TrendingDown,
        tone: 'bg-primary-soft text-accent-foreground',
        title: formatMessage(isAbove ? text.deviation.above : text.deviation.below, {
          goal: insight.goalName,
        }),
        text: formatMessage(text.deviation.text, {
          actual: formatShare(locale, insight.actual),
          planned: formatPercent(locale, insight.plannedAttention),
          deviation: formatPercentagePoints(locale, insight.deviation),
        }),
        link: null,
      };
    }
  }
}
