import { screen } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import { GoalProgressHistorySkeleton } from './goal-progress-history-skeleton';

describe('GoalProgressHistorySkeleton (US-05-04-web AC-4)', () => {
  it('draws a hidden table of three skeleton rows and no count (AC-4)', () => {
    const { container } = renderWithI18n(<GoalProgressHistorySkeleton />);

    const table = container.querySelector('table');
    expect(table).toHaveAttribute('aria-hidden', 'true');
    expect(table?.querySelectorAll('.data-table-skeleton-row')).toHaveLength(3);
    expect(table?.querySelectorAll('.skeleton').length).toBeGreaterThan(0);
    expect(screen.queryByText(/Showing/)).toBeNull();
  });

  it.each([
    ['en', 'Loading…'],
    ['uk', 'Завантаження…'],
  ] as const)(
    'announces a polite sr-only %s status outside the hidden table (AC-4)',
    (locale, text) => {
      const { container } = renderWithI18n(<GoalProgressHistorySkeleton />, locale);

      const status = screen.getByRole('status');
      expect(status).toHaveTextContent(text);
      expect(status).toHaveClass('sr-only');
      expect(container.querySelector('table')?.contains(status)).toBe(false);
    },
  );
});
