import { contributionRestriction } from './contribution-restriction';

const row = (
  weekFinalized: boolean,
  goalArchived: boolean,
  projectArchived: boolean,
  goalCompleted = false,
) => ({
  weekFinalized,
  goal: { archived: goalArchived, completed: goalCompleted },
  project: { archived: projectArchived },
});

describe('contributionRestriction (US-04-14-web AC-1, AC-2, AC-6; US-05-17-web AC-1, AC-4)', () => {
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

  it.each([
    ['only its Goal is Completed (AC-1)', row(false, false, false, true), 'goal-completed'],
    ['Completed and finalized: finalized wins (AC-4)', row(true, false, false, true), 'finalized'],
    [
      'Completed and Goal archived: archived wins (AC-4)',
      row(false, true, false, true),
      'goal-archived',
    ],
    [
      'Completed and Project archived: archived wins (AC-4)',
      row(false, false, true, true),
      'project-archived',
    ],
    [
      'Completed and both archived: archived wins (AC-4)',
      row(false, true, true, true),
      'both-archived',
    ],
    [
      'Completed, finalized and archived: finalized wins (AC-4)',
      row(true, true, true, true),
      'finalized',
    ],
    ['reopened (AC-1)', row(false, false, false, false), null],
  ])('is the right result when %s', (_name, input, expected) => {
    expect(contributionRestriction(input)).toBe(expected);
  });
});
