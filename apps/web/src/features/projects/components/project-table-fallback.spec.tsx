import { screen } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import { ProjectTableFallback } from './project-table-fallback';

describe('ProjectTableFallback', () => {
  it.each([
    ['en', 'Loading…'],
    ['uk', 'Завантаження…'],
  ] as const)('announces a %s loading status inside a busy frame (AC-5a)', (locale, text) => {
    const { container } = renderWithI18n(<ProjectTableFallback />, locale);

    expect(screen.getByRole('status')).toHaveTextContent(text);
    expect(container.querySelector('[aria-busy="true"]')).toBeInTheDocument();
  });

  it('draws the table frame with its header row and three skeleton rows (AC-5a)', () => {
    const { container } = renderWithI18n(<ProjectTableFallback />);

    expect(container.querySelectorAll('thead tr')).toHaveLength(1);
    expect(container.querySelectorAll('tbody tr')).toHaveLength(3);
    expect(container.querySelectorAll('tbody .skeleton').length).toBeGreaterThanOrEqual(3);
  });

  it('shows no real project data or action (AC-5a)', () => {
    renderWithI18n(<ProjectTableFallback />);

    expect(screen.queryAllByRole('link')).toHaveLength(0);
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });
});
