import { screen } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import GoalNotFoundPage from './not-found';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

describe('goal not-found page', () => {
  it.each([
    ['en', 'Goal not found'],
    ['uk', 'Ціль не знайдено'],
  ] as const)('renders the in-shell Not Found block in %s (AC-4)', (locale, title) => {
    renderWithI18n(<GoalNotFoundPage />, locale);

    expect(screen.getByRole('heading', { level: 2, name: title })).toBeVisible();
  });
});
