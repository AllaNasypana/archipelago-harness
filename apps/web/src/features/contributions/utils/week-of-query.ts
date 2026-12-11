import { WEEK_OF_QUERY_KEY } from '../constants';
import { getWeekOfDate } from '../requests/get-week-of-date';
import type { WeekOfOutcome } from '../types';

/** The week of one Date from the api. It never throws and never redirects; an empty Date is not read. */
export function weekOfQueryOptions(date: string) {
  return {
    queryKey: [...WEEK_OF_QUERY_KEY, date] as const,
    enabled: date !== '',
    queryFn: (): Promise<WeekOfOutcome> => getWeekOfDate(date),
  };
}
