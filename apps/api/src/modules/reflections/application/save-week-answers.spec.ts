import { weekReadSetup } from '../../../../test/support/week-use-case-fakes.js';
import { WeekLock } from '../../weeks/contracts/index.js';
import { WeekRepository } from '../../weeks/application/week-repository.js';
import { AnswerTooLongError } from '../domain/errors.js';
import type { WeekAnswers } from '../domain/week-answers.js';
import { ReflectionAnswersRepository } from './reflection-answers-repository.js';
import { ReviewableWeek } from './reviewable-week.js';
import { SaveWeekAnswers } from './save-week-answers.js';

class OpenWeeks extends WeekRepository {
  lockShared(_workspaceId: string, weekStarts: string[]) {
    return Promise.resolve(
      weekStarts.map((weekStart) => ({ weekStart, finalized: false })),
    );
  }

  lockForFinalization(): Promise<Date | null> {
    return Promise.reject(new Error('unused'));
  }

  markFinalized(): Promise<void> {
    return Promise.reject(new Error('unused'));
  }

  finalizedAmong() {
    return Promise.resolve([]);
  }
}

class EmptyAnswers extends ReflectionAnswersRepository {
  find() {
    return Promise.resolve(null);
  }

  insertFirst(input: { answers: WeekAnswers }) {
    return Promise.resolve({ ...input.answers, version: 1 });
  }

  update() {
    return Promise.resolve(null);
  }
}

function setup() {
  // The clock is Wednesday 2026-03-18, so 2026-03-09 is a past week.
  const base = weekReadSetup({
    history: [{ timeZone: 'UTC', effectiveFromWeek: '2000-01-03' }],
  });
  const [unitOfWork, callerWorkspace, calendar] = base.collaborators;
  const useCase = new SaveWeekAnswers(
    unitOfWork,
    callerWorkspace,
    new ReviewableWeek(calendar),
    new WeekLock(new OpenWeeks()),
    new EmptyAnswers(),
  );
  return {
    log: base.log,
    save: (answers: WeekAnswers) =>
      useCase.execute({
        userId: base.userId,
        week: '2026-03-09',
        version: 0,
        answers,
      }),
  };
}

const atLimit = {
  wentWell: 'a'.repeat(2000),
  didNotGoAsPlanned: 'b'.repeat(2000),
  willChangeNextWeek: 'c'.repeat(2000),
};

describe('SaveWeekAnswers.execute, the domain limit (US-08-06-api, AC-4)', () => {
  it('saves three answers of 2,000 units each (AC-4)', async () => {
    const t = setup();

    await expect(t.save(atLimit)).resolves.toEqual({ ...atLimit, version: 1 });
  });

  it.each(['wentWell', 'didNotGoAsPlanned', 'willChangeNextWeek'] as const)(
    'refuses 2,001 units in %s before any transaction (AC-4, BR-031)',
    async (field) => {
      const t = setup();

      await expect(
        t.save({ ...atLimit, [field]: 'a'.repeat(2001) }),
      ).rejects.toBeInstanceOf(AnswerTooLongError);

      expect(t.log).toEqual([]);
    },
  );
});
