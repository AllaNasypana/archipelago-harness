import { createGoalHref } from './create-goal-href';

const ID = '0f8fad5b-d9cb-469f-a165-70867728950e';

describe('createGoalHref', () => {
  it.each(['en', 'uk'] as const)('builds the %s Create Goal link of a Project (AC-2)', (locale) => {
    expect(createGoalHref(locale, ID)).toBe(`/${locale}/goals/create?projectId=${ID}`);
  });

  it('encodes an id that is not URL-safe (AC-2)', () => {
    expect(createGoalHref('en', 'a b&c')).toBe('/en/goals/create?projectId=a%20b%26c');
  });
});
