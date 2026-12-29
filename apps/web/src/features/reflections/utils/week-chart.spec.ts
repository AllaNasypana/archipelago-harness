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

/** A Goal colour by its token number, and the grey of Other goals, as literals. */
const colour = (token: number | 'other') => ({
  fill: `var(--chart-${token})`,
  dot: `bg-chart-${token}`,
});
const eleven = Array.from({ length: 11 }, (_, index) => colour(index + 1));
const idsOf = (list: { goalId: string }[]) => list.map((goal) => goal.goalId);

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

describe('toWeekSeries (US-08-15-web AC-1, AC-2, AC-3)', () => {
  it.each([1, 11])('keeps %d Goals in their order, each its own series (AC-1)', (count) => {
    const list = goals(count);

    const series = toWeekSeries(list, []);

    expect(series.map((one) => one.goal)).toEqual(list);
    expect(series.map((one) => one.minutes)).toEqual(
      list.map((goal) => goal.days.map((day) => day.minutes)),
    );
  });

  it.each([
    [12, 0, 10, [23, 230]],
    [12, 10, 10, [23, 230]],
    [12, 11, 11, [12, 120]],
    [12, 12, 12, null],
    [14, 12, 12, [27, 270]],
  ] as const)(
    'of %d Goals, %d of them planned, names the first %d (AC-2, AC-3)',
    (count, planned, named, rest) => {
      const list = goals(count);

      const series = toWeekSeries(list, idsOf(list.slice(0, planned)));

      expect(series.slice(0, named).map((one) => one.goal)).toEqual(list.slice(0, named));
      expect(series.slice(named)).toEqual(
        rest ? [{ goal: null, minutes: [rest[0], 0, 0, 0, 0, 0, rest[1]] }] : [],
      );
    },
  );

  it('does not count a planned Goal without time (AC-2)', () => {
    const list = goals(12);

    const series = toWeekSeries(list, [...idsOf(list.slice(0, 10)), 'without-time']);

    expect(series.map((one) => one.goal)).toEqual([...list.slice(0, 10), null]);
  });
});

describe('toAttentionSeries colours (US-08-15-web AC-1, AC-3)', () => {
  it('gives the places the eleven colours and starts again from the twelfth (AC-3)', () => {
    const list = goals(13);

    const series = toAttentionSeries('en', list, idsOf(list));

    expect(series.map((one) => one.color)).toEqual([...eleven, colour(1), colour(2)]);
  });

  it.each([
    [12, 0, 10],
    [12, 11, 11],
    [14, 12, 12],
  ])(
    'of %d Goals with %d planned draws Other goals grey after %d named ones (AC-1, AC-3)',
    (count, planned, named) => {
      const list = goals(count);

      const series = toAttentionSeries('en', list, idsOf(list.slice(0, planned)));

      expect(series.map((one) => one.color)).toEqual([
        ...[...eleven, colour(1)].slice(0, named),
        colour('other'),
      ]);
    },
  );
});

describe('toWeekChartView labels (AC-3)', () => {
  const goal = (goalId: string, name: string, project: string) =>
    weekGoalDays({ goalId, name, project: { name: project, archived: false } });
  const labels = (...list: ReturnType<typeof goal>[]) =>
    toAttentionSeries('en', list, []).map((one) => one.label);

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

  it('names the Project when the other Goal is inside Other goals (AC-4)', () => {
    const between = goals(10).slice(1);

    const series = toAttentionSeries(
      'en',
      [goal('a', 'Read', 'Home'), ...between, goal('x', 'Run', 'Home'), goal('b', 'read', 'Work')],
      [],
    );

    expect(series).toHaveLength(11);
    expect(series[0]).toMatchObject({ name: 'Read', project: 'Home', label: 'Read (Home)' });
    expect(series.slice(1, -1).map(({ name, project, label }) => [name, project, label])).toEqual(
      between.map((one) => [one.name, null, one.name]),
    );
    expect(series.at(-1)).toMatchObject({
      name: 'Other goals',
      project: null,
      label: 'Other goals',
    });
  });
});

describe('toWeekChartView without a series (US-08-05-web AC-2)', () => {
  const list = [
    weekGoalDays({ days: weekDays(600, 0, 0, 0, 45) }),
    weekGoalDays({ goalId: 'goal-2', name: 'Ship the app', days: weekDays(30, 0, 60) }),
  ];
  /** The By day view with the first of the two Goals switched off. */
  const withoutFirst = () => {
    const series = toAttentionSeries('en', list, []).map((one, index) => ({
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
      rows: [{ series: 1, color: colour(2), label: 'Ship the app', time: '30 min' }],
    });
    expect(days[0]!.minutes).toEqual([0, 30]);
    expect(days[2]!.minutes).toEqual([0, 60]);
  });

  it('names a day left without time as an empty day (AC-2)', () => {
    const friday = withoutFirst().days[4]!;

    expect(friday).toMatchObject({ total: '0 min', name: 'Friday: 0 min', rows: [] });
  });
});
