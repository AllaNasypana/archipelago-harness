import { screen } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import { PAGE_TITLE_ID } from '@/components/ui/page-header';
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

  it('uses the shared data-table classes on the frame, header row and skeleton rows (F1)', () => {
    const { container } = renderWithI18n(<ProjectTableFallback />);

    expect(container.querySelector('[aria-busy="true"]')).toHaveClass('card', 'data-table-card');
    expect(container.querySelector('table')).toHaveClass('data-table');
    expect(container.querySelector('thead tr')).toHaveClass('data-table-head');
    const rows = container.querySelectorAll('tbody tr');
    expect(rows).toHaveLength(3);
    for (const row of rows) {
      expect(row).toHaveClass('data-table-skeleton-row');
      expect(row).not.toHaveClass('border-b');
    }
  });

  describe('narrow layout (US-02-09)', () => {
    const rows = (container: HTMLElement) => [...container.querySelectorAll('tbody tr')];

    it('draws a small bar under each name bar, hidden from sm (AC-3)', () => {
      const { container } = renderWithI18n(<ProjectTableFallback />);

      for (const row of rows(container)) {
        const nameCell = row.querySelectorAll('td')[0]!;
        const bars = nameCell.querySelectorAll('.skeleton');
        expect(bars).toHaveLength(2);
        expect(bars[1]).toHaveClass('sm:hidden');
      }
    });

    it('hides the Goals skeleton cell below sm (AC-3)', () => {
      const { container } = renderWithI18n(<ProjectTableFallback />);

      for (const row of rows(container)) {
        expect(row.querySelectorAll('td')[2]).toHaveClass('hidden', 'sm:table-cell');
      }
    });

    it('sizes name bars by percentage below sm and keeps the delivered widths from sm (AC-3)', () => {
      const { container } = renderWithI18n(<ProjectTableFallback />);

      const bars = rows(container).map((row) =>
        row.querySelectorAll('td')[0]!.querySelector('.skeleton')!,
      );
      expect(bars.map((bar) => [...bar.classList].filter((c) => /^(sm:)?w-/.test(c)))).toEqual([
        ['w-3/4', 'sm:w-40'],
        ['w-full', 'sm:w-56'],
        ['w-1/2', 'sm:w-32'],
      ]);
    });
  });

  describe('semantics (US-00-15-web)', () => {
    it.each([
      ['en', 'Projects', ['Name', 'Priority', 'Goals', 'Actions']],
      ['uk', 'Проєкти', ['Назва', 'Пріоритет', 'Цілі', 'Дії']],
    ] as const)(
      'is named by the %s page title with four column headers (AC-2)',
      (locale, title, headers) => {
        renderWithI18n(
          <>
            <h1 id={PAGE_TITLE_ID}>{title}</h1>
            <ProjectTableFallback />
          </>,
          locale,
        );

        const table = screen.getByRole('table', { name: title });
        expect(table).toHaveAttribute('aria-labelledby', PAGE_TITLE_ID);
        expect(screen.getAllByRole('columnheader').map((th) => th.textContent)).toEqual([
          ...headers,
        ]);
      },
    );

    it('has no row header: skeleton cells stay td, and aria-busy is kept (AC-2)', () => {
      const { container } = renderWithI18n(
        <>
          <h1 id={PAGE_TITLE_ID}>Projects</h1>
          <ProjectTableFallback />
        </>,
      );

      expect(screen.queryAllByRole('rowheader')).toHaveLength(0);
      expect(container.querySelectorAll('tbody th')).toHaveLength(0);
      expect(container.querySelectorAll('tbody tr:first-child td')).toHaveLength(4);
      expect(container.querySelector('[aria-busy="true"]')).toBeInTheDocument();
    });
  });
});
