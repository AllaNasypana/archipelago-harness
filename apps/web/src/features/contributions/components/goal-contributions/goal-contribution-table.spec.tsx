import { screen, within } from '@testing-library/react';
import { formatCalendarDate, formatDuration, type Locale } from '@/features/i18n';
import { renderWithI18n } from '@/test/render-with-i18n';
import type { LatestContribution } from '../../types';
import { GoalContributionTable } from './goal-contribution-table';

const entry = (n: number, extra: Partial<LatestContribution> = {}): LatestContribution => ({
  id: `c-${n}`,
  date: `2026-11-${20 + n}`,
  durationMinutes: 30 * n,
  note: `Note ${n}`,
  ...extra,
});
const HEADERS = {
  en: ['Date', 'Duration', 'Note'],
  uk: ['Дата', 'Тривалість', 'Нотатка'],
} as const;
const rowsOf = () => screen.getAllByRole('row').slice(1);

describe('GoalContributionTable (US-04-11-web AC-1)', () => {
  it.each(['en', 'uk'] as const)(
    'has the %s columns Date, Duration and Note, and no actions column (AC-1)',
    (locale) => {
      renderWithI18n(<GoalContributionTable locale={locale} entries={[entry(1)]} />, locale);

      expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual([
        ...HEADERS[locale],
      ]);
      expect(screen.queryAllByRole('button')).toHaveLength(0);
    },
  );

  it('is a table named by the section heading, inside no card of its own (AC-1)', () => {
    const { container } = renderWithI18n(
      <GoalContributionTable locale="en" entries={[entry(1)]} />,
    );

    const table = screen.getByRole('table');
    expect(table).toHaveAttribute('aria-labelledby', 'contributions-title');
    expect(table).toHaveClass('data-table');
    expect(container.querySelector('.data-table-card')).toBeNull();
    expect(container.querySelector('thead.data-table-head, .data-table-head')).toBeInTheDocument();
  });

  it.each(['en', 'uk'] as const)(
    'shows one row per entry, in order, with the %s Date as row header and the Duration (AC-1)',
    (locale: Locale) => {
      const entries = [entry(3), entry(2), entry(1)];
      renderWithI18n(<GoalContributionTable locale={locale} entries={entries} />, locale);

      expect(rowsOf()).toHaveLength(3);
      rowsOf().forEach((row, index) => {
        const { date, durationMinutes } = entries[index]!;
        const header = within(row).getByRole('rowheader');
        expect(header).toHaveAttribute('scope', 'row');
        expect(header).toHaveTextContent(formatCalendarDate(locale, date));
        expect(header).toHaveClass('numeric');
        expect(header).not.toHaveClass('whitespace-nowrap');
        expect(within(header).getByText(formatCalendarDate(locale, date))).toHaveClass(
          'block',
          'whitespace-nowrap',
        );
        expect(within(row).getAllByRole('cell')[0]).toHaveTextContent(
          formatDuration(locale, durationMinutes),
        );
      });
    },
  );

  it('shows the Note in its own cell, clamped and wrapped (AC-1)', () => {
    renderWithI18n(
      <GoalContributionTable locale="en" entries={[entry(1, { note: 'x'.repeat(300) })]} />,
    );

    const cells = within(rowsOf()[0]!).getAllByRole('cell');
    const note = cells[cells.length - 1]!;
    expect(note).toHaveClass('hidden', 'sm:table-cell');
    expect(within(note).getByText('x'.repeat(300))).toHaveClass('line-clamp-2', 'wrap-anywhere');
  });

  it('repeats a present Note under the Date, shown only below sm (AC-1, Foundations → Mobile)', () => {
    renderWithI18n(<GoalContributionTable locale="en" entries={[entry(1)]} />);

    const meta = within(screen.getByRole('rowheader')).getByText('Note 1');
    expect(meta).toHaveClass('data-table-meta', 'line-clamp-2', 'sm:hidden');
  });

  it('keeps whitespace-nowrap off every ancestor of the narrow-screen Note, the row header included (AC-1, R6)', () => {
    renderWithI18n(
      <GoalContributionTable locale="en" entries={[entry(1, { note: 'word '.repeat(60) })]} />,
    );

    const row = rowsOf()[0]!;
    const meta = within(screen.getByRole('rowheader')).getByText(/word/);
    expect(meta).not.toHaveClass('whitespace-nowrap');
    for (
      let node = meta.parentElement;
      node && node !== row.parentElement;
      node = node.parentElement
    ) {
      expect(node).not.toHaveClass('whitespace-nowrap');
    }
  });

  it('shows a muted hidden dash and no meta line for an empty Note (R6)', () => {
    const { container } = renderWithI18n(
      <GoalContributionTable locale="en" entries={[entry(1, { note: null })]} />,
    );

    const dash = screen.getByText('—');
    expect(dash).toHaveAttribute('aria-hidden', 'true');
    expect(dash).toHaveClass('text-muted-foreground');
    expect(container.querySelector('.data-table-meta')).toBeNull();
  });

  it('shows a Note as typed, never translated (AC-1)', () => {
    renderWithI18n(
      <GoalContributionTable locale="uk" entries={[entry(1, { note: 'Run' })]} />,
      'uk',
    );

    expect(screen.getAllByText('Run').length).toBeGreaterThan(0);
  });

  it('hides the Note header below sm (AC-1)', () => {
    renderWithI18n(<GoalContributionTable locale="en" entries={[entry(1)]} />);

    expect(screen.getByRole('columnheader', { name: 'Note' })).toHaveClass(
      'hidden',
      'sm:table-cell',
    );
  });
});
