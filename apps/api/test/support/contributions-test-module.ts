import type { Clock } from '../../src/common/clock.js';
import { ContributionGate } from '../../src/modules/contributions/application/contribution-gate.js';
import { CreateContribution } from '../../src/modules/contributions/application/create-contribution.js';
import { PrismaContributionRepository } from '../../src/modules/contributions/infrastructure/prisma-contribution-repository.js';
import { WeekLock } from '../../src/modules/weeks/contracts/index.js';
import { PrismaWeekRepository } from '../../src/modules/weeks/infrastructure/prisma-week-repository.js';
import { CallerWorkspace } from '../../src/modules/workspaces/application/caller-workspace.js';
import {
  compileGoalsTestModule,
  type GoalsTestApp,
} from './goals-test-module.js';

export interface ContributionsTestApp extends GoalsTestApp {
  weekLock: WeekLock;
  contributions: PrismaContributionRepository;
  contributionGate: ContributionGate;
  createContribution: CreateContribution;
}

/** The goals pieces of `compileGoalsTestModule` plus the weeks lock and the contributions pieces, wired by hand. */
export async function compileContributionsTestModule(
  options: { clock?: Clock } = {},
): Promise<ContributionsTestApp> {
  const app = await compileGoalsTestModule(options);
  const weekLock = new WeekLock(new PrismaWeekRepository());
  const contributions = new PrismaContributionRepository();
  const contributionGate = new ContributionGate(
    app.weekCalendar,
    weekLock,
    app.goalReferences,
  );
  return {
    ...app,
    weekLock,
    contributions,
    contributionGate,
    createContribution: new CreateContribution(
      app.unitOfWork,
      new CallerWorkspace(app.workspaces),
      contributionGate,
      contributions,
      app.goalReferences,
    ),
  };
}
