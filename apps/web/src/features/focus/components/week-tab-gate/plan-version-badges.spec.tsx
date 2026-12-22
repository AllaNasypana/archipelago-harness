import { screen } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import { PlanVersionBadges } from './plan-version-badges';

describe('PlanVersionBadges (US-06-03-web AC-1, AC-2)', () => {
  it.each([
    ['en', 1, 'Original · Current v1'],
    ['uk', 1, 'Початковий · Поточний v1'],
    ['en', 2, 'Current v2'],
    ['uk', 3, 'Поточний v3'],
  ] as const)('shows the version badge in %s for v%i (AC-1)', (locale, version, text) => {
    renderWithI18n(
      <PlanVersionBadges version={version} needsReview={false} locale={locale} />,
      locale,
    );

    expect(screen.getByText(text)).toBeVisible();
  });

  it('does not show "Original" for a version above 1 (AC-1)', () => {
    renderWithI18n(<PlanVersionBadges version={2} needsReview={false} locale="en" />);

    expect(screen.queryByText(/Original/)).toBeNull();
  });

  it.each([
    ['en', 'Needs Review'],
    ['uk', 'Потребує перегляду'],
  ] as const)('shows the Needs Review badge with a hidden icon in %s (AC-2)', (locale, text) => {
    renderWithI18n(<PlanVersionBadges version={1} needsReview locale={locale} />, locale);

    const badge = screen.getByText(text);
    expect(badge).toBeVisible();
    expect(badge.closest('.badge')?.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('shows no Needs Review badge when needsReview is false (AC-2)', () => {
    renderWithI18n(<PlanVersionBadges version={1} needsReview={false} locale="en" />);

    expect(screen.queryByText('Needs Review')).toBeNull();
  });
});
