import {
  sundayAfter,
  weekReadSetup,
} from '../../../../test/support/week-use-case-fakes.js';
import { MembershipMissingError } from '../../workspaces/contracts/index.js';
import { GetWeekOfDate } from './get-week-of-date.js';

const setup = (...args: Parameters<typeof weekReadSetup>) => {
  const base = weekReadSetup(...args);
  return { ...base, useCase: new GetWeekOfDate(...base.collaborators) };
};
const history = [{ timeZone: 'Europe/Kyiv', effectiveFromWeek: '2026-03-16' }];

describe('GetWeekOfDate (AC-2, AC-6, D-04-17)', () => {
  it.each([
    ['a Monday', '2026-03-16', '2026-03-16', '2026-03-22'],
    ['a Sunday', '2026-03-22', '2026-03-16', '2026-03-22'],
    ['midweek', '2026-03-18', '2026-03-16', '2026-03-22'],
    ['a future date', '2031-07-09', '2031-07-07', '2031-07-13'],
    ['a date before the first entry', '2020-01-01', '2019-12-30', '2020-01-05'],
    ['a week across a month end', '2026-04-02', '2026-03-30', '2026-04-05'],
    ['the lowest date', '0001-01-01', '0001-01-01', '0001-01-07'],
    ['the highest accepted date', '9999-12-26', '9999-12-20', '9999-12-26'],
  ])(
    'answers the Monday and Sunday of %s (AC-2)',
    async (_name, date, weekStart, weekEnd) => {
      const { useCase, userId } = setup({ history });

      await expect(useCase.execute({ userId, date })).resolves.toEqual({
        weekStart,
        weekEnd,
      });
      expect(sundayAfter(weekStart)).toBe(weekEnd);
    },
  );

  it('answers exactly weekStart and weekEnd, without the zone (AC-2, C2)', async () => {
    const { useCase, userId } = setup({ history });

    const answer = await useCase.execute({ userId, date: '2026-03-18' });

    expect(Object.keys(answer).sort()).toEqual(['weekEnd', 'weekStart']);
  });

  it('does not depend on the clock (AC-2)', async () => {
    const { useCase, userId, clock } = setup({ history });
    const before = await useCase.execute({ userId, date: '2026-03-18' });

    clock.set(new Date('2030-01-01T00:00:00Z'));

    await expect(
      useCase.execute({ userId, date: '2026-03-18' }),
    ).resolves.toEqual(before);
  });

  it('reads the history of the caller Workspace in the same transaction, writing nothing (AC-5, AC-6)', async () => {
    const {
      useCase,
      userId,
      workspaceId,
      lookups,
      history: repo,
      log,
    } = setup({ history });

    await useCase.execute({ userId, date: '2026-03-18' });

    expect(log).toEqual(['uow.begin', 'uow.commit']);
    expect(repo.listed.map((entry) => entry.workspaceId)).toEqual([
      workspaceId,
    ]);
    expect(repo.listed[0]!.tx).toBe(lookups[0]!.tx);
    expect(repo.inserts).toEqual([]);
  });

  it('rejects when the Workspace has no timezone entry (AC-6, D-04-17)', async () => {
    const { useCase, userId } = setup({ history: [] });

    await expect(
      useCase.execute({ userId, date: '2026-03-18' }),
    ).rejects.toThrow('weeks: no timezone entry for the week');
  });

  it('rejects for a user without a Workspace (AC-5)', async () => {
    const { useCase } = setup({ history });

    await expect(
      useCase.execute({ userId: 'stranger', date: '2026-03-18' }),
    ).rejects.toBeInstanceOf(MembershipMissingError);
  });
});
