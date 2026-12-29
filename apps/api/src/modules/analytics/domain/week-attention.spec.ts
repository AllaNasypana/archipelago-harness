import {
  minutesPerGoalOf,
  weekAttentionOf,
  type Baseline,
} from './week-attention.js';

const baseline = (number: number, ...goals: [string, number][]): Baseline => ({
  number,
  goals: goals.map(([goalId, plannedAttention]) => ({
    goalId,
    plannedAttention,
  })),
});
const m = (goalId: string, minutes: number) => ({ goalId, minutes });

describe('weekAttentionOf (US-06-11-api AC-1..AC-5)', () => {
  describe('tracked minutes and top-level goals (AC-1)', () => {
    it('sums the minutes of every row as an integer (AC-1)', () => {
      const figures = weekAttentionOf(
        [m('a', 10), m('b', 20), m('c', 35)],
        null,
      );

      expect(figures.trackedMinutes).toBe(65);
    });

    it('lists only Goals with minutes above 0, most minutes first, a tie by goalId ascending (AC-1)', () => {
      const figures = weekAttentionOf(
        [m('d', 5), m('b', 30), m('x', 0), m('a', 30), m('c', 90)],
        null,
      );

      expect(figures.goals).toEqual([
        m('c', 90),
        m('a', 30),
        m('b', 30),
        m('d', 5),
      ]);
    });

    it('orders the goals the same way when a plan exists and when tracked is 0 (AC-1)', () => {
      const withPlan = weekAttentionOf([m('b', 30), m('a', 30)], {
        original: baseline(1, ['a', 50]),
        current: baseline(1, ['a', 50]),
      });
      const none = weekAttentionOf([], {
        original: baseline(1, ['a', 50]),
        current: baseline(1, ['a', 50]),
      });

      expect(withPlan.goals).toEqual([m('a', 30), m('b', 30)]);
      expect(none.goals).toEqual([]);
      expect(none.trackedMinutes).toBe(0);
    });
  });

  describe('Focus and Unplanned against a version (AC-2)', () => {
    const minutes = [m('a', 10), m('b', 20), m('c', 30)];

    it('sums the minutes of the version Goals as Focus and the rest as Unplanned (AC-2)', () => {
      const figures = weekAttentionOf(minutes, {
        original: baseline(1, ['a', 40], ['b', 30]),
        current: baseline(1, ['a', 40], ['b', 30]),
      });

      expect(figures.original).toMatchObject({
        version: 1,
        focusMinutes: 30,
        unplannedMinutes: 30,
        focus: 50,
        unplanned: 50,
      });
    });

    it('gives each version Goal its stored plannedAttention, minutes and actual share, in the order of the baseline (AC-2)', () => {
      const figures = weekAttentionOf(minutes, {
        original: baseline(1, ['b', 30], ['a', 40]),
        current: baseline(1, ['b', 30], ['a', 40]),
      });

      expect(figures.current!.goals).toEqual([
        {
          goalId: 'b',
          plannedAttention: 30,
          minutes: 20,
          actual: (100 * 20) / 60,
        },
        {
          goalId: 'a',
          plannedAttention: 40,
          minutes: 10,
          actual: (100 * 10) / 60,
        },
      ]);
    });

    it('lists as unplannedGoals every Goal with minutes outside the version, most minutes first, a tie by goalId (AC-2)', () => {
      const figures = weekAttentionOf(
        [m('a', 10), m('d', 20), m('c', 20), m('b', 5)],
        {
          original: baseline(1, ['a', 40]),
          current: baseline(1, ['a', 40]),
        },
      );

      expect(figures.current!.unplannedGoals).toEqual([
        { goalId: 'c', minutes: 20, actual: (100 * 20) / 55 },
        { goalId: 'd', minutes: 20, actual: (100 * 20) / 55 },
        { goalId: 'b', minutes: 5, actual: (100 * 5) / 55 },
      ]);
    });

    it('gives a planned Goal without minutes minutes 0 and actual 0, not null, and keeps it out of unplannedGoals (AC-2)', () => {
      const figures = weekAttentionOf([m('a', 40)], {
        original: baseline(1, ['a', 50], ['z', 30]),
        current: baseline(1, ['a', 50], ['z', 30]),
      });

      expect(figures.original!.goals[1]).toEqual({
        goalId: 'z',
        plannedAttention: 30,
        minutes: 0,
        actual: 0,
      });
      expect(figures.original!.unplannedGoals).toEqual([]);
      expect(figures.original).toMatchObject({
        focusMinutes: 40,
        unplannedMinutes: 0,
        focus: 100,
        unplanned: 0,
      });
    });

    it('computes every share as 100 * minutes / tracked from the integers, rounded and adjusted nowhere (AC-2)', () => {
      const figures = weekAttentionOf([m('a', 1), m('b', 1), m('c', 1)], {
        original: baseline(1, ['a', 30], ['b', 30], ['c', 30]),
        current: baseline(1, ['a', 30]),
      });

      expect(figures.original!.goals.map((g) => g.actual)).toEqual([
        (100 * 1) / 3,
        (100 * 1) / 3,
        (100 * 1) / 3,
      ]);
      expect(figures.current).toMatchObject({
        focusMinutes: 1,
        unplannedMinutes: 2,
        focus: (100 * 1) / 3,
        unplanned: (100 * 2) / 3,
      });
      expect(figures.current!.unplannedGoals.map((g) => g.actual)).toEqual([
        (100 * 1) / 3,
        (100 * 1) / 3,
      ]);
    });

    it.each([
      [[m('a', 7), m('b', 11)], [['a', 20]] as [string, number][]],
      [[m('a', 1), m('b', 2), m('c', 4)], [['b', 20]] as [string, number][]],
      [[m('a', 13)], [['a', 10]] as [string, number][]],
    ])(
      'keeps unplannedMinutes = tracked - focusMinutes as integers (AC-2)',
      (rows, entries) => {
        const figures = weekAttentionOf(rows, {
          original: baseline(1, ...entries),
          current: baseline(1, ...entries),
        });
        const tracked = rows.reduce((sum, row) => sum + row.minutes, 0);

        expect(figures.trackedMinutes).toBe(tracked);
        expect(figures.original!.unplannedMinutes).toBe(
          tracked - figures.original!.focusMinutes,
        );
        expect(Number.isInteger(figures.original!.focusMinutes)).toBe(true);
        expect(figures.original!.unplanned).toBe(
          (100 * figures.original!.unplannedMinutes) / tracked,
        );
      },
    );

    it('carries the number of each baseline as the version (AC-2)', () => {
      const figures = weekAttentionOf(minutes, {
        original: baseline(1, ['a', 40]),
        current: baseline(4, ['b', 40]),
      });

      expect([figures.original!.version, figures.current!.version]).toEqual([
        1, 4,
      ]);
    });
  });

  describe('Original and Current differ (AC-3)', () => {
    it('counts a Goal of the Original but not of the Current as Focus for the Original and Unplanned for the Current, on the same tracked minutes (AC-3)', () => {
      const figures = weekAttentionOf([m('a', 30), m('b', 20), m('c', 10)], {
        original: baseline(1, ['a', 40], ['b', 30]),
        current: baseline(2, ['a', 40]),
      });

      expect(figures.original!.goals.map((g) => g.goalId)).toEqual(['a', 'b']);
      expect(figures.original).toMatchObject({
        focusMinutes: 50,
        unplannedMinutes: 10,
      });
      expect(figures.current).toMatchObject({
        focusMinutes: 30,
        unplannedMinutes: 30,
      });
      expect(figures.current!.unplannedGoals.map((g) => g.goalId)).toEqual([
        'b',
        'c',
      ]);
      expect(figures.original!.unplannedGoals.map((g) => g.goalId)).toEqual([
        'c',
      ]);
      expect(figures.trackedMinutes).toBe(60);
    });

    it('gives original and current equal content for a plan with one version (AC-3)', () => {
      const figures = weekAttentionOf([m('a', 30), m('b', 20)], {
        original: baseline(1, ['a', 40]),
        current: baseline(1, ['a', 40]),
      });

      expect(figures.current).toEqual(figures.original);
    });
  });

  describe('No Actual Data (AC-4)', () => {
    it('keeps both versions with minutes 0 and every share null, never 0 (AC-4)', () => {
      const figures = weekAttentionOf([], {
        original: baseline(1, ['a', 40], ['b', 20]),
        current: baseline(2, ['a', 40]),
      });

      expect(figures).toEqual({
        trackedMinutes: 0,
        goals: [],
        original: {
          version: 1,
          focusMinutes: 0,
          unplannedMinutes: 0,
          focus: null,
          unplanned: null,
          goals: [
            { goalId: 'a', plannedAttention: 40, minutes: 0, actual: null },
            { goalId: 'b', plannedAttention: 20, minutes: 0, actual: null },
          ],
          unplannedGoals: [],
        },
        current: {
          version: 2,
          focusMinutes: 0,
          unplannedMinutes: 0,
          focus: null,
          unplanned: null,
          goals: [
            { goalId: 'a', plannedAttention: 40, minutes: 0, actual: null },
          ],
          unplannedGoals: [],
        },
      });
    });

    it('treats rows that sum to 0 as No Actual Data (AC-4)', () => {
      const figures = weekAttentionOf([m('a', 0)], {
        original: baseline(1, ['a', 40]),
        current: baseline(1, ['a', 40]),
      });

      expect(figures.trackedMinutes).toBe(0);
      expect(figures.goals).toEqual([]);
      expect(figures.original!.focus).toBeNull();
    });
  });

  describe('No confirmed plan (AC-5)', () => {
    it('answers null versions and keeps the minutes, with no share anywhere (AC-5)', () => {
      const figures = weekAttentionOf([m('a', 20), m('b', 40)], null);

      expect(figures).toEqual({
        trackedMinutes: 60,
        goals: [m('b', 40), m('a', 20)],
        original: null,
        current: null,
      });
    });
  });
});

describe('minutesPerGoalOf (US-08-04-api AC-2)', () => {
  it('adds the rows of a Goal into one, keeping another Goal apart (AC-2)', () => {
    const rows = minutesPerGoalOf([m('a', 10), m('b', 7), m('a', 25)]);

    expect([...rows].sort((x, y) => x.goalId.localeCompare(y.goalId))).toEqual([
      m('a', 35),
      m('b', 7),
    ]);
  });

  it('gives no row for no rows (AC-2)', () => {
    expect(minutesPerGoalOf([])).toEqual([]);
  });
});
