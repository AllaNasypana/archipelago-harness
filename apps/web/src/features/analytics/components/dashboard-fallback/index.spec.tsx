import { screen } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import { DashboardFallback } from './index';

describe('DashboardFallback (AC-7)', () => {
  it.each([
    ['en', 'Loading…'],
    ['uk', 'Завантаження…'],
  ] as const)(
    'shows three skeleton cards then three section skeletons under one busy status in %s (AC-6)',
    (locale, loading) => {
      const { container } = renderWithI18n(<DashboardFallback />, locale);

      expect(screen.getAllByRole('status')).toHaveLength(1);
      expect(screen.getByRole('status')).toHaveTextContent(loading);
      expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
      const cards = [...container.querySelectorAll('.card')];
      expect(cards).toHaveLength(6);
      for (const card of cards) expect(card.querySelector('.skeleton')).not.toBeNull();
      for (const section of cards.slice(3)) {
        expect(section).toHaveClass('section-card');
        // The heading bar and three row bars.
        expect(section.querySelectorAll('.skeleton')).toHaveLength(4);
      }
    },
  );
});
