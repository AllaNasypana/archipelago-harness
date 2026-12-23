import type { Locale } from '@/features/i18n';
import type { DashboardPeriod } from '../types';

export function dashboardHref(locale: Locale, period?: DashboardPeriod): string {
  return `/${locale}/dashboard${period ? `?period=${period}` : ''}`;
}
