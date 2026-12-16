import type { WeekGateProps } from '../../types';
import { readWeekQuery } from '../../utils/read-week-query';
import { requireWeekView } from '../../utils/require-week-view';
import { WeekControl } from '../week-control';

/** Reads the week of the URL and renders its control; nothing on a Load error (AC-7). */
export async function WeekControlGate(props: WeekGateProps) {
  const { locale, week, tab } = await readWeekQuery(props);
  const view = await requireWeekView(locale, week, tab);
  return view ? <WeekControl view={view} tab={tab} /> : null;
}
