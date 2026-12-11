import { screen } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import { requireContributionForm } from '../../utils/require-contribution-form';
import { ContributionListEmptyGate } from './index';

vi.mock('../../utils/require-contribution-form', () => ({ requireContributionForm: vi.fn() }));
vi.mock('../add-contribution-trigger', () => ({
  AddContributionTrigger: () => <button type="button">Add Contribution</button>,
}));

const read = vi.mocked(requireContributionForm);
const goals = [{ id: 'g-1', label: 'Run', projectId: 'p-1' }];
const projects = [{ id: 'p-1', name: 'Health Plan' }];

beforeEach(() => {
  read.mockReset().mockResolvedValue({ today: '2026-12-10', goals, projects });
});

describe('ContributionListEmptyGate (US-04-04-web AC-1)', () => {
  it.each([
    ['en', 'No contributions this week'],
    ['uk', 'Цього тижня внесків немає'],
  ] as const)(
    'shows the %s empty block with Add Contribution when a Goal exists (AC-1)',
    async (locale, title) => {
      renderWithI18n(await ContributionListEmptyGate({ locale }), locale);

      expect(read).toHaveBeenCalledExactlyOnceWith(locale);
      expect(screen.getByRole('heading', { name: title })).toBeVisible();
      expect(screen.getByRole('button', { name: 'Add Contribution' })).toBeVisible();
    },
  );

  it.each([
    ['en', 'No active goal to add time to', 'Go to Goals', '/en/goals'],
    ['uk', 'Немає активної цілі, до якої можна додати час', 'Перейти до цілей', '/uk/goals'],
  ] as const)(
    'shows the %s no-Goal block with a link to Goals and no Add when no Goal can receive a Contribution (AC-1)',
    async (locale, title, link, href) => {
      read.mockResolvedValue({ today: '2026-12-10', goals: [], projects: [] });

      renderWithI18n(await ContributionListEmptyGate({ locale }), locale);

      expect(screen.getByRole('heading', { name: title })).toBeVisible();
      expect(screen.getByRole('link', { name: link })).toHaveAttribute('href', href);
      expect(screen.queryByRole('button')).toBeNull();
    },
  );

  it('shows the empty block without any action when the read failed (AC-1)', async () => {
    read.mockResolvedValue(null);

    renderWithI18n(await ContributionListEmptyGate({ locale: 'en' }));

    expect(screen.getByRole('heading', { name: 'No contributions this week' })).toBeVisible();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('lets a session redirect propagate (AC-1)', async () => {
    read.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(ContributionListEmptyGate({ locale: 'en' })).rejects.toThrow('NEXT_REDIRECT');
  });
});
