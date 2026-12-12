import { render, screen, within } from '@testing-library/react';
import { TestProviders } from '@/test/render-with-i18n';
import type { ProgressEvent } from '../../types';
import { GoalProgressHistoryTable } from './goal-progress-history-table';

const event = (extra: Partial<ProgressEvent> = {}): ProgressEvent => ({
  id: 'e-1',
  previousProgress: 65,
  newProgress: 72,
  note: 'Long run',
  occurredAt: '2026-11-27T16:42:00.000Z',
  timeZone: 'Europe/Kyiv',
  finalized: false,
  ...extra,
});

function renderTable(events: ProgressEvent[], locale: 'en' | 'uk' = 'en') {
  return render(
    <TestProviders locale={locale}>
      <h2 id="progress-history-title">Progress History</h2>
      <GoalProgressHistoryTable events={events} locale={locale} />
    </TestProviders>,
  );
}
const WARNING_COLOR = /(text|bg|border)-(red|destructive|warning|danger|amber|orange)/;
const bodyRows = () => screen.getAllByRole('row').slice(1);

describe('GoalProgressHistoryTable columns (US-05-04-web AC-1, AC-6)', () => {
  it('is named by the heading and has the four column headers (AC-1)', () => {
    renderTable([event()]);

    const table = screen.getByRole('table', { name: 'Progress History' });
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((header) => header.textContent),
    ).toEqual(['Date and time', 'Progress', 'Change', 'Note']);
  });

  it('names the columns in uk (AC-6)', () => {
    renderTable([event()], 'uk');

    expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual([
      'Дата й час',
      'Прогрес',
      'Зміна',
      'Нотатка',
    ]);
  });

  it('hides the Change column below sm and the Note column below lg (AC-6)', () => {
    renderTable([event()]);

    const [date, progress, change, note] = screen.getAllByRole('columnheader');
    expect(date).not.toHaveClass('hidden');
    expect(progress).not.toHaveClass('hidden');
    expect(change).toHaveClass('hidden', 'sm:table-cell');
    expect(note).toHaveClass('hidden', 'lg:table-cell');
    const cells = within(bodyRows()[0] as HTMLElement).getAllByRole('cell');
    expect(cells[1]).toHaveClass('hidden', 'sm:table-cell');
    expect(cells[2]).toHaveClass('hidden', 'lg:table-cell');
  });
});

describe('GoalProgressHistoryTable rows (US-05-04-web AC-1, AC-3, AC-6)', () => {
  it('keeps the order it is given and adds no row action (AC-1)', () => {
    renderTable([event({ id: 'e-2', newProgress: 80 }), event({ id: 'e-1' })]);

    expect(bodyRows()).toHaveLength(2);
    expect(within(bodyRows()[0] as HTMLElement).getAllByText('80%').length).toBeGreaterThan(0);
    expect(screen.queryAllByRole('link')).toHaveLength(0);
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  it('makes the date the row header, in a time element, in the Event zone (AC-1)', () => {
    renderTable([event()]);

    const header = within(bodyRows()[0] as HTMLElement).getByRole('rowheader');
    const time = header.querySelector('time');
    expect(time).toHaveAttribute('datetime', '2026-11-27T16:42:00.000Z');
    expect(time).toHaveTextContent('Nov 27, 2026, 6:42 PM');
    expect(header).toHaveAttribute('scope', 'row');
  });

  it('shows the same instant in the zone of each Event, not the browser zone (AC-1)', () => {
    renderTable([event(), event({ id: 'e-2', timeZone: 'America/New_York' })]);

    const times = screen.getAllByRole('rowheader').map((header) => header.querySelector('time'));
    expect(times.map((time) => time?.textContent)).toEqual([
      'Nov 27, 2026, 6:42 PM',
      'Nov 27, 2026, 11:42 AM',
    ]);
  });

  it('shows the date in uk (AC-6)', () => {
    renderTable([event()], 'uk');

    expect(screen.getByRole('rowheader').querySelector('time')).toHaveTextContent(
      '27 лист. 2026 р., 18:42',
    );
  });

  it('reads the progress as from and to with sr-only words and a hidden arrow (AC-1)', () => {
    renderTable([event()]);

    const cell = within(bodyRows()[0] as HTMLElement).getAllByRole('cell')[0] as HTMLElement;
    expect(within(cell).getByText('from')).toHaveClass('sr-only');
    expect(within(cell).getByText('to')).toHaveClass('sr-only');
    expect(within(cell).getByText('65%')).toBeInTheDocument();
    expect(within(cell).getByText('72%')).toBeInTheDocument();
    expect(cell.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it.each([
    [65, 72, '+7%'],
    [72, 67, '-5%'],
    [10, 10, '0%'],
    [0, 100, '+100%'],
  ])('shows the change of %i to %i as %s, with no warning color (AC-1)', (from, to, change) => {
    renderTable([event({ previousProgress: from, newProgress: to })]);

    const row = bodyRows()[0] as HTMLElement;
    const shown = within(row).getAllByText(change);
    expect(shown).toHaveLength(2);
    for (const node of shown) {
      expect(node.className).not.toMatch(WARNING_COLOR);
      expect(node.closest('td')?.className ?? '').not.toMatch(WARNING_COLOR);
    }
  });

  it('puts the Change under the progress below sm with an sr-only "Change:" (AC-6)', () => {
    renderTable([event()]);

    const cell = within(bodyRows()[0] as HTMLElement).getAllByRole('cell')[0] as HTMLElement;
    const line = cell.querySelector('p.data-table-meta');
    expect(line).toHaveClass('sm:hidden');
    expect(line).toHaveTextContent('Change: +7%');
    expect(within(line as HTMLElement).getByText('Change:')).toHaveClass('sr-only');
  });

  it('says "Зміна:" in uk (AC-6)', () => {
    renderTable([event()], 'uk');

    expect(screen.getByText('Зміна:')).toHaveClass('sr-only');
  });

  it('shows the whole Note in the Note column and under the date below lg, wrapping a long word (AC-1, AC-6)', () => {
    const note = `${'x'.repeat(300)} and more`;
    renderTable([event({ note })]);

    const row = bodyRows()[0] as HTMLElement;
    const header = within(row).getByRole('rowheader');
    const under = header.querySelector('p.data-table-meta');
    expect(under).toHaveClass('lg:hidden');
    expect(under).toHaveTextContent(note);
    const cell = within(row).getAllByRole('cell')[2] as HTMLElement;
    expect(cell.querySelector('.wrap-anywhere')).toHaveTextContent(note);
    expect(cell.textContent).toBe(note);
  });

  it('shows an aria-hidden dash for no Note and no Note line under the date (AC-1)', () => {
    renderTable([event({ note: null })]);

    const row = bodyRows()[0] as HTMLElement;
    expect(within(row).getByText('—')).toHaveAttribute('aria-hidden', 'true');
    expect(within(row).getByRole('rowheader').querySelector('p.data-table-meta')).toBeNull();
  });

  it('puts the Finalized badge under the date of a finalized Event only (AC-3)', () => {
    renderTable([event({ id: 'e-2', finalized: true }), event({ id: 'e-1', finalized: false })]);

    const [first, second] = screen.getAllByRole('rowheader');
    expect(within(first as HTMLElement).getByText('Finalized')).toHaveClass('badge');
    expect(within(second as HTMLElement).queryByText('Finalized')).toBeNull();
    expect(screen.getAllByText('Finalized')).toHaveLength(1);
  });

  it('says "Фіналізовано" in uk (AC-3, AC-6)', () => {
    renderTable([event({ finalized: true })], 'uk');

    expect(screen.getByText('Фіналізовано')).toHaveClass('badge');
  });

  it('makes the row header focusable by script only, with the focus ring (AC-2, C1)', () => {
    renderTable([event()]);

    const header = screen.getByRole('rowheader');
    expect(header).toHaveAttribute('tabindex', '-1');
    expect(header).toHaveClass('focus-ring');
  });
});
