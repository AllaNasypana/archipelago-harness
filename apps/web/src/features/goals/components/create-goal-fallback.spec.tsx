import { screen } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import { CreateGoalFallback } from './create-goal-fallback';

describe('CreateGoalFallback (AC-6)', () => {
  it.each([
    ['en', 'Loading…'],
    ['uk', 'Завантаження…'],
  ] as const)(
    'is a busy card with skeleton rows and a polite %s loading status (AC-6)',
    (locale, text) => {
      const { container } = renderWithI18n(<CreateGoalFallback />, locale);

      const card = container.querySelector('.card');
      expect(card).toHaveAttribute('aria-busy', 'true');
      expect(card?.querySelectorAll('.skeleton').length).toBeGreaterThan(1);
      expect(screen.getByRole('status')).toHaveTextContent(text);
      expect(screen.getByRole('status')).toHaveClass('sr-only');
    },
  );

  it('has the size of the form card, so nothing jumps when the form replaces it (AC-6)', () => {
    const { container } = renderWithI18n(<CreateGoalFallback />);

    expect(container.querySelector('.card')).toHaveClass('form-card');
  });

  it('has no heading, no link and no control: the page header owns them (AC-6, C2)', () => {
    renderWithI18n(<CreateGoalFallback />);

    expect(screen.queryAllByRole('heading')).toHaveLength(0);
    expect(screen.queryAllByRole('link')).toHaveLength(0);
    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(screen.queryAllByRole('textbox')).toHaveLength(0);
  });
});
