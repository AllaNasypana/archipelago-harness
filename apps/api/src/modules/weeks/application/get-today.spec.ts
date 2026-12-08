import {
  sundayAfter,
  weekReadSetup,
} from '../../../../test/support/week-use-case-fakes.js';
import { WEEK_VECTORS } from '../../../../test/support/week-vectors.js';
import { MembershipMissingError } from '../../workspaces/contracts/index.js';
import { GetToday } from './get-today.js';

const setup = (...args: Parameters<typeof weekReadSetup>) => {
  const base = weekReadSetup(...args);
  return { ...base, useCase: new GetToday(...base.collaborators) };
};
const utc = (effectiveFromWeek = '2000-01-03') => [
  { timeZone: 'UTC', effectiveFromWeek },
];

describe('GetToday (AC-1, AC-4, AC-6)', () => {
  it.each([
    [
      'midweek',
      '2026-03-18T12:00:00Z',
      '2026-03-18',
      '2026-03-16',
      '2026-03-22',
    ],
    [
      'a Monday',
      '2026-03-16T00:00:00Z',
      '2026-03-16',
      '2026-03-16',
      '2026-03-22',
    ],
    [
      'a Sunday',
      '2026-03-22T23:59:59.999Z',
      '2026-03-22',
      '2026-03-16',
      '2026-03-22',
    ],
    [
      'a month end',
      '2026-03-31T10:00:00Z',
      '2026-03-31',
      '2026-03-30',
      '2026-04-05',
    ],
  ])(
    'answers today, Monday and Sunday on %s (AC-1)',
    async (_name, now, today, weekStart, weekEnd) => {
      const { useCase, userId } = setup({
        now: new Date(now),
        history: utc(),
      });

      await expect(useCase.execute({ userId })).resolves.toEqual({
        today,
        weekStart,
        weekEnd,
      });
    },
  );

  it('answers exactly the three keys, no timeZone or state (AC-1, C2)', async () => {
    const { useCase, userId } = setup({ history: utc() });

    expect(Object.keys(await useCase.execute({ userId })).sort()).toEqual([
      'today',
      'weekEnd',
      'weekStart',
    ]);
  });

  it('resolves the Workspace by userId and reads its history in the same transaction (AC-1, AC-5)', async () => {
    const { useCase, userId, workspaceId, lookups, history, log } = setup({
      history: utc(),
    });

    await useCase.execute({ userId });

    expect(log).toEqual(['uow.begin', 'uow.commit']);
    expect(lookups.map((entry) => entry.userId)).toEqual([userId]);
    expect(history.listed.map((entry) => entry.workspaceId)).toEqual([
      workspaceId,
    ]);
    expect(history.listed[0]!.tx).toBe(lookups[0]!.tx);
    expect(history.inserts).toEqual([]);
  });

  it.each(WEEK_VECTORS)(
    'follows the zone $timeZone at $instant: today $today, week from $monday (AC-4)',
    async ({ timeZone, instant, monday, today }) => {
      const { useCase, userId } = setup({
        now: instant,
        history: [{ timeZone, effectiveFromWeek: monday }],
      });

      await expect(useCase.execute({ userId })).resolves.toEqual({
        today,
        weekStart: monday,
        weekEnd: sundayAfter(monday),
      });
    },
  );

  it('a Kyiv week across the March DST change still ends on Sunday 2026-03-29 (AC-4)', async () => {
    const { useCase, userId } = setup({
      now: new Date('2026-03-29T23:30:00+03:00'),
      history: [{ timeZone: 'Europe/Kyiv', effectiveFromWeek: '2026-03-23' }],
    });

    await expect(useCase.execute({ userId })).resolves.toEqual({
      today: '2026-03-29',
      weekStart: '2026-03-23',
      weekEnd: '2026-03-29',
    });
  });

  it('rejects when the Workspace has no timezone entry (AC-6)', async () => {
    const { useCase, userId } = setup({ history: [] });

    await expect(useCase.execute({ userId })).rejects.toThrow(
      'weeks: no timezone entry for the instant',
    );
  });

  it('rejects for a user without a Workspace (AC-5)', async () => {
    const { useCase } = setup({ history: utc() });

    await expect(
      useCase.execute({ userId: 'stranger' }),
    ).rejects.toBeInstanceOf(MembershipMissingError);
  });
});
