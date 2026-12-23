import type { Locale } from '@/features/i18n';
import { ADD_CONTRIBUTION_PARAM, ADD_CONTRIBUTION_PARAM_VALUE } from '../constants';

/** The link that opens the Contributions page with the Add Contribution dialog open (D57). */
export function addContributionHref(locale: Locale): string {
  return `/${locale}/contributions?${ADD_CONTRIBUTION_PARAM}=${ADD_CONTRIBUTION_PARAM_VALUE}`;
}
