// @vitest-environment node
import { getMessages } from '@/features/i18n';
import { weekDays, weekGoalDays } from '@/test/fixtures/week-review';
import {
  axisHours,
  toAttentionSeries,
  toWeekChartView,
  toWeekdays,
  toWeekSeries,
} from './week-chart';

/** Goals g1 to gN; Goal n has n minutes on Monday and 10n on Sunday. */
const goals = (count: number) =>
  Array.from({ length: count }, (_, index) =>
    weekGoalDays({
      goalId: `g${index + 1}`,
      name: `Goal ${index + 1}`,
      days: weekDays(index + 1, 0, 0, 0, 0, 0, 10 * (index + 1)),
    }),
  );

describe('axisHours (AC-1)', () => {
  it.each([
    [1, [0, 1]],
    [60, [0, 1]],
    [61, [0, 1, 2]],
    [240, [0, 1, 2, 3, 4]],
    [241, [0, 2, 4, 6]],
    [540, [0, 3, 6, 9]],
    [1440, [0, 6, 12, 18, 24]],
    [1441, [0, 7, 14, 21, 28]],
  ])('labels a longest day of %d minutes (AC-1)', (minutes, hours) => {
    expect(axisHours(minutes)).toEqual(hours);
  });
});

describe('toWeekSeries (AC-3)', () => {
  it.each([1, 8])('keeps %d Goals in their order, each its own series (AC-3)', (count) => {
    const list = goals(count);

    const series = toWeekSeries(list);

    expect(series.map((one) => one.goal)).toEqual(list);
    expect(series.map((one) => one.minutes)).toEqual(
      list.map((goal) => goal.days.map((day) => day.minutes)),
    );
  });

  it.each([
    [9, 9, 90],
    [10, 19, 190],
  ])(
    'of %d Goals shows the ninth and further ones as one last series (AC-3)',
    (count, monday, sunday) => {
      const list = goals(count);

      const series = toWeekSeries(list);

      expect(series).toHaveLength(9);
      expect(series.slice(0, 8).map((one) => one.goal)).toEqual(list.slice(0, 8));
      expect(series[8]).toEqual({ goal: null, minutes: [monday, 0, 0, 0, 0, 0, sunday] });
    },
  );
});

describe('toWeekChartView labels (AC-3)', () => {
  const goal = (goalId: string, name: string, project: string) =>
    weekGoalDays({ goalId, name, project: { name: project, archived: false } });
  const labels = (...list: ReturnType<typeof goal>[]) =>
    toAttentionSeries('en', list).map((one) => one.label);

  it.each([
    ['the same name', 'Read', 'Read'],
    ['a difference of case only', 'Read', 'READ'],
    ['a difference of apostrophe only (’)', "Здоров'я", 'Здоров’я'],
    ['a difference of apostrophe only (ʼ)', "Здоров'я", 'Здоровʼя'],
    ['a difference of apostrophe only (‘)', "Здоров'я", 'Здоров‘я'],
    ['a difference of apostrophe only (`)', "Здоров'я", 'Здоров`я'],
  ])('names the Project of both Goals with %s (AC-3)', (_case, first, second) => {
    expect(
      labels(goal('a', first, 'Home'), goal('b', second, 'Work'), goal('c', 'Run', 'Home')),
    ).toEqual([`${first} (Home)`, `${second} (Work)`, 'Run']);
  });

  it('names the Project when the other Goal is inside Other goals (AC-3)', () => {
    const between = goals(8).slice(1);

    const series = labels(
      goal('a', 'Read', 'Home'),
      ...between,
      goal('x', 'Run', 'Home'),
      goal('b', 'read', 'Work'),
    );

    expect(series[0]).toBe('Read (Home)');
    expect(series.at(-1)).toBe('Other goals');
  });
});

describe('toWeekChartView without a series (US-08-05-web AC-2)', () => {
  const list = [
    weekGoalDays({ days: weekDays(600, 0, 0, 0, 45) }),
    weekGoalDays({ goalId: 'goal-2', name: 'Ship the app', days: weekDays(30, 0, 60) }),
  ];
  /** The By day view with the first of the two Goals switched off. */
  const withoutFirst = () => {
    const series = toAttentionSeries('en', list).map((one, index) => ({
      ...one,
      isShown: index > 0,
    }));
    return toWeekChartView('en', getMessages('en'), toWeekdays('en', list), series);
  };

  it('fits the axis, the totals, the names and the rows to the rest (AC-2)', () => {
    const { days, ticks } = withoutFirst();

    expect(ticks.map((tick) => tick.minutes)).toEqual([0, 60]);
    expect(days[0]).toMatchObject({
      total: '30 min',
      name: 'Monday: 30 min. Ship the app: 30 min',
      rows: [{ series: 1, label: 'Ship the app', time: '30 min' }],
    });
    expect(days[0]!.minutes).toEqual([0, 30]);
    expect(days[2]!.minutes).toEqual([0, 60]);
  });

  it('names a day left without time as an empty day (AC-2)', () => {
    const friday = withoutFirst().days[4]!;

    expect(friday).toMatchObject({ total: '0 min', name: 'Friday: 0 min', rows: [] });
  });
});
