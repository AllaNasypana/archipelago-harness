import { editGoalReturnTarget } from './edit-goal-return-target';

type Query = Record<string, string | string[] | undefined>;

describe('editGoalReturnTarget', () => {
  it.each(['en', 'uk'] as const)(
    'returns to the default Goals List for from=list in %s (AC-2, D-03-26)',
    (locale) => {
      expect(editGoalReturnTarget(locale, 'g-1', { from: 'list' })).toEqual({
        href: `/${locale}/goals`,
        toList: true,
      });
    },
  );

  it('returns to the list in its view, status, project and priority (AC-2, D-03-26)', () => {
    expect(
      editGoalReturnTarget('uk', 'g-1', {
        from: 'list',
        view: 'all',
        status: 'completed',
        projectId: '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f',
        priority: '2',
      }),
    ).toEqual({
      href: '/uk/goals?view=all&status=completed&projectId=0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f&priority=2',
      toList: true,
    });
  });

  it('normalizes junk filters instead of carrying them into the path (AC-2)', () => {
    expect(
      editGoalReturnTarget('en', 'g-1', {
        from: 'list',
        view: 'x',
        status: '//evil.example',
        priority: '9',
        projectId: 'not-a-uuid',
      }),
    ).toEqual({ href: '/en/goals', toList: true });
  });

  it.each<[string, Query]>([
    ['no query', {}],
    ['from=x', { from: 'x' }],
    ['filters without from', { view: 'all', status: 'completed' }],
    ['from=//evil.example', { from: '//evil.example' }],
    ['from=https://evil.example', { from: 'https://evil.example' }],
    ['from as an array', { from: ['list', 'list'] }],
  ])('returns to Details for %s (AC-2, D-03-26)', (_name, query) => {
    expect(editGoalReturnTarget('uk', 'g-9', query)).toEqual({
      href: '/uk/goals/g-9',
      toList: false,
    });
  });
});
