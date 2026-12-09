import { requireGoals, requireToday } from '@/features/goals';
import { requireContributionForm } from './require-contribution-form';

vi.mock('@/features/goals', () => ({ requireGoals: vi.fn(), requireToday: vi.fn() }));

const goalsRead = vi.mocked(requireGoals);
const todayRead = vi.mocked(requireToday);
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
});

describe('requireContributionForm (AC-1, AC-4)', () => {
  it.each([
    ['en', 'Goal 1 — Plan 1', 'Goal 3 — Plan 3'],
    ['uk', 'Goal 1 — Plan 1', 'Goal 3 — Plan 3'],
  ] as const)(
    'returns the api today and the %s Goal options without Goals of an archived Project (AC-1)',
    async (locale, first, second) => {
      expect(await requireContributionForm(locale)).toEqual({
        today: '2026-12-10',
        goals: [
          { id: 'g-1', label: first },
          { id: 'g-3', label: second },
        ],
      });
      expect(todayRead).toHaveBeenCalledWith(locale);
    },
  );

  it('reads the Active Goals of the Workspace (AC-1)', async () => {
    await requireContributionForm('en');

    expect(goalsRead).toHaveBeenCalledWith(
      'en',
      expect.objectContaining({ view: 'active', status: 'active' }),
    );
  });

  it('returns an empty list when no Goal can receive a Contribution (AC-1)', async () => {
    goalsRead.mockResolvedValue([]);

    expect(await requireContributionForm('en')).toEqual({ today: '2026-12-10', goals: [] });
  });

  it('returns null when today could not be read (AC-4)', async () => {
    todayRead.mockResolvedValue(null);

    expect(await requireContributionForm('en')).toBeNull();
  });

  it('returns null when the Goals could not be read (AC-4)', async () => {
    goalsRead.mockResolvedValue(null);

    expect(await requireContributionForm('en')).toBeNull();
  });

  it.each([
    ['today', () => todayRead.mockRejectedValue(new Error('NEXT_REDIRECT'))],
    ['Goals', () => goalsRead.mockRejectedValue(new Error('NEXT_REDIRECT'))],
  ])('lets a session redirect of the %s read propagate (AC-4)', async (_name, arrange) => {
    arrange();

    await expect(requireContributionForm('en')).rejects.toThrow('NEXT_REDIRECT');
  });
});
