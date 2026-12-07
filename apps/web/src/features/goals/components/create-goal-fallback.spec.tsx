import { screen } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import { CreateGoalFallback } from './create-goal-fallback';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));

describe('CreateGoalFallback (AC-5)', () => {
  it.each([
    ['en', 'Loading…'],
    ['uk', 'Завантаження…'],
  ] as const)(
    'is a busy card with skeleton rows and a polite %s loading status (AC-5)',
    (locale, text) => {
      const { container } = renderWithI18n(<CreateGoalFallback />, locale);

      const card = container.querySelector('.card');
      expect(card).toHaveAttribute('aria-busy', 'true');
      expect(card?.querySelectorAll('.skeleton').length).toBeGreaterThan(1);
      expect(screen.getByRole('status')).toHaveTextContent(text);
      expect(screen.getByRole('status')).toHaveClass('sr-only');
    },
  );

  it('has the size of the form card, so nothing jumps when the form replaces it (AC-5)', () => {
    const { container } = renderWithI18n(<CreateGoalFallback />);

    expect(container.querySelector('.card')).toHaveClass('form-card');
  });

  it.each([
    ['en', 'Goals', 'Create Goal', 'Add a concrete outcome to one of your projects.'],
    ['uk', 'Цілі', 'Створити ціль', 'Додайте конкретний результат до одного зі своїх проєктів.'],
  ] as const)(
    'shows the %s header with the Goals back link, the title and the subtitle (AC-5, pattern 06)',
    (locale, back, title, subtitle) => {
      renderWithI18n(<CreateGoalFallback />, locale);

      expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
      expect(screen.getByRole('heading', { level: 1, name: title })).toBeVisible();
      expect(screen.getByText(subtitle)).toBeVisible();
      expect(screen.getAllByRole('link')).toHaveLength(1);
      expect(screen.getByRole('link', { name: back })).toHaveAttribute('href', `/${locale}/goals`);
    },
  );

  it('has no control: the form replaces the skeleton (AC-5)', () => {
    renderWithI18n(<CreateGoalFallback />);

    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(screen.queryAllByRole('textbox')).toHaveLength(0);
  });
});
