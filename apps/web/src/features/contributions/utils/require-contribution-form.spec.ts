import { requireAllProjects, requireGoals, requireToday } from '@/features/goals';
import { requireContributionForm } from './require-contribution-form';

vi.mock('@/features/goals', () => ({
  requireAllProjects: vi.fn(),
  requireGoals: vi.fn(),
  requireToday: vi.fn(),
}));

vi.mock('@/features/i18n', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/features/i18n')>()),
  getMessages: (locale: string) => ({
    contributions: {
      form: { goalOption: locale === 'uk' ? '{goal} / {project} (uk)' : '{goal} — {project}' },
    },
  }),
}));

const goalsRead = vi.mocked(requireGoals);
const todayRead = vi.mocked(requireToday);
const projectsRead = vi.mocked(requireAllProjects);
const project = (n: number, archived = false) => ({ id: `p-${n}`, name: `Plan ${n}`, archived });
const goal = (n: number, archivedProject = false) => ({
  id: `g-${n}`,
  name: `Goal ${n}`,
  description: null,
  priority: 'P1' as const,
  status: 'active' as const,
  archived: false,
  progress: 0,
  deadline: null,
  version: 1,
  project: { id: `p-${n}`, name: `Plan ${n}`, archived: archivedProject },
});

beforeEach(() => {
  todayRead.mockReset().mockResolvedValue('2026-12-10');
  goalsRead.mockReset().mockResolvedValue([goal(1), goal(2, true), goal(3)]);
  projectsRead.mockReset().mockResolvedValue([project(1), project(2, true), project(3)]);
});

describe('requireContributionForm (AC-1, AC-4)', () => {
  it.each([
    ['en', 'Goal 1', 'Goal 3'],
    ['uk', 'Goal 1', 'Goal 3'],
  ] as const)(
    'returns the api today and the %s Goal options without Goals of an archived Project (AC-1)',
    async (locale, first, second) => {
      expect(await requireContributionForm(locale)).toEqual({
        today: '2026-12-10',
        goals: [
          { id: 'g-1', label: first, projectId: 'p-1' },
          { id: 'g-3', label: second, projectId: 'p-3' },
        ],
        projects: [
          { id: 'p-1', name: 'Plan 1' },
          { id: 'p-3', name: 'Plan 3' },
        ],
      });
      expect(todayRead).toHaveBeenCalledWith(locale);
    },
  );

  it.each([
    ['en', 'Run — Plan 1', 'Run — Plan 3'],
    ['uk', 'Run / Plan 1 (uk)', 'Run / Plan 3 (uk)'],
  ] as const)(
    'labels same-named Goals with the %s template of the request, a unique name as the name (AC-1, O2, F8)',
    async (locale, first, second) => {
      goalsRead.mockResolvedValue([
        { ...goal(1), name: 'Run' },
        { ...goal(3), name: 'Run' },
        goal(4),
      ]);
      projectsRead.mockResolvedValue([project(1), project(3), project(4)]);

      const form = await requireContributionForm(locale);

      expect(form?.goals.map(({ label }) => label)).toEqual([first, second, 'Goal 4']);
    },
  );

  it('adds no suffix when the same-named Goal belongs to an archived Project (AC-1, O2, BR-014)', async () => {
    goalsRead.mockResolvedValue([
      { ...goal(1), name: 'Run' },
      { ...goal(2, true), name: 'Run' },
    ]);

    const form = await requireContributionForm('en');

    expect(form?.goals.map(({ label }) => label)).toEqual(['Run']);
  });

  it('reads the Active Goals of the Workspace (AC-1)', async () => {
    await requireContributionForm('en');

    expect(goalsRead).toHaveBeenCalledWith(
      'en',
      expect.objectContaining({ view: 'active', status: 'active' }),
    );
  });

  it('returns an empty list when no Goal can receive a Contribution (AC-1)', async () => {
    goalsRead.mockResolvedValue([]);

    expect(await requireContributionForm('en')).toEqual({
      today: '2026-12-10',
      goals: [],
      projects: [],
    });
  });

  it('returns null when today could not be read (AC-4)', async () => {
    todayRead.mockResolvedValue(null);

    expect(await requireContributionForm('en')).toBeNull();
  });

  it('returns null when the Goals could not be read (AC-4)', async () => {
    goalsRead.mockResolvedValue(null);

    expect(await requireContributionForm('en')).toBeNull();
  });

  it('returns null when the Projects could not be read (AC-1, A1)', async () => {
    projectsRead.mockResolvedValue(null);

    expect(await requireContributionForm('en')).toBeNull();
  });

  it('reads the Projects of the Workspace in the locale of the request (AC-1)', async () => {
    await requireContributionForm('uk');

    expect(projectsRead).toHaveBeenCalledWith('uk');
  });

  it('orders the Projects as the Projects read does, not as the Goals read does (AC-1, ADR-018)', async () => {
    goalsRead.mockResolvedValue([goal(3), goal(1)]);
    projectsRead.mockResolvedValue([project(1), project(3)]);

    const form = await requireContributionForm('en');

    expect(form?.goals.map(({ id }) => id)).toEqual(['g-3', 'g-1']);
    expect(form?.projects.map(({ id }) => id)).toEqual(['p-1', 'p-3']);
  });

  it('leaves out a Project no offered Goal belongs to, an archived one included (AC-1)', async () => {
    projectsRead.mockResolvedValue([project(1), project(2, true), project(3), project(4)]);

    const form = await requireContributionForm('en');

    expect(form?.projects.map(({ id }) => id)).toEqual(['p-1', 'p-3']);
  });

  it.each([
    ['today', () => todayRead.mockRejectedValue(new Error('NEXT_REDIRECT'))],
    ['Goals', () => goalsRead.mockRejectedValue(new Error('NEXT_REDIRECT'))],
    ['Projects', () => projectsRead.mockRejectedValue(new Error('NEXT_REDIRECT'))],
  ])('lets a session redirect of the %s read propagate (AC-4)', async (_name, arrange) => {
    arrange();

    await expect(requireContributionForm('en')).rejects.toThrow('NEXT_REDIRECT');
  });
});
