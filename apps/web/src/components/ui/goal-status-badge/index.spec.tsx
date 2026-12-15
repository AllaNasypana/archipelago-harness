import { screen } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import { GoalStatusBadge } from './index';

describe('GoalStatusBadge (US-05-17-web AC-1, moved from features/goals)', () => {
  it.each([
    ['en', 'Active'],
    ['uk', 'Активна'],
  ] as const)(
    'shows an Active %s badge in the success style without an icon (AC-1)',
    (locale, text) => {
      renderWithI18n(<GoalStatusBadge status="active" />, locale);

      const badge = screen.getByText(text);
      expect(badge).toHaveClass('badge', 'badge-success');
      expect(badge.querySelector('svg')).toBeNull();
    },
  );

  it.each([
    ['en', 'Completed'],
    ['uk', 'Виконана'],
  ] as const)(
    'shows a Completed %s badge in the info style with a check icon (AC-2)',
    (locale, text) => {
      renderWithI18n(<GoalStatusBadge status="completed" />, locale);

      const badge = screen.getByText(text);
      expect(badge).toHaveClass('badge', 'badge-info');
      expect(badge.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    },
  );
});
