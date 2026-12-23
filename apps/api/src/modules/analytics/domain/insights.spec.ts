import { insightsOf, type DashboardInsight } from './insights.js';
import { weekAttentionOf } from './week-attention.js';

type Goal = [goalId: string, plannedAttention: number, minutes: number];

/** The insights of one version whose Goals have these minutes, with `outside` minutes beside. */
function insights(goals: Goal[], outside = 0): DashboardInsight[] {
  const baseline = {
    number: 1,
    goals: goals.map(([goalId, plannedAttention]) => ({
      goalId,
      plannedAttention,
    })),
  };
  const week = weekAttentionOf(
    [
      ...goals.map(([goalId, , minutes]) => ({ goalId, minutes })),
      { goalId: 'outside', minutes: outside },
    ],
    { original: baseline, current: baseline },
  );
  return insightsOf(week.trackedMinutes, week.original!);
}

const share = (minutes: number, tracked: number) => (100 * minutes) / tracked;

const underallocated = (unallocated: number): DashboardInsight => ({
  kind: 'underallocated_plan',
  unallocated,
});
const unplanned = (value: number): DashboardInsight => ({
  kind: 'unplanned_attention',
  unplanned: value,
});
const deviation = (
  [goalId, plannedAttention, minutes]: Goal,
  tracked: number,
): DashboardInsight => ({
  kind: 'deviation',
  goalId,
  plannedAttention,
  actual: share(minutes, tracked),
  deviation: share(minutes, tracked) - plannedAttention,
});

describe('insightsOf (US-07-03-api, BR-025, BR-027)', () => {
  it.each([
    [
      'under 100: Missing Activity, then Underallocated Plan',
      [
        ['a', 40, 0],
        ['b', 30, 0],
      ] as Goal[],
      [{ kind: 'missing_activity' }, underallocated(30)],
    ],
    [
      'of 100: Missing Activity only',
      [
        ['a', 60, 0],
        ['b', 40, 0],
      ] as Goal[],
      [{ kind: 'missing_activity' }],
    ],
  ])(
    'gives without tracked time and with a plan %s (AC-1)',
    (_name, goals, expected) => {
      expect(insights(goals)).toEqual(expected);
    },
  );

  it('gives no Missing Activity for a Goal at 0 minutes in a tracked week, only its deviation with Actual 0 (AC-1, AC-3)', () => {
    const a: Goal = ['a', 60, 10];
    const b: Goal = ['b', 40, 0];

    expect(insights([a, b])).toEqual([deviation(a, 10), deviation(b, 10)]);
  });

  it('gives Underallocated Plan with 100 minus the Planned total of 40 + 30 + 20 (AC-2)', () => {
    const goals: Goal[] = [
      ['a', 40, 40],
      ['b', 30, 30],
      ['c', 20, 20],
    ];

    // 10 of 100 minutes are outside, so every Goal matches its Planned value.
    expect(insights(goals, 10)).toEqual([underallocated(10), unplanned(10)]);
  });

  it('gives Unplanned Attention with the unrounded share of the minutes outside the Goals, and no Underallocated Plan for 100 (AC-2)', () => {
    const goals: Goal[] = [
      ['a', 60, 18],
      ['b', 40, 11],
    ];

    expect(insights(goals, 1)).toEqual([unplanned(share(1, 30))]);
  });

  it('gives a deviation at exactly 10 pp above and below, with Planned, Actual and the signed value (AC-3)', () => {
    const above: Goal = ['a', 40, 5];
    const below: Goal = ['b', 60, 5];

    expect(insights([above, below])).toEqual([
      deviation(above, 10),
      deviation(below, 10),
    ]);
  });

  it('gives nothing at 9.99 pp below and above (AC-3, AC-5)', () => {
    expect(
      insights([
        ['a', 50, 4001],
        ['b', 50, 5999],
      ]),
    ).toEqual([]);
  });

  it('gives an empty list for a version of 100 with all time on its Goals and every distance under 10 pp (AC-5)', () => {
    expect(
      insights([
        ['a', 60, 65],
        ['b', 40, 35],
      ]),
    ).toEqual([]);
  });

  it('gives only the first four, the deviations by absolute value descending (AC-4)', () => {
    const a: Goal = ['a', 40, 0];
    const b: Goal = ['b', 30, 0];
    const c: Goal = ['c', 20, 55];

    // Valid: 10% unallocated, 45% outside, -40, +35 and -30, which is the fifth.
    expect(insights([a, b, c], 45)).toEqual([
      underallocated(10),
      unplanned(45),
      deviation(a, 100),
      deviation(c, 100),
    ]);
  });

  it('orders equal distances by Goal ID where the float deviations differ (AC-4)', () => {
    const smaller: Goal = ['a', 30, 5];
    const larger: Goal = ['b', 20, 10];

    // Both are 400 / 30 pp away; as floats the larger ID's deviation is the greater one.
    expect(insights([larger, smaller], 15)).toEqual([
      underallocated(50),
      unplanned(50),
      deviation(smaller, 30),
      deviation(larger, 30),
    ]);
  });
});
