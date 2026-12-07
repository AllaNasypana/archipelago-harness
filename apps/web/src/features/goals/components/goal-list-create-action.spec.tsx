import { render, screen } from '@testing-library/react';
import { requireGoalListFilters } from '../utils/require-goal-list-filters';
import { requireNoGoalsYet } from '../utils/require-no-goals-yet';
import { GoalListCreateAction } from './goal-list-create-action';

vi.mock('../utils/require-goal-list-filters', () => ({ requireGoalListFilters: vi.fn() }));
vi.mock('../utils/require-no-goals-yet', () => ({ requireNoGoalsYet: vi.fn() }));

const filtersRead = vi.mocked(requireGoalListFilters);
const noGoals = vi.mocked(requireNoGoalsYet);
const NAME = { en: 'Create Goal', uk: 'Створити ціль' } as const;
const searchParams = Promise.resolve({});

beforeEach(() => {
  filtersRead.mockReset().mockResolvedValue({
    filters: { view: 'all' },
    projects: [],
    parsed: { view: 'all' },
  });
  noGoals.mockReset().mockResolvedValue(false);
});

describe('GoalListCreateAction', () => {
  it.each(['en', 'uk'] as const)(
    'links Create Goal to /%s/goals/create when the Workspace has Goals (AC-5)',
    async (locale) => {
      render(await GoalListCreateAction({ locale, searchParams }));

      expect(filtersRead).toHaveBeenCalledExactlyOnceWith(locale, searchParams);
      expect(noGoals).toHaveBeenCalledExactlyOnceWith(locale, { view: 'all' });
      expect(screen.getByRole('link', { name: NAME[locale] })).toHaveAttribute(
        'href',
        `/${locale}/goals/create`,
      );
    },
  );

  it('renders nothing only for "No goals yet": the empty block carries its own Create (AC-5)', async () => {
    noGoals.mockResolvedValue(true);

    expect(await GoalListCreateAction({ locale: 'en', searchParams })).toBeNull();
  });

  it('shows Create Goal for a filtered empty result (AC-5)', async () => {
    filtersRead.mockResolvedValue({
      filters: { view: 'archived' },
      projects: [],
      parsed: { view: 'archived' },
    });
    noGoals.mockResolvedValue(false);

    render(await GoalListCreateAction({ locale: 'en', searchParams }));

    expect(screen.getByRole('link', { name: 'Create Goal' })).toBeVisible();
  });

  it('shows Create Goal when the check failed (AC-5)', async () => {
    noGoals.mockResolvedValue(null);

    render(await GoalListCreateAction({ locale: 'en', searchParams }));

    expect(screen.getByRole('link', { name: 'Create Goal' })).toBeVisible();
  });

  it('is full width below sm and auto width from sm (AC-5)', async () => {
    render(await GoalListCreateAction({ locale: 'en', searchParams }));

    expect(screen.getByRole('link', { name: 'Create Goal' })).toHaveClass('w-full', 'sm:w-auto');
  });

  it('lets a session redirect propagate (AC-5)', async () => {
    noGoals.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(GoalListCreateAction({ locale: 'en', searchParams })).rejects.toThrow(
      'NEXT_REDIRECT',
    );
  });
});
