import {
  formatDuration,
  formatInteger,
  formatList,
  formatMessage,
  formatWeekdayLong,
  formatWeekdayShort,
  getMessages,
  type Locale,
  type Messages,
} from '@/features/i18n';
import type { WeekGoalDays } from '@/lib/api/get-week-review';
import { OTHER_SERIES_COLOR, OTHER_SERIES_KEY, SERIES_COLORS } from '../constants';
import type { AttentionSeries, AttentionWeekday, FilteredSeries, WeekChartView } from '../types';

/** Up to this many Goals with time, each is named. */
const ALL_NAMED = 11;
/** How many are named beyond it, unless the Current Plan has more of them. */
const NAMED_WITH_OTHERS = 10;

/** The labels of the hour axis: at most four whole steps that reach the longest day. */
export function axisHours(longestMinutes: number): number[] {
  const hours = Math.max(1, Math.ceil(longestMinutes / 60));
  const step = Math.ceil(hours / 4);
  return Array.from({ length: Math.ceil(hours / step) + 1 }, (_, index) => index * step);
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

/** The minutes each row has on one day; empty for no rows. */
const minutesOn = (rows: { minutes: number[] }[], day: number) =>
  rows.flatMap(({ minutes }) => minutes.slice(day, day + 1));

/**
 * The named Goals in the order of the api, which puts those of the Current Plan first; `goal: null`
 * is Other goals, the sum of the rest.
 */
export function toWeekSeries(
  goals: WeekGoalDays[],
  plannedGoalIds: string[],
): { goal: WeekGoalDays | null; minutes: number[] }[] {
  const all = goals.map((goal) => ({ goal, minutes: goal.days.map((day) => day.minutes) }));
  const planned = goals.filter((goal) => plannedGoalIds.includes(goal.goalId)).length;
  const named = goals.length <= ALL_NAMED ? goals.length : Math.max(NAMED_WITH_OTHERS, planned);
  const own = all.slice(0, named);
  const rest = all.slice(named);
  const [first] = rest;
  if (!first) return own;
  const minutes = first.minutes.map((_, day) => sum(minutesOn(rest, day)));
  return [...own, { goal: null, minutes }];
}

/** Names equal as the api compares them (ADR-015), here only to choose a label. */
export function repeatedNameIds(goals: Pick<WeekGoalDays, 'goalId' | 'name'>[]): Set<string> {
  const comparable = (name: string) => name.toLowerCase().replace(/[’ʼ‘`]/g, "'");
  const names = goals.map((goal) => comparable(goal.name));
  const repeats = goals.filter((goal) => {
    const name = comparable(goal.name);
    return names.indexOf(name) !== names.lastIndexOf(name);
  });
  return new Set(repeats.map((goal) => goal.goalId));
}

/** The weekdays of the week, as the dates of the api name them. */
export function toWeekdays(locale: Locale, goals: WeekGoalDays[]): AttentionWeekday[] {
  return goals
    .slice(0, 1)
    .flatMap((goal) => goal.days)
    .map(({ date }) => ({
      date,
      weekday: formatWeekdayShort(locale, date),
      title: formatWeekdayLong(locale, date),
    }));
}

/** The series of the whole week with their labels, before any is switched off. */
export function toAttentionSeries(
  locale: Locale,
  goals: WeekGoalDays[],
  plannedGoalIds: string[],
): AttentionSeries[] {
  const text = getMessages(locale).reflections.week.weeklyAttention;
  const repeated = repeatedNameIds(goals);
  return toWeekSeries(goals, plannedGoalIds).map(({ goal, minutes }, index) => {
    if (!goal) {
      const label = text.otherGoals;
      const color = OTHER_SERIES_COLOR;
      return { key: OTHER_SERIES_KEY, label, name: label, project: null, color, minutes };
    }
    const { goalId: key, name } = goal;
    const project = repeated.has(key) ? goal.project.name : null;
    const label =
      project === null ? name : formatMessage(text.goalInProject, { goal: name, project });
    // The fallback never applies: the remainder is always an index of the list.
    const color = SERIES_COLORS[index % SERIES_COLORS.length] ?? OTHER_SERIES_COLOR;
    return { key, label, name, project, color, minutes };
  });
}

/** The By day chart of the shown series, every text formatted. */
export function toWeekChartView(
  locale: Locale,
  messages: Messages,
  weekdays: AttentionWeekday[],
  series: FilteredSeries[],
): WeekChartView {
  const text = messages.reflections.week.weeklyAttention;
  const drawn = series.map(({ label, color, minutes, isShown }) => ({
    label,
    color,
    minutes: isShown ? minutes : minutes.map(() => 0),
  }));
  const days = weekdays.map(({ date, weekday, title }, day) => {
    const minutes = minutesOn(drawn, day);
    const total = formatDuration(locale, sum(minutes));
    const rows = drawn.flatMap(({ label, color, minutes }, position) =>
      minutes
        .slice(day, day + 1)
        .filter((time) => time > 0)
        .map((time) => ({ series: position, color, label, time: formatDuration(locale, time) })),
    );
    const times = rows.map(({ label, time }) =>
      formatMessage(text.goalTime, { goal: label, time }),
    );
    const name = formatMessage(rows.length > 0 ? text.dayName : text.emptyDayName, {
      day: title,
      total,
      goals: formatList(locale, times),
    });
    return { date, weekday, title, name, total, minutes, rows };
  });
  const ticks = axisHours(Math.max(...days.map((day) => sum(day.minutes)))).map((hour) => ({
    minutes: hour * 60,
    label: hour === 0 ? formatInteger(locale, 0) : formatDuration(locale, hour * 60),
  }));
  return {
    series: drawn.map((one) => one.color),
    days,
    ticks,
    totalLabel: messages.focus.plan.total,
  };
}
