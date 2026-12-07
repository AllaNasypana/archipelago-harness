import { resolveCreateGoalOrigin } from './create-goal-origin';

const ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f';
const OTHER_ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e60';
const PROJECTS = [
  { id: ID, name: 'Health Plan' },
  { id: OTHER_ID, name: 'Career' },
];

describe('resolveCreateGoalOrigin', () => {
  it.each(['en', 'uk'] as const)(
    'is the Goals list in %s when projectId is absent (AC-6)',
    (locale) => {
      expect(resolveCreateGoalOrigin(locale, PROJECTS, {})).toEqual({
        kind: 'goals',
        href: `/${locale}/goals`,
      });
    },
  );

  it.each(['en', 'uk'] as const)(
    'is the Project, with its id and name from the list, in %s for an Active Project id (AC-1)',
    (locale) => {
      expect(resolveCreateGoalOrigin(locale, PROJECTS, { projectId: OTHER_ID })).toEqual({
        kind: 'project',
        href: `/${locale}/projects/${OTHER_ID}`,
        project: { id: OTHER_ID, name: 'Career' },
      });
    },
  );

  it('ignores other query keys (AC-1)', () => {
    expect(resolveCreateGoalOrigin('en', PROJECTS, { projectId: ID, from: 'list' })).toMatchObject({
      kind: 'project',
      href: `/en/projects/${ID}`,
    });
  });

  it.each([
    ['an empty value', ''],
    ['text that is no UUID', 'not-a-uuid'],
    [
      'a UUID that is not in the list (unknown, archived or foreign)',
      '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4eff',
    ],
    ['an uppercase UUID of an Active Project (case-sensitive)', ID.toUpperCase()],
    ['an id with surrounding spaces', ` ${ID} `],
    ['a repeated key', [ID, OTHER_ID]],
    ['a repeated key of one value', [ID]],
  ])('is unavailable with the Goals list for %s (AC-2, R3, R4)', (_name, projectId) => {
    expect(resolveCreateGoalOrigin('en', PROJECTS, { projectId })).toEqual({
      kind: 'unavailable',
      href: '/en/goals',
    });
  });

  it('is unavailable in uk with the uk Goals list (AC-2)', () => {
    expect(resolveCreateGoalOrigin('uk', PROJECTS, { projectId: 'x' })).toEqual({
      kind: 'unavailable',
      href: '/uk/goals',
    });
  });

  it('is unavailable for any value when there is no Active Project (AC-2)', () => {
    expect(resolveCreateGoalOrigin('en', [], { projectId: ID })).toEqual({
      kind: 'unavailable',
      href: '/en/goals',
    });
  });

  it('builds the href from the list id, never from the query text (AC-1, R2)', () => {
    const origin = resolveCreateGoalOrigin('en', PROJECTS, { projectId: ID });

    expect(origin.href).toBe(`/en/projects/${PROJECTS[0]?.id}`);
  });
});
