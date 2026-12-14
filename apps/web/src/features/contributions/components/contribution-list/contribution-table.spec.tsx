import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PAGE_TITLE_ID } from '@/components/ui/page-header';
import { renderWithI18n } from '@/test/render-with-i18n';
import type {
  ContributionListItem,
  DeleteContributionValue,
  EditContributionValue,
  RestoreContributionValue,
} from '../../types';
import { ContributionTable } from './contribution-table';
import { DeleteContributionContext } from '../delete-contribution-context';
import { EditContributionContext } from '../edit-contribution-context';
import { RestoreContributionContext } from '../restore-contribution-context';

const row = (n: number, extra: Partial<ContributionListItem> = {}): ContributionListItem => ({
  id: `c-${n}`,
  date: '2026-11-23',
  durationMinutes: 150,
  note: 'Morning run',
  goal: { id: `g-${n}`, name: `Goal ${n}`, archived: false, completed: false },
  project: { id: 'p-1', name: 'Health Plan', archived: false },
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
const deleteOpen = vi.fn<DeleteContributionValue['open']>();
const restore = vi.fn<RestoreContributionValue['restore']>();

/** Edit is offered by the owner above the table: `value.open` is a function, or `null` while today is unreadable. */
function render(
  rows: ContributionListItem[],
  locale: 'en' | 'uk' = 'en',
  value: EditContributionValue = { open: null },
) {
  return renderWithI18n(
    <EditContributionContext value={value}>
      <DeleteContributionContext value={{ open: deleteOpen }}>
        <RestoreContributionContext value={{ restore, pending: null }}>
          <h1 id={PAGE_TITLE_ID}>{TITLES[locale]}</h1>
          <ContributionTable locale={locale} contributions={rows} />
        </RestoreContributionContext>
      </DeleteContributionContext>
    </EditContributionContext>,
    locale,
  );
}
beforeEach(() => {
  open.mockReset();
  deleteOpen.mockReset();
  restore.mockReset();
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
    render([
      row(1, {
        goal: { id: 'g-1', name, archived: false, completed: false },
        note: '  <b>Hi</b>  ',
      }),
    ]);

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

  it('shows no action on a finalized row, and only Delete on an open row, while no Edit is offered (AC-5, D-04-10, US-04-08-web AC-1)', () => {
    render([row(1, { weekFinalized: true }), row(2)]);

    const [finalized, opened] = bodyRows() as [HTMLElement, HTMLElement];
    expect(within(finalized).queryByRole('button')).toBeNull();
    expect(within(opened).getAllByRole('button')).toHaveLength(1);
    expect(within(opened).getByRole('button', { name: /^Delete:/ })).toBeVisible();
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
        expect(within(tr).getAllByRole('button')).toHaveLength(2); // Edit and Delete
      }
    },
  );

  it.each([
    ['a finalized week', { weekFinalized: true }],
    ['an archived Goal', { goal: { id: 'g-1', name: 'Goal 1', archived: true, completed: false } }],
    ['an archived Project', { project: { id: 'p-1', name: 'Health Plan', archived: true } }],
  ])('gives the row of %s no Edit action (AC-1, CON-AC-18, CON-AC-26)', (_name, extra) => {
    render([row(1, extra), row(2)], 'en', { open });

    const [first, second] = bodyRows() as [HTMLElement, HTMLElement];
    expect(within(first).queryByRole('button', { name: /^Edit:/ })).toBeNull();
    if (!('weekFinalized' in extra)) {
      expect(within(first).getByText(/archived$/)).toBeVisible();
      expect(
        within(first).getByRole('button', { name: /^Restore (Goal|Project) “/ }),
      ).toBeVisible();
    }
    expect(within(second).getByRole('button', { name: NAMES.en[1] })).toBeVisible();
  });

  it('gives no row an Edit action when the owner offers none (today unreadable) (AC-1)', () => {
    render([row(1), row(2)], 'en', { open: null });

    expect(screen.queryAllByRole('button', { name: /^Edit:/ })).toHaveLength(0);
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
    render(
      [row(1, { goal: { id: 'g-1', name: 'Edit: 1 h', archived: false, completed: false } })],
      'uk',
      { open },
    );

    expect(
      screen.getByRole('button', { name: 'Редагувати: 2 год 30 хв, 23 лист. 2026 р., Edit: 1 h' }),
    ).toBeVisible();
  });
});

const DELETE_NAMES = {
  en: ['Delete: 2 h 30 min, Nov 23, 2026, Goal 1', 'Delete: 2 h 30 min, Nov 23, 2026, Goal 2'],
  uk: [
    'Видалити: 2 год 30 хв, 23 лист. 2026 р., Goal 1',
    'Видалити: 2 год 30 хв, 23 лист. 2026 р., Goal 2',
  ],
} as const;

describe('ContributionTable Delete action (US-04-08-web AC-1)', () => {
  it.each(['en', 'uk'] as const)(
    'gives each open row a Delete icon button named with its duration, date and Goal in %s, after Edit in .data-table-actions (AC-1, CON-AC-18)',
    (locale) => {
      render([row(1), row(2)], locale, { open });

      for (const [tr, name] of [
        [bodyRows()[0], DELETE_NAMES[locale][0]],
        [bodyRows()[1], DELETE_NAMES[locale][1]],
      ] as [HTMLElement, string][]) {
        const button = within(tr).getByRole('button', { name });
        expect(button).toHaveAttribute('aria-haspopup', 'dialog');
        expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
        expect(button.closest('.data-table-actions')).not.toBeNull();
        expect(cells(tr).at(-1)).toContainElement(button);
        const [edit, remove] = within(tr).getAllByRole('button');
        expect(remove).toBe(button);
        expect(edit?.compareDocumentPosition(button)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
      }
    },
  );

  it('shows Delete while the owner offers no Edit (the api today is unreadable) (AC-1)', () => {
    render([row(1)], 'en', { open: null });

    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.getByRole('button', { name: DELETE_NAMES.en[0] })).toBeVisible();
  });

  it.each([
    ['a finalized week', { weekFinalized: true }],
    ['an archived Goal', { goal: { id: 'g-1', name: 'Goal 1', archived: true, completed: false } }],
    ['an archived Project', { project: { id: 'p-1', name: 'Health Plan', archived: true } }],
  ])(
    'gives the row of %s no Delete action, its badge unchanged (AC-1, CON-AC-26)',
    (_name, extra) => {
      render([row(1, extra), row(2)], 'en', { open });

      const [first, second] = bodyRows() as [HTMLElement, HTMLElement];
      expect(within(first).queryByRole('button', { name: /^Delete:/ })).toBeNull();
      if (!('weekFinalized' in extra)) {
        expect(within(first).getByText(/archived$/)).toBeVisible();
        expect(within(first).getAllByRole('button')).toHaveLength(1);
      }
      expect(within(second).getByRole('button', { name: DELETE_NAMES.en[1] })).toBeVisible();
      expect(screen.queryAllByText('Finalized')).toHaveLength('weekFinalized' in extra ? 1 : 0);
    },
  );

  it('hands the row and the clicked button to the Delete owner, not the Edit owner (AC-1, AC-2)', async () => {
    const user = userEvent.setup();
    let clicked: HTMLElement | null = null;
    deleteOpen.mockImplementation((_row, event) => {
      clicked = event.currentTarget;
    });
    render([row(1), row(2)], 'en', { open });

    await user.click(screen.getByRole('button', { name: DELETE_NAMES.en[1] }));

    expect(open).not.toHaveBeenCalled();
    expect(deleteOpen).toHaveBeenCalledTimes(1);
    expect(deleteOpen.mock.calls[0]?.[0]).toMatchObject({ id: 'c-2', version: 4 });
    expect(clicked).toBe(screen.getByRole('button', { name: DELETE_NAMES.en[1] }));
  });
});

describe('ContributionTable Restore (US-04-14-web AC-1, AC-2, AC-6)', () => {
  const archivedGoal = { goal: { id: 'g-1', name: 'Goal 1', archived: true, completed: false } };
  const archivedProject = { project: { id: 'p-1', name: 'Health Plan', archived: true } };

  it.each([
    ['an archived Goal', archivedGoal, 'Goal archived', 'Restore Goal “Goal 1”'],
    ['an archived Project', archivedProject, 'Project archived', 'Restore Project “Health Plan”'],
    [
      'both archived',
      { ...archivedGoal, ...archivedProject },
      'Goal and project archived',
      'Restore Project “Health Plan”',
    ],
  ])(
    'shows the badge and only the Restore button of %s under the Goal name, no Edit or Delete (AC-1, AC-2)',
    (_name, extra, badge, name) => {
      render([row(1, extra), row(2)], 'en', { open });

      const [first, second] = bodyRows() as [HTMLElement, HTMLElement];
      const header = within(first).getByRole('rowheader');
      expect(header).toContainElement(within(first).getByText(badge));
      expect(header).toContainElement(within(first).getByRole('button', { name }));
      expect(within(first).getAllByRole('button')).toHaveLength(1);
      expect(within(first).queryByRole('button', { name: /^(Edit|Delete):/ })).toBeNull();
      expect(within(second).queryByText(/archived/)).toBeNull();
      expect(within(second).getAllByRole('button')).toHaveLength(2);
    },
  );

  it('keeps only the Finalized badge, no Restore, no action, on a finalized row whatever is archived (AC-6, CON-AC-28)', () => {
    render([
      row(1, { weekFinalized: true, ...archivedGoal, ...archivedProject }),
      row(2, { weekFinalized: true, ...archivedGoal }),
    ]);

    for (const tr of bodyRows()) {
      expect(within(tr).getByText('Finalized')).toBeVisible();
      expect(within(tr).queryByText(/archived/)).toBeNull();
      expect(within(tr).queryAllByRole('button')).toHaveLength(0);
    }
  });

  it('hands the row, the target and the clicked button to the Restore owner (AC-1)', async () => {
    const user = userEvent.setup();
    let clicked: HTMLElement | null = null;
    restore.mockImplementation((_row, _target, event) => {
      clicked = event.currentTarget;
    });
    render([row(1, archivedGoal)]);

    await user.click(screen.getByRole('button', { name: 'Restore Goal “Goal 1”' }));

    expect(restore).toHaveBeenCalledTimes(1);
    expect(restore.mock.calls[0]?.[0]).toMatchObject({ id: 'c-1', goal: { id: 'g-1' } });
    expect(restore.mock.calls[0]?.[1]).toBe('goal');
    expect(clicked).toBe(screen.getByRole('button', { name: 'Restore Goal “Goal 1”' }));
  });

  it('words the archived row in uk (AC-1, AC-2)', () => {
    render([row(1, archivedGoal)], 'uk');

    expect(screen.getByText('Ціль в архіві')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Відновити ціль «Goal 1»' })).toBeVisible();
  });
});

describe('ContributionTable Completed Goal (US-05-17-web AC-1, AC-4, D-05-16, D-05-25)', () => {
  const completedGoal = { goal: { id: 'g-1', name: 'Goal 1', archived: false, completed: true } };

  it.each([
    ['en', 'Completed'],
    ['uk', 'Виконана'],
  ] as const)(
    'shows the %s Completed badge under the Goal name and no button on the row (AC-1)',
    (locale, badge) => {
      render([row(1, completedGoal), row(2)], locale, { open });

      const [first, second] = bodyRows() as [HTMLElement, HTMLElement];
      const header = within(first).getByRole('rowheader');
      const text = within(first).getByText(badge);
      expect(text).toHaveClass('badge', 'badge-info');
      expect(header).toContainElement(text);
      expect(within(first).queryAllByRole('button')).toHaveLength(0);
      expect(within(second).queryByText(badge)).toBeNull();
      expect(within(second).getAllByRole('button')).toHaveLength(2);
    },
  );

  it('offers Edit and Delete again, and no badge, once the Goal is reopened (AC-1)', () => {
    const reopened = { goal: { id: 'g-1', name: 'Goal 1', archived: false, completed: false } };
    render([row(1, reopened)], 'en', { open });

    expect(screen.queryByText('Completed')).toBeNull();
    expect(screen.getAllByRole('button')).toHaveLength(2);
  });

  it('shows Finalized only on a finalized Completed row (AC-4)', () => {
    render([row(1, { weekFinalized: true, ...completedGoal })]);

    expect(screen.getByText('Finalized')).toBeVisible();
    expect(screen.queryByText('Completed')).toBeNull();
  });

  it('shows the archived badge and its Restore button, not Completed, on an archived Completed row (AC-4)', () => {
    const archivedCompleted = {
      goal: { id: 'g-1', name: 'Goal 1', archived: true, completed: true },
    };
    render([row(1, archivedCompleted)]);

    expect(screen.getByText('Goal archived')).toBeVisible();
    expect(screen.queryByText('Completed')).toBeNull();
    expect(screen.getByRole('button', { name: 'Restore Goal “Goal 1”' })).toBeVisible();
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });
});
