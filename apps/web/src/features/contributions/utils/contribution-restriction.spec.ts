import { contributionRestriction } from './contribution-restriction';

const row = (weekFinalized: boolean, goalArchived: boolean, projectArchived: boolean) => ({
  weekFinalized,
  goal: { archived: goalArchived },
  project: { archived: projectArchived },
});

describe('contributionRestriction (US-04-14-web AC-1, AC-2, AC-6)', () => {
  it.each([
    ['nothing restricts it', row(false, false, false), null],
    ['its Goal is archived (AC-1)', row(false, true, false), 'goal-archived'],
    ['its Project is archived (AC-2)', row(false, false, true), 'project-archived'],
    ['both are archived (AC-2)', row(false, true, true), 'both-archived'],
    ['its week is finalized (AC-6)', row(true, false, false), 'finalized'],
    [
      'finalized and its Goal is archived: finalized wins (AC-6)',
      row(true, true, false),
      'finalized',
    ],
    [
      'finalized and its Project is archived: finalized wins (AC-6)',
      row(true, false, true),
      'finalized',
    ],
    ['finalized and both archived: finalized wins (AC-6)', row(true, true, true), 'finalized'],
  ])('is the right result when %s', (_name, input, expected) => {
    expect(contributionRestriction(input)).toBe(expected);
  });
});
