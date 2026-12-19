import { FakeClock } from '../../../../test/support/fake-clock.js';
import {
  PassThroughUnitOfWork,
  type CallLog,
} from '../../../../test/support/identity-fakes.js';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { ProjectReferences } from '../../projects/contracts/index.js';
import { WeekCalendar } from '../../weeks/contracts/index.js';
import type { WorkspaceRepository } from '../../workspaces/application/workspace-repository.js';
import { CallerWorkspace } from '../../workspaces/contracts/index.js';
import { GetGoal } from './get-goal.js';
import { GoalRepository, type GoalView } from './goal-repository.js';

type History = ConstructorParameters<typeof WeekCalendar>[1];

const WORKSPACE_ID = 'ws-1';
const GOAL_ID = '1c2d3e4f-8a6f-4c52-9b1a-2f7f2d0a1c22';
const PROJECT_ID = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11';

const history = (timeZone: string, effectiveFromWeek: string): History => ({
  insert: () => Promise.resolve(),
  listOf: () => Promise.resolve([{ timeZone, effectiveFromWeek }]),
});

const goal = (deadline: string): GoalView => ({
  id: GOAL_ID,
  projectId: PROJECT_ID,
  name: 'Run',
  description: null,
  priority: 'P2',
  status: 'active',
  archived: false,
  archivedWithProject: false,
  progress: 0,
  deadline,
  version: 1,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
});

function useCaseAt(options: {
  instant: string;
  timeZone: string;
  effectiveFromWeek: string;
  deadline: string;
}) {
  const clock = new FakeClock(new Date(options.instant));
  const log: CallLog = [];
  const goals = {
    findById: () =>
      Promise.resolve({
        workspaceId: WORKSPACE_ID,
        goal: goal(options.deadline),
      }),
  } as unknown as GoalRepository;
  const workspaces = {
    findWorkspaceIdOf: (_userId: string, _tx: TransactionContext) =>
      Promise.resolve(WORKSPACE_ID),
  } as unknown as WorkspaceRepository;
  const projectReferences = {
    summaryOf: () =>
      Promise.resolve({ id: PROJECT_ID, name: 'Health', archived: false }),
  } as unknown as ProjectReferences;
  return {
    clock,
    useCase: new GetGoal(
      new PassThroughUnitOfWork(log),
      new CallerWorkspace(workspaces),
      goals,
      projectReferences,
      new WeekCalendar(
        clock,
        history(options.timeZone, options.effectiveFromWeek),
      ),
    ),
  };
}

const command = { userId: 'user-1', goalId: GOAL_ID };

// "Today" is the one of the `weeks` contract (ADR-014, ADR-006, ADR-017): one minute before
// and after local midnight, a Deadline of the local date before midnight.
describe('GetGoal overdue follows the weeks "today" (AC-4)', () => {
  it.each([
    [
      'Asia/Tokyo (east of UTC)',
      'Asia/Tokyo',
      '2026-03-09',
      '2026-03-15',
      '2026-03-15T23:59:00+09:00',
      '2026-03-16T00:01:00+09:00',
    ],
    [
      'America/New_York (west of UTC)',
      'America/New_York',
      '2026-03-09',
      '2026-03-15',
      '2026-03-15T23:59:00-04:00',
      '2026-03-16T00:01:00-04:00',
    ],
    [
      'Europe/Kyiv across the 2026-03-29 DST change',
      'Europe/Kyiv',
      '2026-03-23',
      '2026-03-29',
      '2026-03-29T23:59:00+03:00',
      '2026-03-30T00:01:00+03:00',
    ],
    [
      'Europe/Kyiv across the 2026-10-25 DST change',
      'Europe/Kyiv',
      '2026-10-19',
      '2026-10-25',
      '2026-10-25T23:59:00+02:00',
      '2026-10-26T00:01:00+02:00',
    ],
  ])(
    'in %s is not overdue one minute before local midnight and overdue one minute after',
    async (_label, timeZone, effectiveFromWeek, deadline, before, after) => {
      const { clock, useCase } = useCaseAt({
        instant: before,
        timeZone,
        effectiveFromWeek,
        deadline,
      });

      await expect(useCase.execute(command)).resolves.toMatchObject({
        overdue: false,
      });

      clock.set(new Date(after));

      await expect(useCase.execute(command)).resolves.toMatchObject({
        overdue: true,
      });
    },
  );

  it('does not use UTC midnight: Tokyo 2026-03-16 08:00 JST is still 2026-03-15 UTC but already after the Deadline of 2026-03-15 (AC-4)', async () => {
    const { useCase } = useCaseAt({
      instant: '2026-03-16T08:00:00+09:00',
      timeZone: 'Asia/Tokyo',
      effectiveFromWeek: '2026-03-09',
      deadline: '2026-03-15',
    });

    await expect(useCase.execute(command)).resolves.toMatchObject({
      overdue: true,
    });
  });
});
