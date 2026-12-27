import { screen } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import { ReflectionFallback } from '.';

let search = '';
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(search),
}));

describe('ReflectionFallback by URL (AC-6)', () => {
  it.each([
    ['en', 'Loading…'],
    ['uk', 'Завантаження…'],
  ] as const)(
    'shows two bars, three cards and three sections for a date in %s (AC-6)',
    (locale, loading) => {
      search = 'week=2026-11-16';
      const { container } = renderWithI18n(<ReflectionFallback />, locale);

      expect(screen.getAllByRole('status')).toHaveLength(1);
      expect(screen.getByRole('status')).toHaveTextContent(loading);
      const cards = [...container.querySelectorAll('.card')];
      expect(cards).toHaveLength(6);
      expect(cards.filter((card) => card.classList.contains('section-card'))).toHaveLength(3);
      const bars = [...container.querySelectorAll('.skeleton')];
      expect(bars.filter((bar) => !bar.closest('.card'))).toHaveLength(2);
      expect(screen.queryByRole('heading')).toBeNull();
      expect(container.querySelector('.badge')).toBeNull();
    },
  );

  it.each([
    ['no week', ''],
    ['a malformed week', 'week=abc'],
    ['a repeated week', 'week=2026-11-16&week=2026-11-16'],
  ])('shows the overview header and the table skeleton for %s (AC-6)', (_name, query) => {
    search = query;
    const { container } = renderWithI18n(<ReflectionFallback />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Weekly Reflection' }),
    ).toBeInTheDocument();
    expect(container.querySelectorAll('.data-table-skeleton-row')).toHaveLength(4);
  });
});
