import type { Clock } from '../../src/common/clock.js';
import { FakeClock } from './fake-clock.js';
import { ArchiveProject } from '../../src/workflows/project-archiving/archive-project.js';
import { RestoreProject } from '../../src/workflows/project-archiving/restore-project.js';
import { GoalArchiving } from '../../src/modules/goals/application/goal-archiving.js';
import { ProjectLifecycle } from '../../src/modules/projects/application/project-lifecycle.js';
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
  /** The Project contract half of Archive / Restore Project (also exposed for failure tests). */
  projectLifecycle: ProjectLifecycle;
  /** The one `GoalArchiving` the workflow uses: a test replaces a method to gate or fail it. */
  goalArchiving: GoalArchiving;
  archiveProject: ArchiveProject;
  restoreProject: RestoreProject;
}

/**
 * The projects pieces of `compileProjectsTestModule`, the real goals adapter and the Project
 * archiving workflow, wired by hand.
 */
export async function compileGoalsTestModule(
  options: { clock?: Clock } = {},
): Promise<GoalsTestApp> {
  const clock = options.clock ?? new FakeClock();
  const app = await compileProjectsTestModule();
  const goals = new PrismaGoalRepository();
  const projectReferences = new ProjectReferences(app.projects);
  const weekCalendar = new WeekCalendar(
    clock,
    new PrismaTimeZoneHistoryRepository(),
  );
  const weekStatus = new WeekStatus(new PrismaWeekRepository());
  const projectLifecycle = new ProjectLifecycle(app.projects, clock);
  const goalArchiving = new GoalArchiving(goals);
  return {
    ...app,
    goals,
    projectLifecycle,
    goalArchiving,
    archiveProject: new ArchiveProject(
      app.unitOfWork,
      new CallerWorkspace(app.workspaces),
      projectLifecycle,
      goalArchiving,
    ),
    restoreProject: new RestoreProject(
      app.unitOfWork,
      new CallerWorkspace(app.workspaces),
      projectLifecycle,
      goalArchiving,
    ),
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
