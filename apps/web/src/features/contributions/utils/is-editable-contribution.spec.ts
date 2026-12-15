import { isEditableContribution } from './is-editable-contribution';

const open = {
  weekFinalized: false,
  goal: { archived: false, completed: false },
  project: { archived: false },
};

describe('isEditableContribution (US-04-07-web AC-1, US-05-17-web AC-1)', () => {
  it('is true when the week is open and neither the Goal nor the Project is archived (AC-1)', () => {
    expect(isEditableContribution(open)).toBe(true);
  });

  it('is false for a Completed Goal row and true again once it is reopened (AC-1, D-05-16)', () => {
    expect(isEditableContribution({ ...open, goal: { archived: false, completed: true } })).toBe(
      false,
    );
    expect(isEditableContribution({ ...open, goal: { archived: false, completed: false } })).toBe(
      true,
    );
  });

  it.each([
    ['a finalized week', { ...open, weekFinalized: true }],
    ['an archived Goal', { ...open, goal: { archived: true, completed: false } }],
    ['an archived Project', { ...open, project: { archived: true } }],
    [
      'all three',
      {
        weekFinalized: true,
        goal: { archived: true, completed: false },
        project: { archived: true },
      },
    ],
    [
      'all four with a Completed Goal',
      {
        weekFinalized: true,
        goal: { archived: true, completed: true },
        project: { archived: true },
      },
    ],
  ])('is false for %s (AC-1, CON-AC-18, CON-AC-26)', (_name, row) => {
    expect(isEditableContribution(row)).toBe(false);
  });
});
