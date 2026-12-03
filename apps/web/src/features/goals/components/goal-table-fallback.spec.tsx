import { screen } from '@testing-library/react';
import { PAGE_TITLE_ID } from '@/components/ui/page-header';
import { renderWithI18n } from '@/test/render-with-i18n';
import { GoalTableFallback } from './goal-table-fallback';

const rows = (container: HTMLElement) => [...container.querySelectorAll('tbody tr')];

describe('GoalTableFallback', () => {
  it.each([
    ['en', 'Loading…'],
    ['uk', 'Завантаження…'],
  ] as const)('announces a %s loading status inside a busy frame (AC-5)', (locale, text) => {
    const { container } = renderWithI18n(<GoalTableFallback />, locale);

    expect(screen.getByRole('status')).toHaveTextContent(text);
    expect(screen.getByRole('status')).toHaveClass('sr-only');
    expect(container.querySelector('[aria-busy="true"]')).toBeInTheDocument();
  });

  it('draws the frame with its header row and three skeleton rows using the shared class (AC-5)', () => {
    const { container } = renderWithI18n(<GoalTableFallback />);

    expect(container.querySelectorAll('thead tr')).toHaveLength(1);
    expect(container.querySelector('thead tr')).toHaveClass('data-table-head');
    expect(container.querySelector('.data-table-card')).toBeInTheDocument();
    expect(container.querySelector('table')).toHaveClass('data-table');
    expect(rows(container)).toHaveLength(3);
    for (const row of rows(container)) {
      expect(row).toHaveClass('data-table-skeleton-row');
      expect(row.querySelectorAll('.skeleton').length).toBeGreaterThanOrEqual(3);
    }
  });

  it('shows no real Goal data or action (AC-5)', () => {
    renderWithI18n(<GoalTableFallback />);

    expect(screen.queryAllByRole('link')).toHaveLength(0);
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  it('mirrors the cell hide classes of the table: Project xl, Status lg, Progress sm (AC-5)', () => {
    const { container } = renderWithI18n(<GoalTableFallback />);

    for (const row of rows(container)) {
      const tds = row.querySelectorAll('td');
      expect(tds).toHaveLength(6);
      expect(tds[1]).toHaveClass('hidden', 'xl:table-cell');
      expect(tds[3]).toHaveClass('hidden', 'lg:table-cell');
      expect(tds[4]).toHaveClass('hidden', 'sm:table-cell');
      expect(tds[0]).not.toHaveClass('hidden');
      expect(tds[2]).not.toHaveClass('hidden');
      expect(tds[5]).not.toHaveClass('hidden');
    }
  });

  it('sizes name bars by percentage below sm and fixed widths from sm (AC-5)', () => {
    const { container } = renderWithI18n(<GoalTableFallback />);

    const bars = rows(container).map((row) => row.querySelector('td .skeleton')!);
    expect(bars.map((bar) => [...bar.classList].filter((c) => /^(sm:)?w-/.test(c)))).toEqual([
      ['w-3/4', 'sm:w-48'],
      ['w-full', 'sm:w-64'],
      ['w-1/2', 'sm:w-40'],
    ]);
  });

  it.each([
    ['en', ['Name', 'Project', 'Priority', 'Status', 'Progress', 'Actions']],
    ['uk', ['Назва', 'Проєкт', 'Пріоритет', 'Статус', 'Прогрес', 'Дії']],
  ] as const)('is named by the %s page title with six column headers (AC-5)', (locale, headers) => {
    const title = locale === 'en' ? 'Goals' : 'Цілі';
    renderWithI18n(
      <>
        <h1 id={PAGE_TITLE_ID}>{title}</h1>
        <GoalTableFallback />
      </>,
      locale,
    );

    expect(screen.getByRole('table', { name: title })).toHaveAttribute(
      'aria-labelledby',
      PAGE_TITLE_ID,
    );
    expect(screen.getAllByRole('columnheader').map((th) => th.textContent)).toEqual([...headers]);
    expect(screen.queryAllByRole('rowheader')).toHaveLength(0);
  });
});
