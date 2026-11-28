import { screen } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import { EditProjectFallback } from './edit-project-fallback';

describe('EditProjectFallback', () => {
  it.each([
    ['en', 'Loading…', 'Edit Project'],
    ['uk', 'Завантаження…', 'Редагувати проєкт'],
  ] as const)(
    'shows the %s heading and a polite loading status inside a busy skeleton (AC-1)',
    (locale, text, heading) => {
      const { container } = renderWithI18n(<EditProjectFallback />, locale);

      expect(screen.getByRole('heading', { level: 1, name: heading })).toBeVisible();
      expect(screen.getByRole('status')).toHaveTextContent(text);
      expect(screen.getByRole('status')).toHaveClass('sr-only');
      expect(container.querySelector('[aria-busy="true"]')).toBeInTheDocument();
    },
  );

  it('shows no form control and no stored value while loading (AC-1)', () => {
    renderWithI18n(<EditProjectFallback />);

    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(screen.queryAllByRole('textbox')).toHaveLength(0);
    expect(screen.queryAllByRole('radio')).toHaveLength(0);
  });
});
