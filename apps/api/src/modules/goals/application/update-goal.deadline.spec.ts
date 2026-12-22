import { FakeClock } from '../../../../test/support/fake-clock.js';
import { PassThroughUnitOfWork } from '../../../../test/support/identity-fakes.js';
import { RecordingHistory } from '../../../../test/support/week-use-case-fakes.js';
import type { ProjectReferences } from '../../projects/contracts/index.js';
import { WeekCalendar } from '../../weeks/contracts/index.js';
import type { WorkspaceRepository } from '../../workspaces/application/workspace-repository.js';
import { CallerWorkspace } from '../../workspaces/contracts/index.js';
import { GoalDeadlineBeforeTodayError } from '../domain/errors.js';
import type { GoalRepository, GoalView } from './goal-repository.js';
import { UpdateGoal } from './update-goal.js';

const WORKSPACE_ID = 'ws-1';
const GOAL_ID = '1c2d3e4f-8a6f-4c52-9b1a-2f7f2d0a1c22';
const PROJECT_ID = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11';

const stored: GoalView = {
  id: GOAL_ID,
  projectId: PROJECT_ID,
  name: 'Run',
  description: null,
  priority: 'P2',
  status: 'active',
  archived: false,
  archivedWithProject: false,
  progress: 0,
  deadline: null,
  version: 1,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
};

function useCaseAt(options: {
  instant: string;
  timeZone: string;
  effectiveFromWeek: string;
}) {
  const clock = new FakeClock(new Date(options.instant));
  const goals = {
    findById: () =>
      Promise.resolve({ workspaceId: WORKSPACE_ID, goal: stored }),
    update: (fields: { deadline: string | null }) =>
      Promise.resolve({ ...stored, deadline: fields.deadline, version: 2 }),
  } as unknown as GoalRepository;
  const workspaces = {
    findWorkspaceIdOf: () => Promise.resolve(WORKSPACE_ID),
  } as unknown as WorkspaceRepository;
  const projectReferences = {
    lockOfChild: () => Promise.resolve({ archived: false }),
    summaryOf: () =>
      Promise.resolve({ id: PROJECT_ID, name: 'Health', archived: false }),
  } as unknown as ProjectReferences;
  const history = new RecordingHistory({
    [WORKSPACE_ID]: [
      {
        timeZone: options.timeZone,
        effectiveFromWeek: options.effectiveFromWeek,
      },
    ],
  });
  return {
    clock,
    useCase: new UpdateGoal(
      new PassThroughUnitOfWork([]),
      new CallerWorkspace(workspaces),
      goals,
      projectReferences,
      new WeekCalendar(clock, history),
    ),
  };
}

const update = (deadline: string) => ({
  userId: 'user-1',
  goalId: GOAL_ID,
  name: 'Run',
  description: null,
  priority: 'P2' as const,
  deadline,
  version: 1,
});

const shift = (date: string, days: number) => {
  const moved = new Date(`${date}T00:00:00Z`);
  moved.setUTCDate(moved.getUTCDate() + days);
  return moved.toISOString().slice(0, 10);
};

// "Today" is the `weeks` one (ADR-014, ADR-006, ADR-017): one minute before and after local
// midnight, the day before today refused and today accepted (AC-6, D-04-18). Stored: none.
describe('UpdateGoal Deadline follows the weeks "today" (AC-6)', () => {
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
    'in %s accepts the local date one minute before midnight and refuses it one minute after',
    async (_label, timeZone, effectiveFromWeek, localDate, before, after) => {
      const { clock, useCase } = useCaseAt({
        instant: before,
        timeZone,
        effectiveFromWeek,
      });

      await expect(
        useCase.execute(update(shift(localDate, -1))),
      ).rejects.toBeInstanceOf(GoalDeadlineBeforeTodayError);
      await expect(useCase.execute(update(localDate))).resolves.toBeDefined();

      clock.set(new Date(after));

      await expect(useCase.execute(update(localDate))).rejects.toBeInstanceOf(
        GoalDeadlineBeforeTodayError,
      );
      await expect(
        useCase.execute(update(shift(localDate, 1))),
      ).resolves.toBeDefined();
    },
  );

  it('does not use UTC midnight: Tokyo 2026-03-16 08:00 JST is still 2026-03-15 UTC, yet 2026-03-15 is refused and 2026-03-16 accepted (AC-6)', async () => {
    const { useCase } = useCaseAt({
      instant: '2026-03-16T08:00:00+09:00',
      timeZone: 'Asia/Tokyo',
      effectiveFromWeek: '2026-03-09',
    });

    await expect(useCase.execute(update('2026-03-15'))).rejects.toBeInstanceOf(
      GoalDeadlineBeforeTodayError,
    );
    await expect(useCase.execute(update('2026-03-16'))).resolves.toBeDefined();
  });
});
