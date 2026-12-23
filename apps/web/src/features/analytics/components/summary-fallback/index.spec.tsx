import { screen } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import { SummaryFallback } from './index';

describe('SummaryFallback (AC-5)', () => {
  it.each([
    ['en', 'Loading…'],
    ['uk', 'Завантаження…'],
  ] as const)('shows three busy skeleton cards with a status in %s (AC-5)', (locale, loading) => {
    const { container } = renderWithI18n(<SummaryFallback />, locale);

    expect(screen.getByRole('status')).toHaveTextContent(loading);
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
    const cards = [...container.querySelectorAll('.card')];
    expect(cards).toHaveLength(3);
    for (const card of cards) expect(card.querySelector('.skeleton')).not.toBeNull();
  });
});
