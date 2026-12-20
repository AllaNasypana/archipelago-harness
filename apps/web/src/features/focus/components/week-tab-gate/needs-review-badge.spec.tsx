import { screen } from '@testing-library/react';
import { getMessages } from '@/features/i18n';
import { renderWithI18n } from '@/test/render-with-i18n';
import { NeedsReviewBadge } from './needs-review-badge';

describe('NeedsReviewBadge (US-06-10-web AC-1)', () => {
  it.each(['en', 'uk'] as const)(
    'shows the given label in a warning badge with a hidden icon in %s (AC-1)',
    (locale) => {
      const label = getMessages(locale).focus.plan.needsReview;

      renderWithI18n(<NeedsReviewBadge label={label} />, locale);

      const badge = screen.getByText(label);
      expect(badge).toBeVisible();
      expect(badge).toHaveClass('badge', 'badge-warning');
      expect(badge.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    },
  );
});
