import { attentionGoal } from '@/test/fixtures/week-attention';
import { planGoal } from '@/test/fixtures/weekly-plan';
import { planGoalState } from './plan-goal-state';

const inProject = (archived: boolean) => ({ name: 'Learning', archived });

describe('planGoalState (US-06-03-web AC-3)', () => {
  it.each([
    ['an active Goal in an active Project', {}, null],
    ['a Goal of an archived Project', { project: inProject(true) }, 'project-archived'],
    ['an archived Goal', { archived: true }, 'archived'],
    ['a completed Goal', { completed: true }, 'completed'],
    [
      'an archived Project, an archived Goal and a completed Goal',
      { project: inProject(true), archived: true, completed: true },
      'project-archived',
    ],
    ['an archived and completed Goal', { archived: true, completed: true }, 'archived'],
    [
      'an archived Project and a completed Goal',
      { project: inProject(true), completed: true },
      'project-archived',
    ],
  ] as const)('answers for %s (AC-3)', (_name, patch, expected) => {
    expect(planGoalState(planGoal(patch))).toBe(expected);
  });

  it.each([
    ['an active Goal in an active Project', {}, null],
    ['a Goal of an archived Project', { project: inProject(true) }, 'project-archived'],
    ['an archived and completed Goal', { archived: true, completed: true }, 'archived'],
    ['a completed Goal', { completed: true }, 'completed'],
  ] as const)('answers for an attention Goal: %s (US-06-11-web AC-1)', (_name, patch, expected) => {
    expect(planGoalState(attentionGoal(patch))).toBe(expected);
  });
});
