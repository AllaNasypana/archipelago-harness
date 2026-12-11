import { isEditableContribution } from './is-editable-contribution';

const open = {
  weekFinalized: false,
  goal: { archived: false },
  project: { archived: false },
};

describe('isEditableContribution (US-04-07-web AC-1)', () => {
  it('is true when the week is open and neither the Goal nor the Project is archived (AC-1)', () => {
    expect(isEditableContribution(open)).toBe(true);
  });

  it('is true for a Completed Goal row, which carries no flag of its own (AC-1, BR-014 D24)', () => {
    const completed = { ...open, goal: { archived: false, status: 'completed' } };

    expect(isEditableContribution(completed)).toBe(true);
  });

  it.each([
    ['a finalized week', { ...open, weekFinalized: true }],
    ['an archived Goal', { ...open, goal: { archived: true } }],
    ['an archived Project', { ...open, project: { archived: true } }],
    ['all three', { weekFinalized: true, goal: { archived: true }, project: { archived: true } }],
  ])('is false for %s (AC-1, CON-AC-18, CON-AC-26)', (_name, row) => {
    expect(isEditableContribution(row)).toBe(false);
  });
});
