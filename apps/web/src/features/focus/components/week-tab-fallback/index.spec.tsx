import { screen } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import { WeekTabFallback } from './index';

describe('WeekTabFallback (US-06-19-web AC-7)', () => {
  it.each([
    ['en', 'Loading…'],
    ['uk', 'Завантаження…'],
  ] as const)(
    'is a busy section card with a skeleton and a polite %s status (AC-7)',
    (locale, text) => {
      const { container } = renderWithI18n(<WeekTabFallback />, locale);

      const card = container.querySelector('.card.section-card') as HTMLElement;
      expect(card).toBeInTheDocument();
      expect(card).toHaveAttribute('aria-busy', 'true');
      expect(card.querySelectorAll('.skeleton').length).toBeGreaterThan(1);
      expect(screen.getByRole('status')).toHaveTextContent(text);
      expect(screen.getByRole('status')).toHaveClass('sr-only');
      expect(screen.queryByRole('heading')).toBeNull();
    },
  );
});
