// @vitest-environment node
import { formatWeekdayLong, formatWeekdayShort, getMessages, type Locale } from '@/features/i18n';
import type { WeekGoalDays } from '@/lib/api/get-week-review';
import { weekDays, weekGoalDays } from '@/test/fixtures/week-review';
import { cellStep, toGoalTable } from './goal-table';
import { toAttentionSeries, toWeekdays } from './week-chart';

const goal = (n: number, ...minutes: number[]) =>
  weekGoalDays({ goalId: `g${n}`, name: `Goal ${n}`, days: weekDays(...minutes) });
const compact = (text: string) => text.replace(/\s+/g, ' ');

/** A Goal colour by its token number, as a literal. */
const colour = (token: number) => ({ fill: `var(--chart-${token})`, dot: `bg-chart-${token}` });

/** The table of these Goals with the series at the `hidden` indexes switched off. */
function table(goals: WeekGoalDays[], hidden: number[] = [], locale: Locale = 'en') {
  const series = toAttentionSeries(locale, goals, []).map((one, index) => ({
    ...one,
    isShown: !hidden.includes(index),
  }));
  return toGoalTable(locale, getMessages(locale), toWeekdays(locale, goals), series);
}

describe('cellStep (US-08-05-web AC-1)', () => {
  it.each([
    [1, 100, 1],
    [19, 100, 1],
    [20, 100, 2],
    [39, 100, 2],
    [40, 100, 3],
    [60, 100, 4],
    [79, 100, 4],
    [80, 100, 5],
    [100, 100, 5],
    [1, 1, 5],
    [0, 100, 0],
  ])('gives %d minutes of a largest %d the step %d (AC-1)', (minutes, largest, step) => {
    expect(cellStep(minutes, largest)).toBe(step);
  });
});

describe('toGoalTable (US-08-05-web AC-1)', () => {
  it.each(['en', 'uk'] as const)('heads the columns with the weekdays in %s (AC-1)', (locale) => {
    const { columns } = table([goal(1, 60)], [], locale);

    expect(columns).toHaveLength(7);
    columns.forEach((column, index) => {
      const date = `2026-11-${16 + index}`;
      expect(column).toMatchObject({
        date,
        weekday: formatWeekdayShort(locale, date),
        title: formatWeekdayLong(locale, date),
      });
    });
  });

  it('has a row per Goal in order, with minutes, "–", names and the scale (AC-1)', () => {
    const { rows, smallest, largest } = table([goal(1, 135, 0, 20), goal(2, 30)]);

    expect(rows.map(({ key, color, label }) => [key, color, label])).toEqual([
      ['g1', colour(1), 'Goal 1'],
      ['g2', colour(2), 'Goal 2'],
    ]);
    expect(rows[0]!.cells.map((cell) => cell.text)).toEqual(['135', '–', '20', '–', '–', '–', '–']);
    expect(rows[0]!.cells.slice(0, 3).map((cell) => compact(cell.name))).toEqual([
      'Monday: 2 h 15 min',
      'Tuesday: 0 min',
      'Wednesday: 20 min',
    ]);
    expect(rows[0]!.cells.slice(0, 3).map((cell) => cell.step)).toEqual([5, 0, 1]);
    expect([compact(smallest), compact(largest)]).toEqual(['0 min', '2 h 15 min']);
  });

  it.each([
    ['en', /^1,440$/],
    ['uk', /^1\s440$/],
  ] as const)('groups four digits in %s (AC-1)', (locale, text) => {
    expect(table([goal(1, 1440)], [], locale).rows[0]!.cells[0]!.text).toMatch(text);
  });

  it('fits the scale again when Other goals is switched off (AC-1, AC-4)', () => {
    const goals = [
      ...Array.from({ length: 10 }, (_, i) => goal(i + 1, 60)),
      goal(11, 150),
      goal(12, 150),
    ];

    const all = table(goals);
    const without = table(goals, [10]);

    expect(all.rows).toHaveLength(11);
    expect(all.rows.at(-1)!.label).toBe('Other goals');
    expect(all.rows[0]!.cells[0]!.step).toBe(2);
    expect(compact(all.largest)).toBe('5 h');
    expect(without.rows).toHaveLength(10);
    expect(without.rows[0]!.cells[0]!.step).toBe(5);
    expect(compact(without.largest)).toBe('1 h');
  });

  it('keeps the colour of a series when an earlier one is switched off (AC-2)', () => {
    const { rows } = table([goal(1, 60), goal(2, 30), goal(3, 15)], [0]);

    expect(rows.map(({ color, label }) => [color, label])).toEqual([
      [colour(2), 'Goal 2'],
      [colour(3), 'Goal 3'],
    ]);
  });
});
