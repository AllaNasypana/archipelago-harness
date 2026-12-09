import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { GoalReferences } from '../../goals/contracts/index.js';
import type { WeekCalendar } from '../../weeks/contracts/index.js';
import { resolveContributionFilter } from './contribution-filter.js';

const P1 = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c01';
const G1 = '1c2d3e4f-8a6f-4c52-9b1a-2f7f2d0a1c01';
const G2 = '1c2d3e4f-8a6f-4c52-9b1a-2f7f2d0a1c02';
const G3 = '1c2d3e4f-8a6f-4c52-9b1a-2f7f2d0a1c03';
const WEEK = { weekStart: '2026-03-16', weekEnd: '2026-03-22' };
const tx = {} as TransactionContext;
const caller = { userId: 'user-1', workspaceId: 'ws-9' };

function setup(projectGoalIds: string[] = []) {
  const weekCalls: string[] = [];
  const idsCalls: unknown[] = [];
  const goals = {
    idsOfProject: (ref: unknown) => {
      idsCalls.push(ref);
      return Promise.resolve(projectGoalIds);
    },
  } as unknown as GoalReferences;
  const calendar = {
    currentWeek: (workspaceId: string) => {
      weekCalls.push(workspaceId);
      return Promise.resolve(WEEK);
    },
  } as unknown as WeekCalendar;
  const resolve = (
    input: Partial<{
      from: string | null;
      to: string | null;
      projectId: string | null;
      goalId: string | null;
    }> = {},
  ) =>
    resolveContributionFilter(
      { goals, calendar },
      {
        workspaceId: 'ws-9',
        caller,
        tx,
        from: null,
        to: null,
        projectId: null,
        goalId: null,
        ...input,
      },
    );
  return { resolve, weekCalls, idsCalls };
}

describe('resolveContributionFilter range (US-04-06-api AC-1)', () => {
  it('uses the current week of the Workspace when neither date is given (AC-1)', async () => {
    const { resolve, weekCalls } = setup();

    expect(await resolve()).toEqual({
      from: WEEK.weekStart,
      to: WEEK.weekEnd,
      goalIds: null,
    });
    expect(weekCalls).toEqual(['ws-9']);
  });

  it.each([
    ['to alone', { from: null, to: '2026-02-01' }],
    ['from alone', { from: '2026-01-01', to: null }],
    ['both', { from: '2026-01-01', to: '2026-02-01' }],
  ])('keeps the dates and skips the calendar: %s (AC-1)', async (_n, range) => {
    const { resolve, weekCalls } = setup();

    expect(await resolve(range)).toEqual({ ...range, goalIds: null });
    expect(weekCalls).toEqual([]);
  });
});

describe('resolveContributionFilter Goals (US-04-06-api AC-1, AC-4, D-04-06)', () => {
  it('reads no Project when neither id is given (AC-1)', async () => {
    const { resolve, idsCalls } = setup();

    expect((await resolve()).goalIds).toBeNull();
    expect(idsCalls).toEqual([]);
  });

  it('answers the Project Goals with the caller for projectId only (AC-1)', async () => {
    const { resolve, idsCalls } = setup([G1, G2]);

    expect((await resolve({ projectId: P1 })).goalIds).toEqual([G1, G2]);
    expect(idsCalls).toEqual([{ projectId: P1, caller }]);
  });

  it('answers [goalId] for goalId only, without reading a Project (AC-1)', async () => {
    const { resolve, idsCalls } = setup();

    expect((await resolve({ goalId: G3 })).goalIds).toEqual([G3]);
    expect(idsCalls).toEqual([]);
  });

  it('narrows to the Goal when it is in the Project (AC-1)', async () => {
    const { resolve } = setup([G1, G2]);

    expect((await resolve({ projectId: P1, goalId: G2 })).goalIds).toEqual([
      G2,
    ]);
  });

  it('answers [] when the Goal is not in the Project, plain AND (AC-4)', async () => {
    const { resolve } = setup([G1]);

    expect((await resolve({ projectId: P1, goalId: G3 })).goalIds).toEqual([]);
  });
});
