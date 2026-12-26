import type { UnitOfWork } from '../../../common/unit-of-work.js';
import type { CallerWorkspace } from '../../workspaces/contracts/index.js';
import type {
  ReflectionAnswersRepository,
  StoredAnswers,
} from './reflection-answers-repository.js';
import type { ReviewableWeek } from './reviewable-week.js';

/** The answers of a past week, blank at `version` 0 before the first save; writes nothing. */
export class GetWeekAnswers {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly reviewableWeek: ReviewableWeek,
    private readonly repository: ReflectionAnswersRepository,
  ) {}

  execute(query: { userId: string; week: string }): Promise<StoredAnswers> {
    const { userId, week: weekStart } = query;
    return this.unitOfWork.run(async (tx) => {
      const { workspaceId } = await this.callerWorkspace.of(userId, tx);
      await this.reviewableWeek.of({ workspaceId, week: weekStart }, tx);
      const stored = await this.repository.find({ workspaceId, weekStart }, tx);
      return (
        stored ?? {
          wentWell: '',
          didNotGoAsPlanned: '',
          willChangeNextWeek: '',
          version: 0,
        }
      );
    });
  }
}
