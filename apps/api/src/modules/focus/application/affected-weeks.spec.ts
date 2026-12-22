import { vi } from 'vitest';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import { weekReadSetup } from '../../../../test/support/week-use-case-fakes.js';
import type { GoalReferences } from '../../goals/contracts/index.js';
import type { InactiveGoalFacts } from '../domain/needs-review.js';
import { AffectedWeeks } from './affected-weeks.js';
import { PlanningRange } from './planning-range.js';
import { WeeklyPlanRepository } from './weekly-plan-repository.js';

const NOW = new Date('2026-03-18T12:00:00Z');
const UTC = [{ timeZone: 'UTC', effectiveFromWeek: '2000-01-03' }];
const CURRENT = '2026-03-16';
const WEEKS = {
  current: { weekStart: '2026-03-16', weekEnd: '2026-03-22' },
  second: { weekStart: '2026-03-23', weekEnd: '2026-03-29' },
  third: { weekStart: '2026-03-30', weekEnd: '2026-04-05' },
};
const tx: TransactionContext = { kind: 'transaction' };

const facts = (goalId: string, own: Partial<InactiveGoalFacts> = {}) => ({
  goalId,
  archived: false,
  projectArchived: false,
  completed: false,
  latestCompletedAt: null,
  ...own,
});

type Held = { weekStart: string; goalIds: string[] };

class FakePlans extends WeeklyPlanRepository {
  readonly queries: {
    query: Parameters<WeeklyPlanRepository['findCurrentContaining']>[0];
    tx: TransactionContext;
  }[] = [];

  constructor(private readonly held: Held[]) {
    super();
  }

  findCurrentContaining(
    query: Parameters<WeeklyPlanRepository['findCurrentContaining']>[0],
    context: TransactionContext,
  ): Promise<Held[]> {
    this.queries.push({ query, tx: context });
    return Promise.resolve(this.held);
  }

  findVersions(): Promise<never> {
    return Promise.reject(new Error('unused'));
  }

  findCurrent(): Promise<never> {
    return Promise.reject(new Error('unused'));
  }

  createFirst(): Promise<never> {
    return Promise.reject(new Error('a read must not write'));
  }

  lockForSave(): Promise<never> {
    return Promise.reject(new Error('a read must not lock'));
  }

  addVersion(): Promise<never> {
    return Promise.reject(new Error('a read must not write'));
  }

  reorder(): Promise<never> {
    return Promise.reject(new Error('a read must not write'));
  }
}

function setup(
  options: {
    held?: Held[];
    history?: { timeZone: string; effectiveFromWeek: string }[];
  } = {},
) {
  const base = weekReadSetup({ now: NOW, history: options.history ?? UTC });
  const weekCalendar = base.collaborators[2];
  const dayBounds = vi.spyOn(weekCalendar, 'dayBounds');
  const goalReferences = { latestCompletionsOf: vi.fn() };
  const plans = new FakePlans(options.held ?? []);
  const affected = new AffectedWeeks(
    weekCalendar,
    goalReferences as unknown as GoalReferences,
    plans,
    new PlanningRange(weekCalendar),
  );
  return {
    plans,
    dayBounds,
    goalReferences,
    run: (goals: InactiveGoalFacts[]) =>
      affected.weeksOf(
        {
          caller: { userId: base.userId, workspaceId: base.workspaceId },
          goals,
        },
        tx,
      ),
  };
}

describe('AffectedWeeks.weeksOf (US-06-21-api AC-1..AC-4)', () => {
  it('names the weeks of the current and the third week that hold an archived Goal, ascending, with their Sunday (AC-1, AC-2)', async () => {
    const { run } = setup({
      held: [
        { weekStart: '2026-03-16', goalIds: ['g-1'] },
        { weekStart: '2026-03-30', goalIds: ['g-1'] },
      ],
    });

    await expect(run([facts('g-1', { archived: true })])).resolves.toEqual({
      weeks: [WEEKS.current, WEEKS.third],
      planWeekStarts: ['2026-03-16', '2026-03-30'],
      currentWeekStart: CURRENT,
    });
  });

  it('asks the repository once for the Goal IDs of the caller Workspace between the current Monday and four weeks later (AC-4, D40)', async () => {
    const { run, plans } = setup({ held: [] });

    await run([
      facts('g-1', { archived: true }),
      facts('g-2', { archived: true }),
    ]);

    expect(plans.queries).toEqual([
      {
        query: {
          workspaceId: 'ws-1',
          goalIds: ['g-1', 'g-2'],
          fromWeekStart: '2026-03-16',
          toWeekStart: '2026-04-13',
        },
        tx,
      },
    ]);
  });

  it('names no week when no plan holds the Goal, reading no day bounds and no completion (AC-4)', async () => {
    const { run, dayBounds, goalReferences } = setup({ held: [] });

    await expect(
      run([facts('g-1', { completed: true, latestCompletedAt: NOW })]),
    ).resolves.toEqual({
      weeks: [],
      planWeekStarts: [],
      currentWeekStart: CURRENT,
    });

    expect(dayBounds).not.toHaveBeenCalled();
    expect(goalReferences.latestCompletionsOf).not.toHaveBeenCalled();
  });

  it('asks no query for no facts and still answers the current Monday (AC-4)', async () => {
    const { run, plans } = setup({
      held: [{ weekStart: '2026-03-16', goalIds: ['g-1'] }],
    });

    await expect(run([])).resolves.toEqual({
      weeks: [],
      planWeekStarts: [],
      currentWeekStart: CURRENT,
    });

    expect(plans.queries).toEqual([]);
  });

  it('names a week of a Goal completed before it, also when it is archived (AC-2, D-06-31)', async () => {
    const { run } = setup({
      held: [{ weekStart: '2026-03-16', goalIds: ['g-1'] }],
    });

    const read = await run([
      facts('g-1', {
        archived: true,
        completed: true,
        latestCompletedAt: new Date('2026-03-10T10:00:00Z'),
      }),
    ]);

    expect(read.weeks).toEqual([WEEKS.current]);
  });

  it('names a week of a Completed Goal with no recorded completion (AC-3)', async () => {
    const { run } = setup({
      held: [{ weekStart: '2026-03-16', goalIds: ['g-1'] }],
    });

    const read = await run([facts('g-1', { completed: true })]);

    expect(read.weeks).toEqual([WEEKS.current]);
  });

  it('does not name the week of its completion, archived or not, but still lists it as a plan week (AC-2, AC-3)', async () => {
    const { run } = setup({
      held: [{ weekStart: '2026-03-16', goalIds: ['g-1'] }],
    });

    const read = await run([
      facts('g-1', {
        archived: true,
        completed: true,
        latestCompletedAt: new Date('2026-03-17T10:00:00Z'),
      }),
    ]);

    expect(read.weeks).toEqual([]);
    expect(read.planWeekStarts).toEqual(['2026-03-16']);
  });

  it('names the week of a Goal reopened and archived since its completion there (AC-2, D-06-30)', async () => {
    const { run } = setup({
      held: [{ weekStart: '2026-03-16', goalIds: ['g-1'] }],
    });

    const read = await run([
      facts('g-1', {
        archived: true,
        completed: false,
        latestCompletedAt: new Date('2026-03-17T10:00:00Z'),
      }),
    ]);

    expect(read.weeks).toEqual([WEEKS.current]);
  });

  it('names a week of a Goal that turns inactive through its archived Project (AC-1)', async () => {
    const { run } = setup({
      held: [{ weekStart: '2026-03-23', goalIds: ['g-1'] }],
    });

    const read = await run([facts('g-1', { projectArchived: true })]);

    expect(read.weeks).toEqual([WEEKS.second]);
  });

  it('applies the rule to the Goals a week holds only: a week of a Goal that stays active is not named (AC-1)', async () => {
    const { run } = setup({
      held: [
        { weekStart: '2026-03-16', goalIds: ['g-1'] },
        { weekStart: '2026-03-23', goalIds: ['g-1', 'g-2'] },
      ],
    });

    const read = await run([facts('g-1'), facts('g-2', { archived: true })]);

    expect(read.weeks).toEqual([WEEKS.second]);
  });

  it('judges each week in its own zone (AC-2, BR-018)', async () => {
    const { run } = setup({
      held: [
        { weekStart: '2026-03-16', goalIds: ['g-1'] },
        { weekStart: '2026-03-23', goalIds: ['g-1'] },
      ],
      history: [
        ...UTC,
        { timeZone: 'Pacific/Kiritimati', effectiveFromWeek: '2026-03-23' },
      ],
    });

    // 12:00Z on Sunday 03-22 is inside the UTC week of 03-16 and, at UTC+14, already inside the
    // week of 03-23, which starts at 10:00Z.
    const read = await run([
      facts('g-1', {
        archived: true,
        completed: true,
        latestCompletedAt: new Date('2026-03-22T12:00:00Z'),
      }),
    ]);

    expect(read.weeks).toEqual([]);
    expect(read.planWeekStarts).toEqual(['2026-03-16', '2026-03-23']);
  });
});
