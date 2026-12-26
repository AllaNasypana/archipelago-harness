import type { UnitOfWork } from '../../../common/unit-of-work.js';
import type { WeekLock } from '../../weeks/contracts/index.js';
import type { CallerWorkspace } from '../../workspaces/contracts/index.js';
import { StaleAnswersWriteError } from '../domain/errors.js';
import {
  assertAnswersWithinLimit,
  type WeekAnswers,
} from '../domain/week-answers.js';
import type {
  ReflectionAnswersRepository,
  StoredAnswers,
} from './reflection-answers-repository.js';
import type { ReviewableWeek } from './reviewable-week.js';

/** Saves the three answers of a past week; `version` 0 is its first save (FR-042, ADR-012). */
export class SaveWeekAnswers {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly reviewableWeek: ReviewableWeek,
    private readonly weekLock: WeekLock,
    private readonly repository: ReflectionAnswersRepository,
  ) {}

  async execute(command: {
    userId: string;
    week: string;
    version: number;
    answers: WeekAnswers;
  }): Promise<StoredAnswers> {
    const { userId, week: weekStart, version, answers } = command;
    assertAnswersWithinLimit(answers);
    return this.unitOfWork.run(async (tx) => {
      const { workspaceId } = await this.callerWorkspace.of(userId, tx);
      // Before the lock, which creates a missing week row.
      await this.reviewableWeek.of({ workspaceId, week: weekStart }, tx);
      await this.weekLock.assertOpen(workspaceId, [weekStart], tx);
      const input = { workspaceId, weekStart, answers };
      const saved =
        version === 0
          ? await this.repository.insertFirst(input, tx)
          : await this.repository.update(
              { ...input, expectedVersion: version },
              tx,
            );
      if (!saved) throw new StaleAnswersWriteError();
      return saved;
    });
  }
}
