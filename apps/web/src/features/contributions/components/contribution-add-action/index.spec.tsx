import { render, screen } from '@testing-library/react';
import { requireContributionForm } from '../../utils/require-contribution-form';
import { ContributionAddAction } from './index';

vi.mock('../../utils/require-contribution-form', () => ({ requireContributionForm: vi.fn() }));
vi.mock('../add-contribution-trigger', () => ({
  AddContributionTrigger: ({ className }: { className?: string }) => (
    <button type="button" className={className}>
      Add Contribution
    </button>
  ),
}));

const read = vi.mocked(requireContributionForm);
const goals = [{ id: 'g-1', label: 'Run', projectId: 'p-1' }];
const projects = [{ id: 'p-1', name: 'Health Plan' }];

beforeEach(() => {
  read.mockReset().mockResolvedValue({ today: '2026-12-10', goals, projects });
});

describe('ContributionAddAction (US-04-04-web AC-1)', () => {
  it.each(['en', 'uk'] as const)(
    'reads the form data with the %s locale and shows the trigger full width below sm (AC-1)',
    async (locale) => {
      render(await ContributionAddAction({ locale }));

      expect(read).toHaveBeenCalledExactlyOnceWith(locale);
      expect(screen.getByRole('button', { name: 'Add Contribution' })).toHaveClass(
        'w-full',
        'sm:w-auto',
      );
    },
  );

  it('renders nothing when no Goal can receive a Contribution (AC-1)', async () => {
    read.mockResolvedValue({ today: '2026-12-10', goals: [], projects: [] });

    expect(await ContributionAddAction({ locale: 'en' })).toBeNull();
  });

  it('renders nothing when the read failed (AC-1, Open points)', async () => {
    read.mockResolvedValue(null);

    expect(await ContributionAddAction({ locale: 'en' })).toBeNull();
  });

  it('lets a session redirect propagate (AC-1)', async () => {
    read.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(ContributionAddAction({ locale: 'en' })).rejects.toThrow('NEXT_REDIRECT');
  });
});
