import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { formatCalendarDate, formatDuration, type Locale } from '@/features/i18n';
import { renderWithI18n } from '@/test/render-with-i18n';
import type {
  ContributionListItem,
  DeleteContributionValue,
  EditContributionValue,
} from '../../types';
import { DeleteContributionContext } from '../delete-contribution-context';
import { EditContributionContext } from '../edit-contribution-context';
import { GoalContributionTable } from './goal-contribution-table';

const entry = (n: number, extra: Partial<ContributionListItem> = {}): ContributionListItem => ({
  id: `c-${n}`,
  date: `2026-11-${20 + n}`,
  durationMinutes: 30 * n,
  note: `Note ${n}`,
  version: 1,
  weekFinalized: false,
  goal: { id: 'g-1', name: 'Run', archived: false, completed: false },
  project: { id: 'p-1', name: 'Health Plan', archived: false },
  ...extra,
});
const HEADERS = {
  en: ['Date', 'Duration', 'Note', 'Actions'],
  uk: ['Дата', 'Тривалість', 'Нотатка', 'Дії'],
} as const;
const open = vi.fn<DeleteContributionValue['open']>();
const rowsOf = () => screen.getAllByRole('row').slice(1);
const openEdit = vi.fn<NonNullable<EditContributionValue['open']>>();
/** The Edit owner offers no action (`open: null`) unless a spec hands it one. */
const render = (
  entries: ContributionListItem[],
  locale: Locale = 'en',
  edit: EditContributionValue = { open: null },
) =>
  renderWithI18n(
    <EditContributionContext value={edit}>
      <DeleteContributionContext value={{ open }}>
        <GoalContributionTable locale={locale} entries={entries} />
      </DeleteContributionContext>
    </EditContributionContext>,
    locale,
  );

beforeEach(() => {
  open.mockReset();
  openEdit.mockReset();
});

describe('GoalContributionTable (US-04-11-web AC-1, US-05-18-web AC-1)', () => {
  it.each(['en', 'uk'] as const)(
    'has the %s columns Date, Duration, Note and Actions (AC-1)',
    (locale) => {
      render([entry(1)], locale);

      expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual([
        ...HEADERS[locale],
      ]);
      expect(screen.getByRole('columnheader', { name: HEADERS[locale][3] })).toHaveAttribute(
        'scope',
        'col',
      );
    },
  );

  it('is a table named by the section heading, inside no card of its own (AC-1)', () => {
    const { container } = render([entry(1)], 'en');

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
      render(entries, locale);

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
    render([entry(1, { note: 'x'.repeat(300) })], 'en');

    const cells = within(rowsOf()[0]!).getAllByRole('cell');
    const note = cells[cells.length - 2]!;
    expect(note).toHaveClass('hidden', 'sm:table-cell');
    expect(within(note).getByText('x'.repeat(300))).toHaveClass('line-clamp-2', 'wrap-anywhere');
  });

  it('repeats a present Note under the Date, shown only below sm (AC-1, Foundations → Mobile)', () => {
    render([entry(1)], 'en');

    const meta = within(screen.getByRole('rowheader')).getByText('Note 1');
    expect(meta).toHaveClass('data-table-meta', 'line-clamp-2', 'sm:hidden');
  });

  it('keeps whitespace-nowrap off every ancestor of the narrow-screen Note, the row header included (AC-1, R6)', () => {
    render([entry(1, { note: 'word '.repeat(60) })], 'en');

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
    const { container } = render([entry(1, { note: null })], 'en');

    const dash = screen.getByText('—');
    expect(dash).toHaveAttribute('aria-hidden', 'true');
    expect(dash).toHaveClass('text-muted-foreground');
    expect(container.querySelector('.data-table-meta')).toBeNull();
  });

  it('shows a Note as typed, never translated (AC-1)', () => {
    render([entry(1, { note: 'Run' })], 'uk');

    expect(screen.getAllByText('Run').length).toBeGreaterThan(0);
  });

  it('hides the Note header below sm (AC-1)', () => {
    render([entry(1)], 'en');

    expect(screen.getByRole('columnheader', { name: 'Note' })).toHaveClass(
      'hidden',
      'sm:table-cell',
    );
  });
});

describe('GoalContributionTable Actions column and Duration line (US-05-18-web AC-1)', () => {
  const NAME = {
    en: 'Delete: 30 min, Nov 21, 2026, Run',
    uk: 'Видалити: 30 хв, 21 лист. 2026 р., Run',
  } as const;

  it('puts the Actions header last, right-aligned, narrow only from sm (AC-1)', () => {
    render([entry(1)]);

    const header = screen.getByRole('columnheader', { name: 'Actions' });
    expect(header).toHaveClass('px-2', 'text-right', 'sm:w-24', 'sm:px-4');
    expect(screen.getAllByRole('columnheader').at(-1)).toBe(header);
  });

  it('hides the Duration header and cell below sm, the cell keeping its numeric nowrap (AC-1)', () => {
    render([entry(1)]);

    expect(screen.getByRole('columnheader', { name: 'Duration' })).toHaveClass(
      'hidden',
      'sm:table-cell',
    );
    const [duration] = within(rowsOf()[0]!).getAllByRole('cell');
    expect(duration).toHaveClass('hidden', 'sm:table-cell', 'numeric', 'whitespace-nowrap');
  });

  it.each(['en', 'uk'] as const)(
    'shows the %s Duration line under the Date, before the Note line, only below sm (AC-1)',
    (locale) => {
      render([entry(1)], locale);

      const header = within(rowsOf()[0]!).getByRole('rowheader');
      const line = header.querySelector('.data-table-figures');
      expect(line).toHaveClass('sm:hidden');
      expect(line?.tagName).toBe('P');
      expect(line).toHaveTextContent(formatDuration(locale, 30));
      expect(header.querySelector('.data-table-meta')).toHaveTextContent('Note 1');
      expect(
        line?.compareDocumentPosition(header.querySelector('.data-table-meta') as Element),
      ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
      expect(header.querySelector('span.block')?.compareDocumentPosition(line as Element)).toBe(
        Node.DOCUMENT_POSITION_FOLLOWING,
      );
    },
  );

  it('keeps the Duration line when the Note is empty (AC-1)', () => {
    const { container } = render([entry(1, { note: null })]);

    expect(container.querySelector('p.data-table-figures.sm\\:hidden')).toHaveTextContent('30 min');
  });

  it.each(['en', 'uk'] as const)(
    'gives an editable row one ghost icon Delete named with duration, date and Goal in %s (AC-1)',
    (locale) => {
      render([entry(1)], locale);

      const cells = within(rowsOf()[0]!).getAllByRole('cell');
      const actions = cells[cells.length - 1]!;
      expect(actions).toHaveClass('px-2', 'py-1.5', 'sm:px-4');
      expect(actions.querySelector('span.data-table-actions')).toBeInTheDocument();
      const button = within(actions).getByRole('button', { name: NAME[locale] });
      expect(button).toHaveAttribute('aria-haspopup', 'dialog');
      expect(button.querySelector('svg.lucide-trash-2')).toHaveAttribute('aria-hidden', 'true');
      expect(within(rowsOf()[0]!).getAllByRole('button')).toHaveLength(1);
    },
  );

  it('hands the row to the owner on a click (AC-1)', async () => {
    render([entry(1)]);

    await userEvent.setup().click(screen.getByRole('button', { name: NAME.en }));

    expect(open).toHaveBeenCalledTimes(1);
    expect(open.mock.calls[0]?.[0]).toMatchObject({ id: 'c-1', version: 1, durationMinutes: 30 });
  });

  it('reaches each Delete with Tab, in row order (AC-1)', async () => {
    render([entry(2), entry(1)]);
    const user = userEvent.setup();

    await user.tab();
    expect(screen.getAllByRole('button')[0]).toHaveFocus();
    await user.tab();
    expect(screen.getAllByRole('button')[1]).toHaveFocus();
    expect(screen.getAllByRole('button')[0]).toHaveAccessibleName(/Nov 22, 2026/);
    expect(screen.getAllByRole('button')[1]).toHaveAccessibleName(/Nov 21, 2026/);
  });
});

describe('GoalContributionTable read-only rows (US-05-18-web AC-2)', () => {
  const GOAL_ARCHIVED = { id: 'g-1', name: 'Run', archived: true, completed: false };
  const GOAL_COMPLETED = { id: 'g-1', name: 'Run', archived: false, completed: true };
  const PROJECT_ARCHIVED = { id: 'p-1', name: 'Health Plan', archived: true };
  const BADGE = {
    en: {
      finalized: 'Finalized',
      goal: 'Goal archived',
      project: 'Project archived',
      both: 'Goal and project archived',
      completed: 'Completed',
    },
    uk: {
      finalized: 'Фіналізовано',
      goal: 'Ціль в архіві',
      project: 'Проєкт в архіві',
      both: 'Ціль і проєкт в архіві',
      completed: 'Виконана',
    },
  } as const;
  const CASES = [
    ['a finalized week', { weekFinalized: true }, 'finalized'],
    ['an archived Goal', { goal: GOAL_ARCHIVED }, 'goal'],
    ['an archived Project', { project: PROJECT_ARCHIVED }, 'project'],
    ['an archived Goal and Project', { goal: GOAL_ARCHIVED, project: PROJECT_ARCHIVED }, 'both'],
    ['a Completed Goal', { goal: GOAL_COMPLETED }, 'completed'],
    [
      'a finalized week and an archived Goal (D-05-25: Finalized wins)',
      { weekFinalized: true, goal: GOAL_ARCHIVED },
      'finalized',
    ],
    [
      'an archived Goal that is also Completed (archived wins)',
      { goal: { ...GOAL_ARCHIVED, completed: true } },
      'goal',
    ],
  ] as const;

  it.each(CASES)('gives the row of %s no button and one badge, in en (AC-2)', (_n, extra, kind) => {
    const { container } = render([entry(1, extra)]);

    expect(screen.queryAllByRole('button')).toHaveLength(0);
    const header = within(rowsOf()[0]!).getByRole('rowheader');
    expect(container.querySelectorAll('.badge')).toHaveLength(1);
    expect(header.querySelectorAll('.badge')).toHaveLength(1);
    expect(within(header).getByText(BADGE.en[kind])).toBeVisible();
  });

  it.each(CASES)('words the badge of %s in uk (AC-2)', (_n, extra, kind) => {
    render([entry(1, extra)], 'uk');

    expect(within(screen.getByRole('rowheader')).getByText(BADGE.uk[kind])).toBeVisible();
  });

  it('offers no Restore Goal or Restore Project button on an archived row (D-05-29)', () => {
    render([entry(1, { goal: GOAL_ARCHIVED, project: PROJECT_ARCHIVED })]);

    expect(screen.queryByRole('button', { name: /Restore|Відновити/ })).toBeNull();
  });

  it('puts the wrapping badge last in the row header, in the tags line (AC-2)', () => {
    render([entry(1, { goal: GOAL_ARCHIVED, project: PROJECT_ARCHIVED })]);

    const header = screen.getByRole('rowheader');
    const tags = header.querySelector('span.data-table-tags');
    expect(tags).toHaveClass('mt-1.5');
    expect(header.lastElementChild).toBe(tags);
    const lock = within(header).getByText('Goal and project archived');
    expect(lock).not.toHaveClass('whitespace-nowrap');
    expect(tags).toContainElement(lock);
  });

  it('shows an editable row no badge (AC-2)', () => {
    const { container } = render([entry(1)]);

    expect(container.querySelector('.badge')).toBeNull();
    expect(container.querySelector('.data-table-tags')).toBeNull();
  });

  it('gives each row its own state in one table (AC-1, AC-2)', () => {
    render([entry(2), entry(1, { weekFinalized: true })]);

    expect(within(rowsOf()[0]!).getAllByRole('button')).toHaveLength(1);
    expect(within(rowsOf()[1]!).queryAllByRole('button')).toHaveLength(0);
    expect(within(rowsOf()[1]!).getByText('Finalized')).toBeVisible();
  });
});

describe('GoalContributionTable Edit action (US-05-19-web AC-1)', () => {
  const EDIT = {
    en: 'Edit: 30 min, Nov 21, 2026, Run',
    uk: 'Редагувати: 30 хв, 21 лист. 2026 р., Run',
  } as const;
  const DELETE = { en: /^Delete:/, uk: /^Видалити:/ } as const;
  const withEdit = { open: openEdit } satisfies EditContributionValue;

  it.each(['en', 'uk'] as const)(
    'gives an editable row Edit, then Delete, in the Actions cell, named in %s (AC-1)',
    (locale) => {
      render([entry(1)], locale, withEdit);

      const cells = within(rowsOf()[0]!).getAllByRole('cell');
      const actions = cells[cells.length - 1]!;
      const buttons = within(actions).getAllByRole('button');
      expect(buttons).toHaveLength(2);
      expect(buttons[0]).toHaveAccessibleName(EDIT[locale]);
      expect(buttons[0]).toHaveAttribute('aria-haspopup', 'dialog');
      expect(buttons[0]!.querySelector('svg.lucide-pencil')).toHaveAttribute('aria-hidden', 'true');
      expect(buttons[1]).toHaveAccessibleName(DELETE[locale]);
      expect(actions.querySelector('span.data-table-actions')).toContainElement(buttons[0]!);
      expect(actions.querySelector('span.data-table-actions')).toContainElement(buttons[1]!);
    },
  );

  it('keeps the Actions header classes with two icons (AC-1)', () => {
    render([entry(1)], 'en', withEdit);

    expect(screen.getByRole('columnheader', { name: 'Actions' })).toHaveClass(
      'px-2',
      'text-right',
      'sm:w-24',
      'sm:px-4',
    );
  });

  it('hands the row to the Edit owner on a click, not to Delete (AC-1)', async () => {
    render([entry(1)], 'en', withEdit);

    await userEvent.setup().click(screen.getByRole('button', { name: EDIT.en }));

    expect(openEdit).toHaveBeenCalledTimes(1);
    expect(openEdit.mock.calls[0]?.[0]).toMatchObject({ id: 'c-1', version: 1 });
    expect(open).not.toHaveBeenCalled();
  });

  it('reaches Edit before Delete with Tab, row by row (AC-1)', async () => {
    render([entry(2), entry(1)], 'en', withEdit);
    const user = userEvent.setup();

    const order: string[] = [];
    for (let step = 0; step < 4; step += 1) {
      await user.tab();
      order.push(document.activeElement?.getAttribute('aria-label') ?? '');
    }

    expect(order.map((name) => name.split(':')[0])).toEqual(['Edit', 'Delete', 'Edit', 'Delete']);
    expect(order[0]).toMatch(/Nov 22, 2026/);
    expect(order[2]).toMatch(/Nov 21, 2026/);
  });

  it('shows no Edit while the owner offers none, Delete alone stays (AC-1)', () => {
    render([entry(1)]);

    expect(screen.queryByRole('button', { name: /^Edit:/ })).toBeNull();
    expect(within(rowsOf()[0]!).getAllByRole('button')).toHaveLength(1);
  });

  it.each([
    ['a finalized week', { weekFinalized: true }],
    ['an archived Goal', { goal: { id: 'g-1', name: 'Run', archived: true, completed: false } }],
    ['an archived Project', { project: { id: 'p-1', name: 'Health Plan', archived: true } }],
    ['a Completed Goal', { goal: { id: 'g-1', name: 'Run', archived: false, completed: true } }],
  ] as const)('gives the row of %s neither Edit nor Delete, only its badge (AC-1)', (_n, extra) => {
    const { container } = render([entry(1, extra)], 'en', withEdit);

    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(container.querySelectorAll('.badge')).toHaveLength(1);
    expect(screen.queryByRole('button', { name: /Restore|Відновити/ })).toBeNull();
  });

  it('gives each row its own actions in one table (AC-1)', () => {
    render([entry(2), entry(1, { weekFinalized: true })], 'en', withEdit);

    expect(within(rowsOf()[0]!).getAllByRole('button')).toHaveLength(2);
    expect(within(rowsOf()[1]!).queryAllByRole('button')).toHaveLength(0);
  });
});
