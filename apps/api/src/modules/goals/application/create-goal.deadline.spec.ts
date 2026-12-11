import { FakeClock } from '../../../../test/support/fake-clock.js';
import { PassThroughUnitOfWork } from '../../../../test/support/identity-fakes.js';
import { RecordingHistory } from '../../../../test/support/week-use-case-fakes.js';
import type { ProjectReferences } from '../../projects/contracts/index.js';
import { WeekCalendar } from '../../weeks/contracts/index.js';
import type { WorkspaceRepository } from '../../workspaces/application/workspace-repository.js';
import { CallerWorkspace } from '../../workspaces/contracts/index.js';
import { GoalDeadlineBeforeTodayError } from '../domain/errors.js';
import { CreateGoal } from './create-goal.js';
import type { GoalRepository } from './goal-repository.js';

const WORKSPACE_ID = 'ws-1';
const PROJECT_ID = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11';

function useCaseAt(options: {
  instant: string;
  timeZone: string;
  effectiveFromWeek: string;
}) {
  const clock = new FakeClock(new Date(options.instant));
  const goals = {
    create: (goal: { deadline: string | null }) =>
      Promise.resolve({ id: 'goal-1', deadline: goal.deadline }),
  } as unknown as GoalRepository;
  const workspaces = {
    findWorkspaceIdOf: () => Promise.resolve(WORKSPACE_ID),
  } as unknown as WorkspaceRepository;
  const projectReferences = {
    lockForNewChild: () => Promise.resolve({ archived: false }),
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
    useCase: new CreateGoal(
      new PassThroughUnitOfWork([]),
      new CallerWorkspace(workspaces),
      projectReferences,
      goals,
      new WeekCalendar(clock, history),
    ),
  };
}

const create = (deadline: string) => ({
  userId: 'user-1',
  projectId: PROJECT_ID,
  name: 'Run',
  description: null,
  priority: 'P2' as const,
  deadline,
});

// "Today" is the `weeks` one (ADR-014, ADR-006, ADR-017): one minute before and after local
// midnight, the day before today refused and today accepted (AC-6, D-04-18).
describe('CreateGoal Deadline follows the weeks "today" (AC-6)', () => {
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
      const next = new Date(`${localDate}T00:00:00Z`);
      next.setUTCDate(next.getUTCDate() + 1);
      const tomorrow = next.toISOString().slice(0, 10);
      const dayBefore = new Date(`${localDate}T00:00:00Z`);
      dayBefore.setUTCDate(dayBefore.getUTCDate() - 1);

      await expect(
        useCase.execute(create(dayBefore.toISOString().slice(0, 10))),
      ).rejects.toBeInstanceOf(GoalDeadlineBeforeTodayError);
      await expect(useCase.execute(create(localDate))).resolves.toBeDefined();

      clock.set(new Date(after));

      await expect(useCase.execute(create(localDate))).rejects.toBeInstanceOf(
        GoalDeadlineBeforeTodayError,
      );
      await expect(useCase.execute(create(tomorrow))).resolves.toBeDefined();
    },
  );

  it('does not use UTC midnight: Tokyo 2026-03-16 08:00 JST is still 2026-03-15 UTC, yet 2026-03-15 is refused and 2026-03-16 accepted (AC-6)', async () => {
    const { useCase } = useCaseAt({
      instant: '2026-03-16T08:00:00+09:00',
      timeZone: 'Asia/Tokyo',
      effectiveFromWeek: '2026-03-09',
    });

    await expect(useCase.execute(create('2026-03-15'))).rejects.toBeInstanceOf(
      GoalDeadlineBeforeTodayError,
    );
    await expect(useCase.execute(create('2026-03-16'))).resolves.toBeDefined();
  });
});
