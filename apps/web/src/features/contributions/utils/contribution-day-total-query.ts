import { CONTRIBUTION_DAY_TOTAL_QUERY_KEY } from '../constants';
import { getContributionTotal } from '../requests/get-contribution-total';
import type { ContributionTotalOutcome } from '../types';

/**
 * One Date's total across every Goal. It never throws and never redirects: a failed read is data
 * and shows no warning. With `excludeId` (Edit) the entry itself is left out and the key is its
 * own, under the same prefix. An empty Date is not read: the BFF would answer the current week.
 */
export function contributionDayTotalQueryOptions(date: string, excludeId?: string) {
  return {
    queryKey:
      excludeId === undefined
        ? ([...CONTRIBUTION_DAY_TOTAL_QUERY_KEY, date] as const)
        : ([...CONTRIBUTION_DAY_TOTAL_QUERY_KEY, date, excludeId] as const),
    enabled: date !== '',
    queryFn: (): Promise<ContributionTotalOutcome> =>
      getContributionTotal({ from: date, to: date, excludeId }, () => false),
  };
}
