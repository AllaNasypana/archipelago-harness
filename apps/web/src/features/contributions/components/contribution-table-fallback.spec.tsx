import { screen } from '@testing-library/react';
import { PAGE_TITLE_ID } from '@/components/ui/page-header';
import { renderWithI18n } from '@/test/render-with-i18n';
import { ContributionTableFallback } from './contribution-table-fallback';

const rows = (container: HTMLElement) => [...container.querySelectorAll('tbody tr')];

describe('ContributionTableFallback', () => {
  it.each([
    ['en', 'Loading…'],
    ['uk', 'Завантаження…'],
  ] as const)('announces a %s loading status inside a busy frame (AC-3)', (locale, text) => {
    const { container } = renderWithI18n(<ContributionTableFallback />, locale);

    expect(screen.getByRole('status')).toHaveTextContent(text);
    expect(screen.getByRole('status')).toHaveClass('sr-only');
    expect(container.querySelector('[aria-busy="true"]')).toBeInTheDocument();
  });

  it('draws the frame, a header row and three skeleton rows with no real data (AC-3)', () => {
    const { container } = renderWithI18n(<ContributionTableFallback />);

    expect(container.querySelector('.data-table-card table.data-table')).toBeInTheDocument();
    expect(container.querySelectorAll('thead tr')).toHaveLength(1);
    expect(rows(container)).toHaveLength(3);
    for (const row of rows(container)) {
      expect(row).toHaveClass('data-table-skeleton-row');
      expect(row.querySelectorAll('.skeleton').length).toBeGreaterThanOrEqual(3);
    }
    expect(screen.queryAllByRole('link')).toHaveLength(0);
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  it('mirrors the hide classes of the columns: Date, Duration sm; Project lg; Note xl (AC-3, AC-6)', () => {
    const { container } = renderWithI18n(<ContributionTableFallback />);

    for (const row of rows(container)) {
      const tds = row.querySelectorAll('td, th');
      expect(tds).toHaveLength(6);
      expect(tds[0]).toHaveClass('hidden', 'sm:table-cell');
      expect(tds[1]).not.toHaveClass('hidden');
      expect(tds[2]).toHaveClass('hidden', 'lg:table-cell');
      expect(tds[3]).toHaveClass('hidden', 'sm:table-cell');
      expect(tds[4]).toHaveClass('hidden', 'xl:table-cell');
      expect(tds[5]).not.toHaveClass('hidden');
    }
  });

  it('sizes the Goal bars by percentage below sm and fixed widths from sm (AC-6)', () => {
    const { container } = renderWithI18n(<ContributionTableFallback />);

    const bars = rows(container).map((row) => row.children[1]!.querySelector('.skeleton')!);
    expect(bars.map((bar) => [...bar.classList].filter((c) => /^(sm:)?w-/.test(c)))).toEqual([
      ['w-3/4', 'sm:w-48'],
      ['w-full', 'sm:w-64'],
      ['w-1/2', 'sm:w-40'],
    ]);
  });

  it.each([
    ['en', 'Contributions', ['Date', 'Goal', 'Project', 'Duration', 'Note', 'Actions']],
    ['uk', 'Внески', ['Дата', 'Ціль', 'Проєкт', 'Тривалість', 'Нотатка', 'Дії']],
  ] as const)('is named by the %s page title with six headers (AC-3)', (locale, title, headers) => {
    renderWithI18n(
      <>
        <h1 id={PAGE_TITLE_ID}>{title}</h1>
        <ContributionTableFallback />
      </>,
      locale,
    );

    expect(screen.getByRole('table', { name: title })).toBeInTheDocument();
    expect(screen.getAllByRole('columnheader').map((th) => th.textContent)).toEqual([...headers]);
  });
});
