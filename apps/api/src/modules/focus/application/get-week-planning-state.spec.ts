import { vi } from 'vitest';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import {
  sundayAfter,
  weekReadSetup,
} from '../../../../test/support/week-use-case-fakes.js';
import type { WeekStatus } from '../../weeks/contracts/index.js';
import { MembershipMissingError } from '../../workspaces/contracts/index.js';
import { GetWeekPlanningState } from './get-week-planning-state.js';
import { PlanningRange } from './planning-range.js';

const NOW = new Date('2026-03-18T12:00:00Z');
const C = '2026-03-16';
const history = [{ timeZone: 'UTC', effectiveFromWeek: '2000-01-03' }];

function setup(
  options: { finalized?: string[]; history?: typeof history } = {},
) {
  const base = weekReadSetup({ now: NOW, history: options.history ?? history });
  const [unitOfWork, callerWorkspace, weekCalendar] = base.collaborators;
  const finalizedOf = vi.fn(
    (ref: { workspaceId: string; dates: string[] }, _tx: TransactionContext) =>
      Promise.resolve(
        new Set(ref.dates.filter((d) => (options.finalized ?? []).includes(d))),
      ),
  );
  const useCase = new GetWeekPlanningState(
    unitOfWork,
    callerWorkspace,
    weekCalendar,
    { finalizedOf } as unknown as WeekStatus,
    new PlanningRange(weekCalendar),
  );
  return { ...base, useCase, finalizedOf };
}

describe('GetWeekPlanningState (AC-1, AC-3, AC-4, BR-020 D40)', () => {
  it('answers exactly the twelve fields of the state (US-08-12-api AC-3)', async () => {
    const { useCase, userId } = setup();

    const state = await useCase.execute({ userId, week: C });

    expect(state).toEqual({
      weekStart: C,
      weekEnd: '2026-03-22',
      timeZone: 'UTC',
      kind: 'current',
      finalized: false,
      plannable: true,
      currentWeekStart: C,
      lastPlannableWeekStart: '2026-04-13',
      previousWeekStart: '2026-03-09',
      nextWeekStart: '2026-03-23',
      lastPlannableWeekEnd: '2026-04-19',
      reviewable: false,
    });
    expect(Object.keys(state).sort()).toEqual([
      'currentWeekStart',
      'finalized',
      'kind',
      'lastPlannableWeekEnd',
      'lastPlannableWeekStart',
      'nextWeekStart',
      'plannable',
      'previousWeekStart',
      'reviewable',
      'timeZone',
      'weekEnd',
      'weekStart',
    ]);
    expect(sundayAfter(C)).toBe(state.weekEnd);
  });

  it.each([
    ['C-1w', '2026-03-09', 'past', false],
    ['C', '2026-03-16', 'current', true],
    ['C+1w', '2026-03-23', 'future', true],
    ['C+4w', '2026-04-13', 'future', true],
    ['C+5w', '2026-04-20', 'future', false],
    ['the last Monday of 9999', '9999-12-20', 'future', false],
    ['the first Monday', '0001-01-01', 'past', false],
  ])(
    'classifies %s (%s) as %s, plannable %s (AC-1, AC-3)',
    async (_name, week, kind, plannable) => {
      const { useCase, userId } = setup();

      await expect(useCase.execute({ userId, week })).resolves.toMatchObject({
        kind,
        plannable,
        currentWeekStart: C,
        lastPlannableWeekStart: '2026-04-13',
      });
    },
  );

  it.each([
    ['C-1w', '2026-03-09', '2026-03-02', '2026-03-16'],
    ['C', '2026-03-16', '2026-03-09', '2026-03-23'],
    ['C+1w', '2026-03-23', '2026-03-16', '2026-03-30'],
    ['C+5w, beyond the range', '2026-04-20', '2026-04-13', '2026-04-27'],
    ['the first Monday', '0001-01-01', null, '0001-01-08'],
    ['the Monday after the first', '0001-01-08', '0001-01-01', '0001-01-15'],
    ['the Monday before the last', '9999-12-13', '9999-12-06', '9999-12-20'],
    ['the last Monday', '9999-12-20', '9999-12-13', null],
  ])(
    'names the neighbours of %s (%s) as %s and %s, and the end of the range (AC-1, AC-2, AC-3)',
    async (_name, week, previousWeekStart, nextWeekStart) => {
      const { useCase, userId } = setup();

      await expect(useCase.execute({ userId, week })).resolves.toMatchObject({
        previousWeekStart,
        nextWeekStart,
        lastPlannableWeekEnd: '2026-04-19',
      });
    },
  );

  it('moves lastPlannableWeekEnd with the current week when the clock moves (AC-3)', async () => {
    const { useCase, userId, clock } = setup();
    clock.set(new Date('2026-03-23T00:00:00Z'));

    await expect(useCase.execute({ userId, week: C })).resolves.toMatchObject({
      lastPlannableWeekStart: '2026-04-20',
      lastPlannableWeekEnd: '2026-04-26',
      previousWeekStart: '2026-03-09',
      nextWeekStart: '2026-03-23',
    });
  });

  it('moves both Mondays by one week when the clock moves into the next week (AC-3)', async () => {
    const { useCase, userId, clock } = setup();
    clock.set(new Date('2026-03-23T00:00:00Z'));

    await expect(useCase.execute({ userId, week: C })).resolves.toMatchObject({
      kind: 'past',
      plannable: false,
      currentWeekStart: '2026-03-23',
      lastPlannableWeekStart: '2026-04-20',
    });
  });

  it('asks for the finalized state once, of a past week, for the caller Workspace in the same transaction (AC-4)', async () => {
    const { useCase, userId, workspaceId, lookups, finalizedOf } = setup({
      finalized: ['2026-03-09'],
    });

    const state = await useCase.execute({ userId, week: '2026-03-09' });

    expect(state.finalized).toBe(true);
    expect(finalizedOf).toHaveBeenCalledTimes(1);
    expect(finalizedOf.mock.calls[0]![0]).toEqual({
      workspaceId,
      dates: ['2026-03-09'],
    });
    expect(finalizedOf.mock.calls[0]![1]).toBe(lookups[0]!.tx);
  });

  it('answers not finalized for a past week that is open or has no row (AC-4)', async () => {
    const { useCase, userId } = setup({ finalized: [] });

    await expect(
      useCase.execute({ userId, week: '2026-03-09' }),
    ).resolves.toMatchObject({ kind: 'past', finalized: false });
  });

  it.each([C, '2026-03-23', '2026-04-20'])(
    'never asks for, and never reports, the finalized state of the non-past week %s (AC-4, A1)',
    async (week) => {
      const { useCase, userId, finalizedOf } = setup({ finalized: [week] });

      const state = await useCase.execute({ userId, week });

      expect(state.finalized).toBe(false);
      expect(finalizedOf).not.toHaveBeenCalled();
    },
  );

  it('answers a finalized past week as reviewable (US-08-12-api AC-1)', async () => {
    const { useCase, userId } = setup({ finalized: ['2026-03-09'] });

    await expect(
      useCase.execute({ userId, week: '2026-03-09' }),
    ).resolves.toMatchObject({ finalized: true, reviewable: true });
  });

  it('decides reviewable for a past week from one history read and one clock read (US-08-12-api AC-1)', async () => {
    const {
      useCase,
      userId,
      clock,
      history: repo,
    } = setup({
      history: [{ timeZone: 'UTC', effectiveFromWeek: '2026-02-09' }],
    });
    const now = vi.spyOn(clock, 'now');

    await expect(
      useCase.execute({ userId, week: '2026-03-09' }),
    ).resolves.toMatchObject({ kind: 'past', reviewable: true });
    expect(repo.listed).toHaveLength(1);
    expect(now).toHaveBeenCalledTimes(1);
  });

  it('keeps the earlier zone of a week before a later timezone entry (AC-1)', async () => {
    const { useCase, userId } = setup({
      history: [
        ...history,
        { timeZone: 'Asia/Tokyo', effectiveFromWeek: '2026-06-01' },
      ],
    });

    await expect(useCase.execute({ userId, week: C })).resolves.toMatchObject({
      timeZone: 'UTC',
      weekEnd: '2026-03-22',
    });
    await expect(
      useCase.execute({ userId, week: '2026-06-01' }),
    ).resolves.toMatchObject({ timeZone: 'Asia/Tokyo', kind: 'future' });
  });

  it('runs in one read-only transaction and writes no history (AC-1)', async () => {
    const { useCase, userId, log, history: repo } = setup();

    await useCase.execute({ userId, week: C });

    expect(log).toEqual(['uow.begin', 'uow.commit']);
    expect(repo.listed).toHaveLength(1);
    expect(repo.inserts).toEqual([]);
  });

  it('rejects when the Workspace has no timezone entry (AC-6)', async () => {
    const { useCase, userId } = setup({ history: [] });

    await expect(useCase.execute({ userId, week: C })).rejects.toThrow(
      /no timezone entry/,
    );
  });

  it('rejects for a user without a Workspace (AC-4, ADR-011)', async () => {
    const { useCase } = setup();

    await expect(
      useCase.execute({ userId: 'stranger', week: C }),
    ).rejects.toBeInstanceOf(MembershipMissingError);
  });
});
