import { render, screen } from '@testing-library/react';
import { requireGoals } from '../utils/require-goals';
import { GoalListCreateAction } from './goal-list-create-action';

vi.mock('../utils/require-goals', () => ({ requireGoals: vi.fn() }));

const read = vi.mocked(requireGoals);
const one = [
  {
    id: 'g-1',
    name: 'Run a marathon',
    description: null,
    priority: 'P1',
    status: 'active',
    archived: false,
    progress: 40,
    deadline: null,
    project: { id: 'p-1', name: 'Health Plan', archived: false },
  },
] as const;
const NAME = { en: 'Create Goal', uk: 'Створити ціль' } as const;

beforeEach(() => {
  read.mockReset();
});

describe('GoalListCreateAction', () => {
  it.each(['en', 'uk'] as const)(
    'links Create Goal to /%s/goals/create when there are Goals (AC-1)',
    async (locale) => {
      read.mockResolvedValue([...one]);

      render(await GoalListCreateAction({ locale }));

      expect(read).toHaveBeenCalledExactlyOnceWith(locale);
      expect(screen.getByRole('link', { name: NAME[locale] })).toHaveAttribute(
        'href',
        `/${locale}/goals/create`,
      );
    },
  );

  it('renders nothing for an empty read: the empty block carries its own Create (AC-4)', async () => {
    read.mockResolvedValue([]);

    expect(await GoalListCreateAction({ locale: 'en' })).toBeNull();
  });

  it('shows Create Goal when the read failed (AC-5)', async () => {
    read.mockResolvedValue(null);

    render(await GoalListCreateAction({ locale: 'en' }));

    expect(screen.getByRole('link', { name: 'Create Goal' })).toBeVisible();
  });

  it('is full width below sm and auto width from sm (AC-1)', async () => {
    read.mockResolvedValue([...one]);

    render(await GoalListCreateAction({ locale: 'en' }));

    expect(screen.getByRole('link', { name: 'Create Goal' })).toHaveClass('w-full', 'sm:w-auto');
  });

  it('lets a session redirect propagate (AC-6)', async () => {
    read.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(GoalListCreateAction({ locale: 'en' })).rejects.toThrow('NEXT_REDIRECT');
  });
});
