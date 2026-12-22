import { LockBadge } from '@/components/ui/lock-badge';
import { getMessages } from '@/features/i18n';
import type { WeekBadgeKind, WeekGateProps } from '../../types';
import { readWeekQuery } from '../../utils/read-week-query';
import { requireWeekView } from '../../utils/require-week-view';
import { weekBadgeKind } from '../../utils/week-badge-kind';

const TONES = {
  current: 'badge-success',
  future: 'badge-info',
  beyond: 'badge-neutral',
  past: 'badge-neutral',
} as const satisfies Record<Exclude<WeekBadgeKind, 'finalized'>, string>;

/** The kind of the week beside the page title, by text (AC-5); nothing on a Load error. */
export async function WeekBadgeGate(props: WeekGateProps) {
  const { locale, week, tab } = await readWeekQuery(props);
  const view = await requireWeekView(locale, week, tab);
  if (!view) return null;

  const kind = weekBadgeKind(view);
  const label = getMessages(locale).focus.page.badge[kind];
  if (kind === 'finalized') return <LockBadge>{label}</LockBadge>;
  return <span className={`badge ${TONES[kind]} whitespace-nowrap`}>{label}</span>;
}
