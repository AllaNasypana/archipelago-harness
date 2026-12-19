import { FakeClock } from '../../../../test/support/fake-clock.js';
import {
  goalRowsOf,
  goalTransitionsOf,
  insertGoal,
  insertGoalTransition,
} from '../../../../test/support/goal-fixtures.js';
import {
  compileGoalsTestModule,
  type GoalsTestApp,
} from '../../../../test/support/goals-test-module.js';
import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from '../../../../test/support/identity-fixtures.js';
import {
  createUserWithWorkspace,
  insertProject,
} from '../../../../test/support/project-fixtures.js';
import { weekRowsOf } from '../../../../test/support/week-fixtures.js';
import { planRowsOf } from '../../../../test/support/weekly-plan-fixtures.js';
import { CallerWorkspace } from '../../workspaces/application/caller-workspace.js';
import {
  WorkspaceAccessDeniedError,
  WorkspaceResourceNotFoundError,
} from '../../workspaces/contracts/index.js';
import { PrismaWeeklyPlanRepository } from '../infrastructure/prisma-weekly-plan-repository.js';
import { AffectedWeeks } from './affected-weeks.js';
import { GetGoalArchiveImpact } from './get-goal-archive-impact.js';
import { GetGoalCompletionImpact } from './get-goal-completion-impact.js';
import { GetProjectArchiveImpact } from './get-project-archive-impact.js';
import { PlanningRange } from './planning-range.js';

const NOW = new Date('2026-03-18T12:00:00.000Z');
const UNKNOWN_ID = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c99';
const week = (weekStart: string, weekEnd: string) => ({ weekStart, weekEnd });
const W = {
  past: week('2026-03-09', '2026-03-15'),
  current: week('2026-03-16', '2026-03-22'),
  second: week('2026-03-23', '2026-03-29'),
  third: week('2026-03-30', '2026-04-05'),
  fifth: week('2026-04-13', '2026-04-19'),
  beyond: week('2026-04-20', '2026-04-26'),
};

describe('Archive and completion impact (int, US-06-21-api AC-1..AC-4)', () => {
  let app: GoalsTestApp;
  let projectImpact: GetProjectArchiveImpact;
  let goalImpact: GetGoalArchiveImpact;
  let completionImpact: GetGoalCompletionImpact;
  const plans = new PrismaWeeklyPlanRepository();

  beforeEach(async () => {
    const clock = new FakeClock(NOW);
    app = await compileGoalsTestModule({ clock });
    const callerWorkspace = new CallerWorkspace(app.workspaces);
    const affected = new AffectedWeeks(
      app.weekCalendar,
      app.goalReferences,
      plans,
      new PlanningRange(app.weekCalendar),
    );
    projectImpact = new GetProjectArchiveImpact(
      app.unitOfWork,
      callerWorkspace,
      app.goalReferences,
      affected,
    );
    goalImpact = new GetGoalArchiveImpact(
      app.unitOfWork,
      callerWorkspace,
      app.goalReferences,
      affected,
    );
    completionImpact = new GetGoalCompletionImpact(
      app.unitOfWork,
      callerWorkspace,
      app.goalReferences,
      affected,
      clock,
    );
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  async function seed(options: { projectArchived?: boolean } = {}) {
    const user = await createUserWithWorkspace();
    const projectId = await insertProject({
      workspaceId: user.workspaceId,
      name: 'Health',
      nameKey: 'health',
      priority: 1,
      archived: options.projectArchived,
    });
    const goal = (
      name: string,
      own: Partial<Parameters<typeof insertGoal>[0]> = {},
    ) =>
      insertGoal({
        workspaceId: user.workspaceId,
        projectId,
        name,
        nameKey: name.toLowerCase(),
        priority: 2,
        ...own,
      });
    const completedAt = (goalId: string, at: string) =>
      insertGoalTransition({
        goalId,
        workspaceId: user.workspaceId,
        kind: 'completed',
        occurredAt: new Date(at),
      });
    const plan = (weekStart: { weekStart: string }, goalIds: string[]) =>
      app.unitOfWork.run((tx) =>
        plans.createFirst(
          {
            workspaceId: user.workspaceId,
            weekStart: weekStart.weekStart,
            confirmedAt: NOW,
            goals: goalIds.map((goalId) => ({ goalId, plannedAttention: 10 })),
          },
          tx,
        ),
      );
    return { ...user, projectId, goal, completedAt, plan };
  }

  type Seeded = Awaited<ReturnType<typeof seed>>;

  async function stateOf(seeded: Seeded) {
    return {
      plans: await planRowsOf(seeded.workspaceId),
      weeks: await weekRowsOf(seeded.workspaceId),
      goals: await goalRowsOf(seeded.projectId),
      project: (
        await db().query(
          'SELECT archived_at, version FROM app.projects WHERE id = $1',
          [seeded.projectId],
        )
      ).rows,
    };
  }

  describe('GetProjectArchiveImpact', () => {
    it('counts every Goal not archived, names the weeks of the Goals that turn inactive and leaves the week of a Goal completed in it and the weeks outside the range out (AC-1, AC-4, D-06-30)', async () => {
      const s = await seed();
      const active = await s.goal('Run');
      const doneThisWeek = await s.goal('Swim', {
        status: 'completed',
        progress: 100,
      });
      const doneBefore = await s.goal('Read', {
        status: 'completed',
        progress: 100,
      });
      await s.goal('Cook');
      await s.goal('Old', { archived: true });
      await s.completedAt(doneThisWeek, '2026-03-17T10:00:00.000Z');
      await s.completedAt(doneBefore, '2026-03-10T10:00:00.000Z');
      await s.plan(W.past, [active]);
      await s.plan(W.current, [doneThisWeek]);
      await s.plan(W.second, [doneBefore]);
      await s.plan(W.third, [active]);
      await s.plan(W.beyond, [active]);

      const read = await projectImpact.execute({
        userId: s.id,
        projectId: s.projectId,
      });

      expect(read).toEqual({ goalCount: 4, weeks: [W.second, W.third] });
    });

    it('names the current week for an Active Goal in it and the last plannable week (AC-1, AC-4)', async () => {
      const s = await seed();
      const active = await s.goal('Run');
      await s.plan(W.current, [active]);
      await s.plan(W.fifth, [active]);

      const read = await projectImpact.execute({
        userId: s.id,
        projectId: s.projectId,
      });

      expect(read).toEqual({ goalCount: 1, weeks: [W.current, W.fifth] });
    });

    it('answers 0 and no week for an archived Project and for a Project with no Goal (AC-4)', async () => {
      const archived = await seed({ projectArchived: true });
      const goal = await archived.goal('Run');
      await archived.plan(W.current, [goal]);
      const empty = await seed();

      await expect(
        projectImpact.execute({
          userId: archived.id,
          projectId: archived.projectId,
        }),
      ).resolves.toEqual({ goalCount: 0, weeks: [] });
      await expect(
        projectImpact.execute({ userId: empty.id, projectId: empty.projectId }),
      ).resolves.toEqual({ goalCount: 0, weeks: [] });
    });

    it('answers 404 for an unknown Project and 403 for another Workspace (AC-5)', async () => {
      const mine = await seed();
      const foreign = await seed();

      await expect(
        projectImpact.execute({ userId: mine.id, projectId: UNKNOWN_ID }),
      ).rejects.toBeInstanceOf(WorkspaceResourceNotFoundError);
      await expect(
        projectImpact.execute({
          userId: mine.id,
          projectId: foreign.projectId,
        }),
      ).rejects.toBeInstanceOf(WorkspaceAccessDeniedError);
    });

    it('writes nothing: plans, weeks, Goals, transitions and the Project are as they were (AC-4)', async () => {
      const s = await seed();
      const active = await s.goal('Run');
      await s.plan(W.current, [active]);
      const before = await stateOf(s);
      const transitionsBefore = await goalTransitionsOf(active);

      await projectImpact.execute({ userId: s.id, projectId: s.projectId });

      expect(await stateOf(s)).toEqual(before);
      expect(await goalTransitionsOf(active)).toEqual(transitionsBefore);
    });
  });

  describe('GetGoalArchiveImpact', () => {
    it('names every current or future week that holds an Active Goal, ascending, and no past or later week (AC-2, AC-4)', async () => {
      const s = await seed();
      const active = await s.goal('Run');
      await s.plan(W.past, [active]);
      await s.plan(W.third, [active]);
      await s.plan(W.current, [active]);
      await s.plan(W.beyond, [active]);

      await expect(
        goalImpact.execute({ userId: s.id, goalId: active }),
      ).resolves.toEqual({ weeks: [W.current, W.third] });
    });

    it('names the week of a Goal completed before it, which already was a cause there (AC-2, D-06-31)', async () => {
      const s = await seed();
      const done = await s.goal('Read', { status: 'completed', progress: 100 });
      await s.completedAt(done, '2026-03-10T10:00:00.000Z');
      await s.plan(W.current, [done]);

      await expect(
        goalImpact.execute({ userId: s.id, goalId: done }),
      ).resolves.toEqual({ weeks: [W.current] });
    });

    it('does not name the week of its completion while that completion stands (AC-2)', async () => {
      const s = await seed();
      const done = await s.goal('Swim', { status: 'completed', progress: 100 });
      await s.completedAt(done, '2026-03-17T10:00:00.000Z');
      await s.plan(W.current, [done]);
      await s.plan(W.second, [done]);

      await expect(
        goalImpact.execute({ userId: s.id, goalId: done }),
      ).resolves.toEqual({ weeks: [W.second] });
    });

    it('names the week of a Goal reopened since its completion there (AC-2, D-06-30)', async () => {
      const s = await seed();
      const reopened = await s.goal('Swim');
      await s.completedAt(reopened, '2026-03-17T10:00:00.000Z');
      await insertGoalTransition({
        goalId: reopened,
        workspaceId: s.workspaceId,
        kind: 'reopened',
        occurredAt: new Date('2026-03-18T08:00:00.000Z'),
      });
      await s.plan(W.current, [reopened]);

      await expect(
        goalImpact.execute({ userId: s.id, goalId: reopened }),
      ).resolves.toEqual({ weeks: [W.current] });
    });

    it('answers no week for a Goal in no plan, also one of an archived Project (AC-4)', async () => {
      const s = await seed({ projectArchived: true });
      const goal = await s.goal('Run');

      await expect(
        goalImpact.execute({ userId: s.id, goalId: goal }),
      ).resolves.toEqual({ weeks: [] });
    });

    it('answers 404 for an unknown Goal and 403 for another Workspace (AC-5)', async () => {
      const mine = await seed();
      const foreign = await seed();
      const theirs = await foreign.goal('Run');

      await expect(
        goalImpact.execute({ userId: mine.id, goalId: UNKNOWN_ID }),
      ).rejects.toBeInstanceOf(WorkspaceResourceNotFoundError);
      await expect(
        goalImpact.execute({ userId: mine.id, goalId: theirs }),
      ).rejects.toBeInstanceOf(WorkspaceAccessDeniedError);
    });

    it('writes nothing (AC-4)', async () => {
      const s = await seed();
      const active = await s.goal('Run');
      await s.plan(W.current, [active]);
      const before = await stateOf(s);

      await goalImpact.execute({ userId: s.id, goalId: active });

      expect(await stateOf(s)).toEqual(before);
      expect(await goalTransitionsOf(active)).toEqual([]);
    });
  });

  describe('GetGoalCompletionImpact', () => {
    it('names only the future weeks of an Active Goal, the current week exempt, and says it stays in the current week (AC-3)', async () => {
      const s = await seed();
      const active = await s.goal('Run');
      await s.plan(W.current, [active]);
      await s.plan(W.third, [active]);
      await s.plan(W.past, [active]);
      await s.plan(W.beyond, [active]);

      await expect(
        completionImpact.execute({ userId: s.id, goalId: active }),
      ).resolves.toEqual({ weeks: [W.third], staysInCurrentWeek: true });
    });

    it('says false when no plan of the current week holds the Goal (AC-3)', async () => {
      const s = await seed();
      const active = await s.goal('Run');
      await s.plan(W.third, [active]);

      await expect(
        completionImpact.execute({ userId: s.id, goalId: active }),
      ).resolves.toEqual({ weeks: [W.third], staysInCurrentWeek: false });
    });

    it('names the current week too for a Goal already Completed before it (AC-3, A1)', async () => {
      const s = await seed();
      const done = await s.goal('Read', { status: 'completed', progress: 100 });
      await s.completedAt(done, '2026-03-10T10:00:00.000Z');
      await s.plan(W.current, [done]);
      await s.plan(W.third, [done]);

      await expect(
        completionImpact.execute({ userId: s.id, goalId: done }),
      ).resolves.toEqual({
        weeks: [W.current, W.third],
        staysInCurrentWeek: true,
      });
    });

    it('names the current week for a Goal Completed with no transition (AC-3, A1, C1)', async () => {
      const s = await seed();
      const done = await s.goal('Read', { status: 'completed', progress: 100 });
      await s.plan(W.current, [done]);

      await expect(
        completionImpact.execute({ userId: s.id, goalId: done }),
      ).resolves.toEqual({ weeks: [W.current], staysInCurrentWeek: true });
    });

    it('does not name the current week for a Goal Completed in it (AC-3, A1)', async () => {
      const s = await seed();
      const done = await s.goal('Swim', { status: 'completed', progress: 100 });
      await s.completedAt(done, '2026-03-17T10:00:00.000Z');
      await s.plan(W.current, [done]);
      await s.plan(W.third, [done]);

      await expect(
        completionImpact.execute({ userId: s.id, goalId: done }),
      ).resolves.toEqual({ weeks: [W.third], staysInCurrentWeek: true });
    });

    it('answers no week and false for a Goal in no plan (AC-4)', async () => {
      const s = await seed();
      const active = await s.goal('Run');

      await expect(
        completionImpact.execute({ userId: s.id, goalId: active }),
      ).resolves.toEqual({ weeks: [], staysInCurrentWeek: false });
    });

    it('answers 404 for an unknown Goal and 403 for another Workspace (AC-5)', async () => {
      const mine = await seed();
      const foreign = await seed();
      const theirs = await foreign.goal('Run');

      await expect(
        completionImpact.execute({ userId: mine.id, goalId: UNKNOWN_ID }),
      ).rejects.toBeInstanceOf(WorkspaceResourceNotFoundError);
      await expect(
        completionImpact.execute({ userId: mine.id, goalId: theirs }),
      ).rejects.toBeInstanceOf(WorkspaceAccessDeniedError);
    });

    it('writes nothing: the Goal stays Active with no transition (AC-4)', async () => {
      const s = await seed();
      const active = await s.goal('Run');
      await s.plan(W.third, [active]);
      const before = await stateOf(s);

      await completionImpact.execute({ userId: s.id, goalId: active });

      expect(await stateOf(s)).toEqual(before);
      expect(await goalTransitionsOf(active)).toEqual([]);
    });
  });
});
