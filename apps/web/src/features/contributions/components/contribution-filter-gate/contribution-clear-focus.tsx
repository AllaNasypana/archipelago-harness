'use client';

import type { Locale } from '@/features/i18n';
import { useContributionClearFocus } from '../../hooks/use-contribution-clear-focus';

/** With no filter bar (today unreadable), the focus after Clear filters goes to the page title; renders nothing. */
export function ContributionClearFocus({ locale }: { locale: Locale }): null {
  useContributionClearFocus(locale);
  return null;
}
