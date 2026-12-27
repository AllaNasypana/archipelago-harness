import { renderWithI18n } from '@/test/render-with-i18n';
import { WeekReviewFallback } from '.';

describe('WeekReviewFallback (US-08-04-web AC-1)', () => {
  it('has three section skeletons (AC-1)', () => {
    const { container } = renderWithI18n(<WeekReviewFallback />);

    expect(container.querySelectorAll('.section-card')).toHaveLength(3);
  });
});
