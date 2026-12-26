import type { Clock } from '../../src/common/clock.js';
import { WeekAttention } from '../../src/modules/analytics/application/week-attention.js';
import { GetWeekAnswers } from '../../src/modules/reflections/application/get-week-answers.js';
import { GetWeekReview } from '../../src/modules/reflections/application/get-week-review.js';
import { ReviewableWeek } from '../../src/modules/reflections/application/reviewable-week.js';
import { SaveWeekAnswers } from '../../src/modules/reflections/application/save-week-answers.js';
import { WeekConfirmation } from '../../src/modules/reflections/application/week-confirmation.js';
import { WeekReview } from '../../src/modules/reflections/application/week-review.js';
import { PrismaKeptGoalsRepository } from '../../src/modules/reflections/infrastructure/prisma-kept-goals-repository.js';
import { PrismaReflectionAnswersRepository } from '../../src/modules/reflections/infrastructure/prisma-reflection-answers-repository.js';
import { WeekFinalization } from '../../src/modules/weeks/application/week-finalization.js';
import {
  WeekCalendar,
  WeekLock,
  WeekStatus,
} from '../../src/modules/weeks/contracts/index.js';
import { PrismaTimeZoneHistoryRepository } from '../../src/modules/weeks/infrastructure/prisma-time-zone-history-repository.js';
import { PrismaWeekRepository } from '../../src/modules/weeks/infrastructure/prisma-week-repository.js';
import { CallerWorkspace } from '../../src/modules/workspaces/application/caller-workspace.js';
import { FinalizeWeek } from '../../src/workflows/week-finalization/finalize-week.js';
import type { AnalyticsTestApp } from './analytics-test-module.js';

/** Finalize, the two reads it confirms and the answers save, with the real adapters. */
export function weekFinalizationOf(
  app: AnalyticsTestApp,
  options: {
    clock: Clock;
    weeks?: PrismaWeekRepository;
    answers?: PrismaReflectionAnswersRepository;
  },
) {
  const {
    clock,
    weeks = new PrismaWeekRepository(),
    answers = new PrismaReflectionAnswersRepository(),
  } = options;
  const calendar = new WeekCalendar(
    clock,
    new PrismaTimeZoneHistoryRepository(),
  );
  const callerWorkspace = new CallerWorkspace(app.workspaces);
  const reviewableWeek = new ReviewableWeek(calendar);
  const keptGoals = new PrismaKeptGoalsRepository();
  const weekReview = new WeekReview(
    new WeekAttention(
      calendar,
      app.contributionMinutes,
      app.planBaselines,
      app.goalReferences,
    ),
    app.goalReferences,
    calendar,
    keptGoals,
  );
  const getWeekReview = new GetWeekReview(
    app.unitOfWork,
    callerWorkspace,
    reviewableWeek,
    new WeekStatus(weeks),
    weekReview,
  );
  const getWeekAnswers = new GetWeekAnswers(
    app.unitOfWork,
    callerWorkspace,
    reviewableWeek,
    answers,
  );
  return {
    finalizeWeek: new FinalizeWeek(
      app.unitOfWork,
      callerWorkspace,
      reviewableWeek,
      new WeekFinalization(weeks, clock),
      new WeekConfirmation(weekReview, answers, keptGoals),
    ),
    saveWeekAnswers: new SaveWeekAnswers(
      app.unitOfWork,
      callerWorkspace,
      reviewableWeek,
      new WeekLock(weeks),
      answers,
    ),
    reviewOf: (userId: string, week: string) =>
      getWeekReview.execute({ userId, week }),
    async confirmationOf(userId: string, week: string) {
      const { reviewVersion } = await getWeekReview.execute({ userId, week });
      const { version } = await getWeekAnswers.execute({ userId, week });
      return { reviewVersion, answersVersion: version };
    },
  };
}
