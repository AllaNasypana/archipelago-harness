import {
  describeGoalStatus,
  outcome,
  setupStatus,
  statusCommand,
} from '../../../../test/support/goal-status-unit.js';
import {
  GoalArchivedError,
  GoalProgressBelowFullError,
  GoalProjectArchivedError,
} from '../domain/errors.js';
import { CompleteGoal } from './complete-goal.js';

describe('CompleteGoal (US-03-08-api)', () => {
  describeGoalStatus('complete', CompleteGoal);

  const call = (goal: object, projectArchived = false) =>
    setupStatus('complete', CompleteGoal, { goal, projectArchived });

  it.each([99, 0])(
    'refuses an Active, non-archived Goal at progress %i with GoalProgressBelowFullError and writes nothing (AC-2)',
    async (progress) => {
      const { goals, summaries, useCase } = call({ progress });

      expect(await outcome(useCase.execute(statusCommand))).toBeInstanceOf(
        GoalProgressBelowFullError,
      );
      expect(goals.writes).toEqual([]);
      expect(summaries).toEqual([]);
    },
  );

  it('reports an archived Goal before the progress below 100 (AC-2, C1)', async () => {
    const { useCase } = call({ progress: 40, archived: true });

    expect(await outcome(useCase.execute(statusCommand))).toBeInstanceOf(
      GoalArchivedError,
    );
  });

  it('reports the archived Project before a Goal that is archived and below 100 (AC-2, C1, D-03-25)', async () => {
    const { goals, useCase } = call({ progress: 40, archived: true }, true);

    expect(await outcome(useCase.execute(statusCommand))).toBeInstanceOf(
      GoalProjectArchivedError,
    );
    expect(goals.writes).toEqual([]);
  });

  it('reports the archived Project before the progress below 100 (AC-2, C1)', async () => {
    const { useCase } = call({ progress: 40 }, true);

    expect(await outcome(useCase.execute(statusCommand))).toBeInstanceOf(
      GoalProjectArchivedError,
    );
  });

  it('answers a Completed Goal below 100 as a repeat: no progress check, no lock, no write (AC-5)', async () => {
    const { locks, goals, useCase } = call({
      status: 'completed',
      progress: 40,
      version: 7,
    });

    await expect(useCase.execute(statusCommand)).resolves.toMatchObject({
      status: 'completed',
      progress: 40,
      version: 7,
    });
    expect(locks).toEqual([]);
    expect(goals.writes).toEqual([]);
  });
});
