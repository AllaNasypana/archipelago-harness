import type { Clock } from '../../src/common/clock.js';
import { FakeClock } from './fake-clock.js';
import { ArchiveGoal } from '../../src/modules/goals/application/archive-goal.js';
import { CompleteGoal } from '../../src/modules/goals/application/complete-goal.js';
import { ReopenGoal } from '../../src/modules/goals/application/reopen-goal.js';
import { RestoreGoal } from '../../src/modules/goals/application/restore-goal.js';
import { CreateGoal } from '../../src/modules/goals/application/create-goal.js';
import { GoalReferences } from '../../src/modules/goals/application/goal-references.js';
import { GetGoal } from '../../src/modules/goals/application/get-goal.js';
import { UpdateGoalProgress } from '../../src/modules/goals/application/update-goal-progress.js';
import { UpdateGoal } from '../../src/modules/goals/application/update-goal.js';
import { ListGoalProgressEvents } from '../../src/modules/goals/application/list-goal-progress-events.js';
import { ListGoals } from '../../src/modules/goals/application/list-goals.js';
import { PrismaGoalRepository } from '../../src/modules/goals/infrastructure/prisma-goal-repository.js';
import { ProjectReferences } from '../../src/modules/projects/contracts/index.js';
import { PrismaTimeZoneHistoryRepository } from '../../src/modules/weeks/infrastructure/prisma-time-zone-history-repository.js';
import {
  WeekCalendar,
  WeekLock,
  WeekStatus,
} from '../../src/modules/weeks/contracts/index.js';
import { PrismaWeekRepository } from '../../src/modules/weeks/infrastructure/prisma-week-repository.js';
import { CallerWorkspace } from '../../src/modules/workspaces/application/caller-workspace.js';
import {
  compileProjectsTestModule,
  type ProjectsTestApp,
} from './projects-test-module.js';

export interface GoalsTestApp extends ProjectsTestApp {
  goals: PrismaGoalRepository;
  projectReferences: ProjectReferences;
  weekCalendar: WeekCalendar;
  weekStatus: WeekStatus;
  listGoalProgressEvents: ListGoalProgressEvents;
  goalReferences: GoalReferences;
  createGoal: CreateGoal;
  getGoal: GetGoal;
  listGoals: ListGoals;
  updateGoal: UpdateGoal;
  updateGoalProgress: UpdateGoalProgress;
  archiveGoal: ArchiveGoal;
  restoreGoal: RestoreGoal;
  completeGoal: CompleteGoal;
  reopenGoal: ReopenGoal;
}

/** The projects pieces of `compileProjectsTestModule` plus the real goals adapter, wired by hand. */
export async function compileGoalsTestModule(
  options: { clock?: Clock } = {},
): Promise<GoalsTestApp> {
  const clock = options.clock ?? new FakeClock();
  const app = await compileProjectsTestModule({ clock });
  const goals = new PrismaGoalRepository();
  const projectReferences = new ProjectReferences(app.projects);
  const weekCalendar = new WeekCalendar(
    clock,
    new PrismaTimeZoneHistoryRepository(),
  );
  const weekStatus = new WeekStatus(new PrismaWeekRepository());
  return {
    ...app,
    goals,
    projectReferences,
    weekCalendar,
    weekStatus,
    listGoalProgressEvents: new ListGoalProgressEvents(
      app.unitOfWork,
      new CallerWorkspace(app.workspaces),
      goals,
      weekCalendar,
      weekStatus,
    ),
    goalReferences: new GoalReferences(goals, projectReferences, weekCalendar),
    createGoal: new CreateGoal(
      app.unitOfWork,
      new CallerWorkspace(app.workspaces),
      projectReferences,
      goals,
      weekCalendar,
    ),
    getGoal: new GetGoal(
      app.unitOfWork,
      new CallerWorkspace(app.workspaces),
      goals,
      projectReferences,
      weekCalendar,
    ),
    listGoals: new ListGoals(
      app.unitOfWork,
      new CallerWorkspace(app.workspaces),
      goals,
      projectReferences,
    ),
    updateGoal: new UpdateGoal(
      app.unitOfWork,
      new CallerWorkspace(app.workspaces),
      goals,
      projectReferences,
      weekCalendar,
    ),
    updateGoalProgress: new UpdateGoalProgress(
      app.unitOfWork,
      new CallerWorkspace(app.workspaces),
      goals,
      projectReferences,
      weekCalendar,
      new WeekLock(new PrismaWeekRepository()),
      clock,
    ),
    archiveGoal: new ArchiveGoal(
      app.unitOfWork,
      new CallerWorkspace(app.workspaces),
      goals,
      projectReferences,
      clock,
    ),
    restoreGoal: new RestoreGoal(
      app.unitOfWork,
      new CallerWorkspace(app.workspaces),
      goals,
      projectReferences,
      clock,
    ),
    completeGoal: new CompleteGoal(
      app.unitOfWork,
      new CallerWorkspace(app.workspaces),
      goals,
      projectReferences,
      clock,
    ),
    reopenGoal: new ReopenGoal(
      app.unitOfWork,
      new CallerWorkspace(app.workspaces),
      goals,
      projectReferences,
      clock,
    ),
  };
}
