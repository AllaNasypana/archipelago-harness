import type { Clock } from '../../src/common/clock.js';
import { CreateGoal } from '../../src/modules/goals/application/create-goal.js';
import { PrismaGoalRepository } from '../../src/modules/goals/infrastructure/prisma-goal-repository.js';
import { ProjectReferences } from '../../src/modules/projects/contracts/index.js';
import { CallerWorkspace } from '../../src/modules/workspaces/application/caller-workspace.js';
import {
  compileProjectsTestModule,
  type ProjectsTestApp,
} from './projects-test-module.js';

export interface GoalsTestApp extends ProjectsTestApp {
  goals: PrismaGoalRepository;
  projectReferences: ProjectReferences;
  createGoal: CreateGoal;
}

/** The projects pieces of `compileProjectsTestModule` plus the real goals adapter, wired by hand. */
export async function compileGoalsTestModule(
  options: { clock?: Clock } = {},
): Promise<GoalsTestApp> {
  const app = await compileProjectsTestModule(options);
  const goals = new PrismaGoalRepository();
  const projectReferences = new ProjectReferences(app.projects);
  return {
    ...app,
    goals,
    projectReferences,
    createGoal: new CreateGoal(
      app.unitOfWork,
      new CallerWorkspace(app.workspaces),
      projectReferences,
      goals,
    ),
  };
}
