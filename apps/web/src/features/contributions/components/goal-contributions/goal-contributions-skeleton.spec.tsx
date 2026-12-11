import { screen } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import { GoalContributionsSkeleton } from './goal-contributions-skeleton';

describe('GoalContributionsSkeleton (US-04-11-web AC-5)', () => {
  it.each([
    ['en', 'Contributions', 'Loading…'],
    ['uk', 'Внески', 'Завантаження…'],
  ] as const)('shows the %s heading and a polite loading status (AC-5)', (locale, title, text) => {
    renderWithI18n(<GoalContributionsSkeleton />, locale);

    expect(screen.getByRole('heading', { level: 2, name: title })).toHaveAttribute(
      'id',
      'contributions-title',
    );
    expect(screen.getByRole('region', { name: title })).toBeInTheDocument();
    const status = screen.getByRole('status');
    expect(status).toHaveTextContent(text);
    expect(status).toHaveClass('sr-only');
  });

  it('draws a summary line and three skeleton rows with no real data (AC-5)', () => {
    const { container } = renderWithI18n(<GoalContributionsSkeleton />);

    expect(container.querySelectorAll('.data-table-skeleton-row')).toHaveLength(3);
    expect(container.querySelectorAll('.skeleton').length).toBeGreaterThanOrEqual(4);
    expect(screen.queryAllByRole('link')).toHaveLength(0);
    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(screen.queryByText(/Total time/)).toBeNull();
  });

  it('is a card using the shared section-card class set (AC-5)', () => {
    renderWithI18n(<GoalContributionsSkeleton />);

    expect(screen.getByRole('region', { name: 'Contributions' })).toHaveClass(
      'card',
      'section-card',
    );
  });
});
