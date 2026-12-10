import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PAGE_TITLE_ID } from '@/components/ui/page-header';
import { renderWithI18n } from '@/test/render-with-i18n';
import type { ContributionListItem, EditContributionValue } from '../types';
import { ContributionTable } from './contribution-table';
import { EditContributionContext } from './edit-contribution-context';

const row = (n: number, extra: Partial<ContributionListItem> = {}): ContributionListItem => ({
  id: `c-${n}`,
  date: '2026-11-23',
  durationMinutes: 150,
  note: 'Morning run',
  goal: { id: `g-${n}`, name: `Goal ${n}`, archived: false },
  project: { name: 'Health Plan', archived: false },
  version: 4,
  weekFinalized: false,
  ...extra,
});

const TITLES = { en: 'Contributions', uk: 'Внески' } as const;
const HEADERS = {
  en: ['Date', 'Goal', 'Project', 'Duration', 'Note', 'Actions'],
  uk: ['Дата', 'Ціль', 'Проєкт', 'Тривалість', 'Нотатка', 'Дії'],
} as const;

const open = vi.fn<NonNullable<EditContributionValue['open']>>();

/** Edit is offered by the owner above the table: `value.open` is a function, or `null` while today is unreadable. */
function render(
  rows: ContributionListItem[],
  locale: 'en' | 'uk' = 'en',
  value: EditContributionValue = { open: null },
) {
  return renderWithI18n(
    <EditContributionContext value={value}>
      <h1 id={PAGE_TITLE_ID}>{TITLES[locale]}</h1>
      <ContributionTable locale={locale} contributions={rows} />
    </EditContributionContext>,
    locale,
  );
}
beforeEach(() => {
  open.mockReset();
});
const bodyRows = () => screen.getAllByRole('row').slice(1);
const cells = (tr: HTMLElement) => within(tr).getAllByRole('cell');
const squash = (text: string | null) => (text ?? '').replace(/\s+/g, ' ').trim();

describe('ContributionTable', () => {
  it.each(['en', 'uk'] as const)(
    'is a table named by the %s page title with the six column headers (AC-1)',
    (locale) => {
      render([row(1)], locale);

      expect(screen.getByRole('table', { name: TITLES[locale] })).toBeInTheDocument();
      expect(screen.getAllByRole('columnheader').map((th) => th.textContent)).toEqual([
        ...HEADERS[locale],
      ]);
    },
  );

  it('keeps the API order and never sorts again (AC-1, ADR-018)', () => {
    render([
      row(2, { date: '2026-11-20' }),
      row(1, { date: '2026-11-23' }),
      row(3, { date: '2026-11-21' }),
    ]);

    expect(bodyRows().map((tr) => within(tr).getByRole('rowheader').textContent)).toEqual([
      expect.stringContaining('Goal 2'),
      expect.stringContaining('Goal 1'),
      expect.stringContaining('Goal 3'),
    ]);
  });

  it('makes the Goal cell the row header with a link to Goal Details (AC-1)', () => {
    render([row(1)]);

    const header = within(bodyRows()[0] as HTMLElement).getByRole('rowheader');
    expect(header).toHaveAttribute('scope', 'row');
    expect(within(header).getByRole('link', { name: 'Goal 1' })).toHaveAttribute(
      'href',
      '/en/goals/g-1',
    );
  });

  it('links to the Goal in the page language (AC-1)', () => {
    render([row(1)], 'uk');

    expect(screen.getByRole('link', { name: 'Goal 1' })).toHaveAttribute('href', '/uk/goals/g-1');
  });

  it.each([
    ['en', 'Nov 23, 2026', '2 h 30 min'],
    ['uk', '23 лист. 2026 р.', '2 год 30 хв'],
  ] as const)(
    'formats the date and the duration in %s (AC-1, ADR-020)',
    (locale, date, duration) => {
      render([row(1)], locale);

      const [dateCell, projectCell, durationCell] = [0, 1, 2].map(
        (i) => cells(bodyRows()[0] as HTMLElement)[i] as HTMLElement,
      );
      expect(squash(dateCell.textContent)).toBe(date);
      expect(projectCell).toHaveTextContent('Health Plan');
      expect(squash(durationCell.textContent)).toBe(duration);
      expect(
        squash(within(bodyRows()[0] as HTMLElement).getByRole('rowheader').textContent),
      ).toContain(`${date} · ${duration}`);
    },
  );

  it('shows names and notes as authored, long unbroken ones wrapping (AC-1, AC-6)', () => {
    const name = 'A'.repeat(120);
    render([row(1, { goal: { id: 'g-1', name, archived: false }, note: '  <b>Hi</b>  ' })]);

    expect(screen.getByRole('link', { name })).toHaveClass('wrap-anywhere');
    expect(screen.getAllByText('<b>Hi</b>', { exact: false }).length).toBeGreaterThan(0);
    expect(screen.queryByRole('strong')).toBeNull();
  });

  it('shows an aria-hidden dash for an empty note and no note line below xl (AC-1, AC-6)', () => {
    const { container } = render([row(1, { note: null })]);

    const dashes = [...container.querySelectorAll('span[aria-hidden="true"]')].filter(
      (el) => el.textContent === '—',
    );
    expect(dashes).toHaveLength(1);
    expect(container.querySelector('.line-clamp-2.xl\\:hidden')).toBeNull();
  });

  it('shows the note in the Note cell and as a clamped muted line below xl (AC-1, AC-6)', () => {
    const { container } = render([row(1)]);

    const noteCell = container.querySelector('td.xl\\:table-cell');
    expect(noteCell).toHaveTextContent('Morning run');
    expect(noteCell?.querySelector('.line-clamp-2')).not.toBeNull();
    const line = container.querySelector('th .data-table-meta.line-clamp-2');
    expect(line).toHaveTextContent('Morning run');
    expect(line).toHaveClass('xl:hidden');
  });

  it('carries the Project and the date and duration line below their breakpoints (AC-6)', () => {
    const { container } = render([row(1)]);

    const header = within(bodyRows()[0] as HTMLElement).getByRole('rowheader');
    const dateLine = header.querySelector('.sm\\:hidden');
    expect(dateLine).toHaveClass('text-xs', 'numeric');
    expect(dateLine).toHaveTextContent('Nov 23, 2026 · 2 h 30 min');
    expect(dateLine?.compareDocumentPosition(screen.getByRole('link'))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    const project = container.querySelector('th .data-table-meta.lg\\:hidden');
    expect(project).toHaveTextContent('Health Plan');
  });

  it('hides Date and Duration below sm, Project below lg, Note below xl, never Goal or Actions (AC-6)', () => {
    render([row(1)]);

    const tds = cells(bodyRows()[0] as HTMLElement);
    expect(tds).toHaveLength(5);
    expect(tds[0]).toHaveClass('hidden', 'sm:table-cell');
    expect(tds[1]).toHaveClass('hidden', 'lg:table-cell');
    expect(tds[2]).toHaveClass('hidden', 'sm:table-cell');
    expect(tds[3]).toHaveClass('hidden', 'xl:table-cell');
    expect(tds[4]).not.toHaveClass('hidden');
  });

  it('shows the Finalized badge under the Goal only for a finalized week, icon hidden (AC-5)', () => {
    const { container } = render([row(1, { weekFinalized: true }), row(2)]);
    const [finalized, open] = bodyRows() as [HTMLElement, HTMLElement];

    const badge = within(finalized).getByText('Finalized');
    expect(badge).toHaveClass('badge', 'badge-neutral');
    expect(badge.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(finalized.querySelector('th')).toContainElement(badge);
    expect(within(open).queryByText('Finalized')).toBeNull();
    expect(container.querySelectorAll('.badge')).toHaveLength(1);
  });

  it('words the badge in uk (AC-5)', () => {
    render([row(1, { weekFinalized: true })], 'uk');

    expect(screen.getByText('Фіналізовано')).toBeVisible();
  });

  it('shows no action in the Actions cell of a finalized and an open row while no Edit is offered (AC-5, D-04-10)', () => {
    render([row(1, { weekFinalized: true }), row(2)]);

    for (const tr of bodyRows()) {
      const actions = cells(tr).at(-1) as HTMLElement;
      expect(actions.querySelector('button, a')).toBeNull();
      expect(within(tr).queryByRole('button')).toBeNull();
    }
    expect(screen.getAllByRole('link')).toHaveLength(2);
  });
});

const NAMES = {
  en: ['Edit: 2 h 30 min, Nov 23, 2026, Goal 1', 'Edit: 2 h 30 min, Nov 23, 2026, Goal 2'],
  uk: [
    'Редагувати: 2 год 30 хв, 23 лист. 2026 р., Goal 1',
    'Редагувати: 2 год 30 хв, 23 лист. 2026 р., Goal 2',
  ],
} as const;

describe('ContributionTable Edit action (US-04-07-web AC-1)', () => {
  it.each(['en', 'uk'] as const)(
    'gives each open row one Edit icon button named with its duration, date and Goal in %s, inside .data-table-actions (AC-1, CON-AC-18)',
    (locale) => {
      render([row(1), row(2)], locale, { open });

      const [first, second] = bodyRows() as [HTMLElement, HTMLElement];
      for (const [tr, name] of [
        [first, NAMES[locale][0]],
        [second, NAMES[locale][1]],
      ] as const) {
        const button = within(tr).getByRole('button', { name });
        expect(button).toHaveAttribute('type', 'button');
        expect(button).toHaveAttribute('aria-haspopup', 'dialog');
        expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
        expect(button.closest('.data-table-actions')).not.toBeNull();
        expect(cells(tr).at(-1)).toContainElement(button);
        expect(within(tr).getAllByRole('button')).toHaveLength(1);
      }
    },
  );

  it.each([
    ['a finalized week', { weekFinalized: true }],
    ['an archived Goal', { goal: { id: 'g-1', name: 'Goal 1', archived: true } }],
    ['an archived Project', { project: { name: 'Health Plan', archived: true } }],
  ])('gives the row of %s no Edit action (AC-1, CON-AC-18, CON-AC-26)', (_name, extra) => {
    render([row(1, extra), row(2)], 'en', { open });

    const [first, second] = bodyRows() as [HTMLElement, HTMLElement];
    expect(within(first).queryByRole('button')).toBeNull();
    expect(within(second).getByRole('button', { name: NAMES.en[1] })).toBeVisible();
  });

  it('gives no row an Edit action when the owner offers none (today unreadable) (AC-1)', () => {
    render([row(1), row(2)], 'en', { open: null });

    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  it('hands the row and the clicked button to the owner on activation (AC-1, AC-2)', async () => {
    const user = userEvent.setup();
    let clicked: HTMLElement | null = null;
    open.mockImplementation((_row, event) => {
      clicked = event.currentTarget;
    });
    render([row(1), row(2)], 'en', { open });

    await user.click(screen.getByRole('button', { name: NAMES.en[1] }));

    expect(open).toHaveBeenCalledTimes(1);
    expect(open.mock.calls[0]?.[0]).toMatchObject({
      id: 'c-2',
      version: 4,
      durationMinutes: 150,
      date: '2026-11-23',
    });
    expect(clicked).toBe(screen.getByRole('button', { name: NAMES.en[1] }));
  });

  it('puts a user-authored Goal name into the name as it is, untranslated (AC-1, BR-032)', () => {
    render([row(1, { goal: { id: 'g-1', name: 'Edit: 1 h', archived: false } })], 'uk', { open });

    expect(
      screen.getByRole('button', { name: 'Редагувати: 2 год 30 хв, 23 лист. 2026 р., Edit: 1 h' }),
    ).toBeVisible();
  });
});
