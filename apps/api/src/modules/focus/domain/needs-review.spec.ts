import {
  inactiveGoalIdsOf,
  needsReviewOf,
  type InactiveGoalFacts,
} from './needs-review.js';

const WEEK = {
  start: new Date('2026-03-16T00:00:00.000Z'),
  end: new Date('2026-03-23T00:00:00.000Z'),
};
// The week of 2026-03-23 in Europe/Kyiv: the clock moves forward on Sunday 03-29.
const DST_WEEK = {
  start: new Date('2026-03-22T22:00:00.000Z'),
  end: new Date('2026-03-29T21:00:00.000Z'),
};

const goal = (
  goalId: string,
  patch: Partial<InactiveGoalFacts> = {},
): InactiveGoalFacts => ({
  goalId,
  archived: false,
  projectArchived: false,
  completed: false,
  latestCompletedAt: null,
  ...patch,
});
const completedAt = (
  iso: string | null,
  patch: Partial<InactiveGoalFacts> = {},
) =>
  goal('g', {
    completed: true,
    latestCompletedAt: iso === null ? null : new Date(iso),
    ...patch,
  });

const inactive = (
  goals: InactiveGoalFacts[],
  week: { start: Date; end: Date } | null = WEEK,
  appliesToWeek = true,
) => inactiveGoalIdsOf({ appliesToWeek, week, goals });

describe('inactiveGoalIdsOf (US-06-20-api AC-1, AC-2, AC-3, AC-4)', () => {
  it('keeps an active Goal of an active Project out (AC-1)', () => {
    expect(inactive([goal('g-1')])).toEqual([]);
  });

  it.each<[string, Partial<InactiveGoalFacts>]>([
    ['archived', { archived: true }],
    ['of an archived Project', { projectArchived: true }],
    ['Completed with no transition', { completed: true }],
    [
      'Completed before the week',
      {
        completed: true,
        latestCompletedAt: new Date('2026-03-15T23:59:59.999Z'),
      },
    ],
    [
      'Completed after the week',
      {
        completed: true,
        latestCompletedAt: new Date('2026-03-23T00:00:01.000Z'),
      },
    ],
  ])('names a Goal that is %s (AC-1, AC-2)', (_name, patch) => {
    expect(inactive([goal('g-1', patch)])).toEqual(['g-1']);
  });

  it('keeps the order of the input and names only the inactive Goals (AC-1)', () => {
    expect(
      inactive([
        goal('g-3', { archived: true }),
        goal('g-2'),
        goal('g-1', { projectArchived: true }),
      ]),
    ).toEqual(['g-3', 'g-1']);
  });

  it('exempts a Goal completed inside the week (AC-2)', () => {
    expect(
      inactive([completedAt('2026-03-18T10:00:00.000Z', { goalId: 'g-1' })]),
    ).toEqual([]);
  });

  it('exempts the week start and not the week end (AC-2)', () => {
    expect(
      inactive([completedAt('2026-03-16T00:00:00.000Z', { goalId: 'g-1' })]),
    ).toEqual([]);
    expect(
      inactive([completedAt('2026-03-23T00:00:00.000Z', { goalId: 'g-1' })]),
    ).toEqual(['g-1']);
  });

  it('takes the bounds of a week with a DST change as they are given (AC-2)', () => {
    const at = (iso: string) => completedAt(iso, { goalId: 'g-1' });
    expect(inactive([at('2026-03-22T22:00:00.000Z')], DST_WEEK)).toEqual([]);
    expect(inactive([at('2026-03-29T20:59:59.999Z')], DST_WEEK)).toEqual([]);
    expect(inactive([at('2026-03-29T21:00:00.000Z')], DST_WEEK)).toEqual([
      'g-1',
    ]);
    expect(inactive([at('2026-03-22T21:59:59.999Z')], DST_WEEK)).toEqual([
      'g-1',
    ]);
  });

  it.each<[string, Partial<InactiveGoalFacts>]>([
    ['archived since', { archived: true }],
    ['its Project archived since', { projectArchived: true }],
  ])(
    'keeps a Goal completed in the week exempt when it is %s (AC-2)',
    (_name, patch) => {
      expect(
        inactive([
          completedAt('2026-03-18T10:00:00.000Z', { goalId: 'g-1', ...patch }),
        ]),
      ).toEqual([]);
    },
  );

  it('names a Goal reopened and then archived or of an archived Project (AC-2)', () => {
    expect(
      inactive([
        goal('g-1', {
          archived: true,
          latestCompletedAt: new Date('2026-03-18T10:00:00.000Z'),
        }),
        goal('g-2', {
          projectArchived: true,
          latestCompletedAt: new Date('2026-03-18T10:00:00.000Z'),
        }),
      ]),
    ).toEqual(['g-1', 'g-2']);
  });

  it('judges a Goal completed in the week and again after it by the latest completion (AC-2)', () => {
    expect(
      inactive([completedAt('2026-03-25T10:00:00.000Z', { goalId: 'g-1' })]),
    ).toEqual(['g-1']);
  });

  it('names a Completed Goal when the week is not known (AC-2)', () => {
    expect(
      inactive(
        [completedAt('2026-03-18T10:00:00.000Z', { goalId: 'g-1' })],
        null,
      ),
    ).toEqual(['g-1']);
  });

  it('answers none when the plan does not apply to the week, whatever the Goals (AC-3)', () => {
    expect(
      inactive(
        [
          goal('g-1', { archived: true }),
          goal('g-2', { projectArchived: true }),
          completedAt(null, { goalId: 'g-3' }),
        ],
        WEEK,
        false,
      ),
    ).toEqual([]);
  });

  it('clears a Goal that is Active again after a restore or a reopen (AC-4)', () => {
    expect(
      inactive([
        goal('g-1', {
          latestCompletedAt: new Date('2026-03-01T10:00:00.000Z'),
        }),
      ]),
    ).toEqual([]);
  });

  it.each([
    ['before the week', '2026-03-10T10:00:00.000Z'],
    ['with no completion', null],
  ])(
    'keeps a restored Goal that is still Completed %s a cause (AC-4, C1)',
    (_name, iso) => {
      expect(inactive([completedAt(iso, { goalId: 'g-1' })])).toEqual(['g-1']);
    },
  );

  it('keeps a restored Goal still Completed in the week exempt (AC-4, AC-2)', () => {
    expect(
      inactive([completedAt('2026-03-17T10:00:00.000Z', { goalId: 'g-1' })]),
    ).toEqual([]);
  });
});

describe('needsReviewOf (US-06-20-api AC-1, AC-3)', () => {
  it.each([
    [90, ['unallocated']],
    [100, []],
    [1, ['unallocated']],
    [99, ['unallocated']],
  ])(
    'lists the reasons of a total of %i with no inactive Goal as %j (AC-1)',
    (totalPlannedAttention, reasons) => {
      expect(
        needsReviewOf({ totalPlannedAttention, inactiveGoalIds: [] }),
      ).toEqual({
        needsReview: reasons.length > 0,
        needsReviewReasons: reasons,
      });
    },
  );

  it('lists only inactive_goals for a total of 100 with an inactive Goal (AC-1)', () => {
    expect(
      needsReviewOf({ totalPlannedAttention: 100, inactiveGoalIds: ['g-1'] }),
    ).toEqual({ needsReview: true, needsReviewReasons: ['inactive_goals'] });
  });

  it('lists unallocated first and inactive_goals second below 100 (AC-1)', () => {
    expect(
      needsReviewOf({
        totalPlannedAttention: 80,
        inactiveGoalIds: ['g-1', 'g-2'],
      }),
    ).toEqual({
      needsReview: true,
      needsReviewReasons: ['unallocated', 'inactive_goals'],
    });
  });
});
