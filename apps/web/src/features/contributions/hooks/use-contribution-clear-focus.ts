'use client';

import { useSearchParams } from 'next/navigation';
import type { Locale } from '@/features/i18n';
import { usePageTitleFocus } from '@/hooks/use-page-title-focus';
import { contributionListHref } from '../utils/contribution-filters';

/** With no filter bar, a Clear filters to the bare list focuses the page title; retaken per search. */
export function useContributionClearFocus(locale: Locale): void {
  usePageTitleFocus(contributionListHref(locale, {}), useSearchParams().toString());
}
