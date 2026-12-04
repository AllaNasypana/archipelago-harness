import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { buttonVariants } from '@/components/ui/button-variants';
import { renderWithI18n } from '@/test/render-with-i18n';
import type { ProjectSummary } from '@/lib/api/get-project';
import { PAGE_TITLE_ID } from '@/components/ui/page-header';
import { ProjectTable } from './project-table';

const projects = [
  { id: 'id-b', name: 'Zeta', description: null, priority: 'P3', status: 'active', version: 1 },
  {
    id: 'id-a',
    name: 'Alpha Plan',
    description: 'x',
    priority: 'P1',
    status: 'archived',
    version: 2,
  },
  { id: 'id-c', name: 'Mid', description: null, priority: 'P2', status: 'active', version: 1 },
] as const;

const TITLES = { en: 'Projects', uk: 'Проєкти' } as const;
const HEADERS = {
  en: ['Name', 'Priority', 'Goals', 'Actions'],
  uk: ['Назва', 'Пріоритет', 'Цілі', 'Дії'],
} as const;

function render(
  locale: 'en' | 'uk' = 'en',
  showArchivedBadge = false,
  status: 'active' | 'archived' | 'all' = 'active',
  rows: readonly ProjectSummary[] = projects,
  goalCounts: ReadonlyMap<string, number> = new Map(),
) {
  return renderWithI18n(
    <>
      <h1 id={PAGE_TITLE_ID}>{TITLES[locale]}</h1>
      <ProjectTable
        locale={locale}
        projects={[...rows]}
        goalCounts={goalCounts}
        showArchivedBadge={showArchivedBadge}
        status={status}
      />
    </>,
    locale,
  );
}
const bodyRows = () => screen.getAllByRole('row').slice(1);

describe('ProjectTable', () => {
  it.each(['en', 'uk'] as const)(
    'has the four %s column headers in order (AC-1, AC-7)',
    (locale) => {
      render(locale);

      expect(screen.getAllByRole('columnheader').map((th) => th.textContent)).toEqual([
        ...HEADERS[locale],
      ]);
      for (const th of screen.getAllByRole('columnheader')) {
        expect(th).toHaveAttribute('scope', 'col');
      }
    },
  );

  it('keeps the given order, never re-sorting (AC-1)', () => {
    render();

    expect(bodyRows()).toHaveLength(3);
    expect(bodyRows().map((row) => within(row).getByRole('rowheader').textContent)).toEqual([
      expect.stringContaining('Zeta'),
      expect.stringContaining('Alpha Plan'),
      expect.stringContaining('Mid'),
    ]);
  });

  it('links the Name to the details page with the locale prefix (AC-1)', () => {
    render('uk');

    expect(screen.getByRole('link', { name: 'Alpha Plan' })).toHaveAttribute(
      'href',
      '/uk/projects/id-a',
    );
  });

  it.each([
    ['en', 'View Alpha Plan'],
    ['uk', 'Переглянути Alpha Plan'],
  ] as const)('gives each row a %s View link named with the project (AC-1)', (locale, name) => {
    render(locale);

    expect(screen.getByRole('link', { name })).toHaveAttribute('href', `/${locale}/projects/id-a`);
    expect(screen.getAllByRole('link', { name: /^(View|Переглянути) / })).toHaveLength(3);
  });

  it('shows the priority badge and Goals 0 in every row (AC-1)', () => {
    render();

    const rows = bodyRows();
    expect(within(rows[0]!).getByText('P3')).toBeVisible();
    expect(within(rows[1]!).getByText('P1')).toBeVisible();
    expect(within(rows[2]!).getByText('P2')).toBeVisible();
    for (const row of rows) {
      expect(
        within(row)
          .getAllByRole('cell')
          .some((cell) => cell.textContent === '0'),
      ).toBe(true);
    }
  });

  it.each([
    ['en', 'Edit Zeta', 'Edit Mid', 'id-b', 'id-c'],
    ['uk', 'Редагувати Zeta', 'Редагувати Mid', 'id-b', 'id-c'],
  ] as const)(
    'gives each Active row a %s ghost icon Edit link named with the project (AC-1)',
    (locale, zeta, mid, zetaId, midId) => {
      render(locale);

      const zetaLink = screen.getByRole('link', { name: zeta });
      expect(zetaLink).toHaveAttribute('href', `/${locale}/projects/${zetaId}/edit?from=list`);
      expect(zetaLink).toHaveClass(
        ...buttonVariants({ variant: 'ghost', size: 'icon' }).split(' '),
      );
      expect(screen.getByRole('link', { name: mid })).toHaveAttribute(
        'href',
        `/${locale}/projects/${midId}/edit?from=list`,
      );
    },
  );

  it.each(['en', 'uk'] as const)(
    'marks the %s Edit link of the All list with the filter, in projectListHref format (AC-3)',
    (locale) => {
      render(locale, true, 'all');

      expect(
        screen
          .getAllByRole('link', { name: /^(Edit|Редагувати) / })
          .map((a) => a.getAttribute('href')),
      ).toEqual([
        `/${locale}/projects/id-b/edit?from=list&status=all`,
        `/${locale}/projects/id-c/edit?from=list&status=all`,
      ]);
    },
  );

  it('marks the Edit link of the Archived list with from=list only (AC-3)', () => {
    render('en', false, 'archived');

    expect(screen.getByRole('link', { name: 'Edit Zeta' })).toHaveAttribute(
      'href',
      '/en/projects/id-b/edit?from=list',
    );
  });

  it('offers no Edit link on an Archived row (AC-1)', () => {
    render('en', true);

    expect(screen.queryByRole('link', { name: 'Edit Alpha Plan' })).toBeNull();
    expect(screen.getAllByRole('link', { name: /^Edit / })).toHaveLength(2);
    expect(within(bodyRows()[1]!).queryByRole('link', { name: /^Edit / })).toBeNull();
  });

  it('does not hide the Edit icon below sm and keeps a hidden View icon unchanged (AC-1)', () => {
    render();

    expect(screen.getByRole('link', { name: 'Edit Zeta' })).not.toHaveClass('hidden');
    expect(screen.getByRole('link', { name: 'Edit Zeta' }).querySelector('svg')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
  });

  it('shows a text Archived badge only on archived rows when the flag is set (AC-3)', () => {
    render('en', true);

    const rows = bodyRows();
    expect(within(rows[1]!).getByText('Archived')).toBeVisible();
    expect(within(rows[0]!).queryByText('Archived')).toBeNull();
    expect(within(rows[2]!).queryByText('Archived')).toBeNull();
    expect(screen.getAllByText('Archived')).toHaveLength(1);
  });

  it('shows the Archived badge in uk (AC-3, AC-7)', () => {
    render('uk', true);

    expect(within(bodyRows()[1]!).getByText('Архівний')).toBeVisible();
  });

  it('shows no badge without the flag, even for an archived row (AC-3)', () => {
    render('en', false);

    expect(screen.queryByText('Archived')).toBeNull();
  });

  describe('real Goals counts (US-03-09)', () => {
    const counts = new Map([
      ['id-b', 3],
      ['id-a', 1],
      ['unknown', 9],
    ]);
    const cellOf = (row: HTMLElement) => within(row).getAllByRole('cell')[1]!;
    const lineOf = (row: HTMLElement) => within(row).getByRole('rowheader').querySelector('p')!;

    it("shows each Project's count in the cell and the plural line, absent as 0, unknown ignored (AC-1, AC-2)", () => {
      render('en', true, 'all', projects, counts);

      const [zeta, alpha, mid] = bodyRows();
      expect([zeta, alpha, mid].map((row) => cellOf(row!).textContent)).toEqual(['3', '1', '0']);
      expect([zeta, alpha, mid].map((row) => lineOf(row!).textContent)).toEqual([
        '3 goals',
        '1 goal',
        '0 goals',
      ]);
      expect(screen.queryByText(/9/)).toBeNull();
    });

    it('keeps the count of an archived Project in the All list (AC-1)', () => {
      render('en', true, 'all', projects, counts);

      expect(within(bodyRows()[1]!).getByText('Archived')).toBeInTheDocument();
      expect(cellOf(bodyRows()[1]!)).toHaveTextContent(/^1$/);
    });

    it.each([
      [
        new Map([
          ['id-b', 1],
          ['id-a', 3],
          ['id-c', 5],
        ]),
        ['1 ціль', '3 цілі', '5 цілей'],
      ],
      [
        new Map([
          ['id-b', 21],
          ['id-a', 22],
          ['id-c', 11],
        ]),
        ['21 ціль', '22 цілі', '11 цілей'],
      ],
    ])('uses the uk plural forms (AC-2)', (map, lines) => {
      render('uk', false, 'active', projects, map);

      expect(bodyRows().map((row) => lineOf(row).textContent)).toEqual(lines);
    });

    it('formats a thousand with the locale separator in the cell and the line (AC-1)', () => {
      render('en', false, 'active', projects, new Map([['id-b', 1234]]));

      expect(cellOf(bodyRows()[0]!)).toHaveTextContent(/^1,234$/);
      expect(lineOf(bodyRows()[0]!)).toHaveTextContent('1,234 goals');
    });

    it('keeps the Goals cell and line classes (AC-4)', () => {
      render('en', false, 'active', projects, counts);

      for (const row of bodyRows()) {
        expect(cellOf(row)).toHaveClass('hidden', 'sm:table-cell');
        expect(lineOf(row)).toHaveClass('sm:hidden', 'data-table-meta');
      }
    });
  });

  describe('Goals count under the name below sm (US-02-09)', () => {
    const nameCell = (row: HTMLElement) => within(row).getByRole('rowheader');

    it.each([
      ['en', '0 goals'],
      ['uk', '0 цілей'],
    ] as const)('shows the %s count line in every Name cell (AC-1, AC-2)', (locale, line) => {
      render(locale);

      for (const row of bodyRows()) {
        expect(within(nameCell(row)).getByText(line)).toBeInTheDocument();
      }
      expect(screen.getAllByText(line)).toHaveLength(3);
    });

    it('puts the line outside the link, after the name row, and keeps the link name (AC-1, AC-4)', () => {
      render();

      const cell = nameCell(bodyRows()[0]!);
      const line = within(cell).getByText('0 goals');
      const link = within(cell).getByRole('link', { name: 'Zeta' });
      expect(link.contains(line)).toBe(false);
      expect(line.tagName).toBe('P');
      expect(link.compareDocumentPosition(line) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(screen.getByRole('link', { name: 'Alpha Plan' })).toHaveAccessibleName('Alpha Plan');
    });

    it('puts the line after the Archived badge in the All list (AC-1)', () => {
      render('en', true, 'all');

      const cell = nameCell(bodyRows()[1]!);
      const badge = within(cell).getByText('Archived');
      const line = within(cell).getByText('0 goals');
      expect(badge.compareDocumentPosition(line) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(line.parentElement).toBe(cell);
    });

    it('hides the Goals header and cells below sm and shows them from sm (AC-1, AC-2)', () => {
      render();

      const header = screen.getByRole('columnheader', { name: 'Goals' });
      expect(header).toHaveClass('hidden', 'sm:table-cell');
      for (const row of bodyRows()) {
        const cell = within(row).getAllByRole('cell')[1]!;
        expect(cell).toHaveTextContent(/^0$/);
        expect(cell).toHaveClass('hidden', 'sm:table-cell');
      }
    });

    it('hides the count line from sm up, muted, darkening on row hover (AC-1, AC-2)', () => {
      render();

      const line = screen.getAllByText('0 goals')[0]!;
      expect(line).toHaveClass('sm:hidden', 'data-table-meta');
      expect(line).not.toHaveClass('text-xs', 'text-muted-foreground');
      for (const row of bodyRows()) expect(row).toHaveClass('group', 'data-table-row');
    });

    it('wraps a 100-character unbroken name inside the Name cell (AC-3)', () => {
      const name = 'N'.repeat(100);
      render('en', false, 'active', [{ ...projects[0], name }]);

      const link = screen.getByRole('link', { name });
      expect(link).toHaveClass('wrap-anywhere');
      expect(link).not.toHaveClass('break-words');
      expect(screen.getByRole('link', { name: `Edit ${name}` })).toBeInTheDocument();
    });
  });
});

describe('ProjectTable shared data-table classes (F1)', () => {
  it('uses the shared classes for the card, table, header row and name tags, not the copied utilities', () => {
    const { container } = render();

    const card = screen.getByRole('table').parentElement!;
    expect(card).toHaveClass('card', 'data-table-card');
    expect(card).not.toHaveClass('overflow-hidden', 'p-0');
    expect(screen.getByRole('table')).toHaveClass('data-table');
    expect(screen.getByRole('table')).not.toHaveClass('w-full', 'text-sm');
    const head = screen.getAllByRole('row')[0]!;
    expect(head).toHaveClass('data-table-head');
    expect(head).not.toHaveClass('bg-muted', 'border-b');
    for (const th of screen.getAllByRole('columnheader')) {
      expect(th).not.toHaveClass('py-2.5', 'font-medium');
    }
    for (const row of bodyRows()) {
      expect(row).not.toHaveClass('border-b', 'hover:bg-muted');
      expect(row.querySelector('th span')).toHaveClass('data-table-tags');
    }
    expect(container.querySelectorAll('.data-table-tags')).toHaveLength(3);
  });

  it('puts the row actions in a data-table-actions wrapper, not the copied utilities (R1)', () => {
    const { container } = render();

    const wrappers = container.querySelectorAll('.data-table-actions');
    expect(wrappers).toHaveLength(3);
    for (const wrapper of wrappers) {
      expect(wrapper).not.toHaveClass('flex', 'justify-end', 'gap-1');
      expect(wrapper.closest('td')).not.toBeNull();
    }
  });
});

describe('ProjectTable semantics (US-00-15-web)', () => {
  const TABLE_ELEMENTS = 'table, thead, tbody, tr, th, td';
  const DISPLAY = /(^|:)(block|inline|inline-block|inline-flex|flex|grid|contents)$/;

  it.each(['en', 'uk'] as const)('is named by the %s page title (AC-1)', (locale) => {
    const { container } = render(locale);

    const table = screen.getByRole('table', { name: TITLES[locale] });
    expect(table).toHaveAttribute('aria-labelledby', PAGE_TITLE_ID);
    expect(container.querySelector('caption')).toBeNull();
  });

  it('makes the name cell of each Project a row header, the other cells plain cells (AC-1)', () => {
    render();

    expect(screen.getAllByRole('rowheader')).toHaveLength(3);
    for (const row of bodyRows()) {
      const header = within(row).getByRole('rowheader');
      expect(header.tagName).toBe('TH');
      expect(header).toHaveAttribute('scope', 'row');
      expect(header).toHaveClass('text-left', 'font-normal');
      expect(header.querySelector('a')).not.toBeNull();
      expect(within(row).getAllByRole('cell')).toHaveLength(3);
      for (const cell of within(row).getAllByRole('cell')) expect(cell.tagName).toBe('TD');
    }
  });

  it('starts each row header with the Project name and keeps the Archived badge inside it (AC-1)', () => {
    render('en', true);

    const rows = bodyRows();
    expect(within(rows[0]!).getByRole('rowheader').textContent).toMatch(/^Zeta/);
    const archived = within(rows[1]!).getByRole('rowheader');
    expect(archived.textContent).toMatch(/^Alpha Plan/);
    expect(within(archived).getByText('Archived')).toBeInTheDocument();
  });

  it('keeps Priority and Actions as cells and Goals hidden below sm as th and td (AC-1)', () => {
    render();

    const header = screen.getByRole('columnheader', { name: 'Goals' });
    expect(header).toHaveClass('hidden', 'sm:table-cell');
    for (const row of bodyRows()) {
      const [priority, goals, actions] = within(row).getAllByRole('cell');
      expect(priority).toHaveTextContent(/^P[123]$/);
      expect(goals).toHaveClass('hidden', 'sm:table-cell');
      expect(actions).toContainElement(within(row).getByRole('link', { name: /^View / }));
      expect(within(row).getByRole('rowheader').querySelector('p')).toHaveClass('sm:hidden');
    }
  });

  it('gives no table element a display utility besides hidden with sm:table-cell (AC-1)', () => {
    const { container } = render('en', true, 'all');

    for (const element of container.querySelectorAll(TABLE_ELEMENTS)) {
      const tokens = [...element.classList];
      expect(tokens.filter((token) => DISPLAY.test(token))).toEqual([]);
      if (tokens.includes('hidden')) expect(tokens).toContain('sm:table-cell');
    }
  });

  it('visits the name link, View, then Edit of each row with Tab; an Archived row has no Edit (AC-3)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render('en', true);
    const title = screen.getByRole('heading', { level: 1 });
    title.setAttribute('tabindex', '-1');
    title.focus();

    const stops: (string | null)[] = [];
    for (let i = 0; i < 8; i += 1) {
      await user.tab();
      stops.push(document.activeElement?.getAttribute('href') ?? null);
    }

    expect(stops).toEqual([
      '/en/projects/id-b',
      '/en/projects/id-b',
      '/en/projects/id-b/edit?from=list',
      '/en/projects/id-a',
      '/en/projects/id-a',
      '/en/projects/id-c',
      '/en/projects/id-c',
      '/en/projects/id-c/edit?from=list',
    ]);
  });

  it('makes no row clickable and moves nothing with the arrow keys (AC-3)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render();
    const link = screen.getByRole('link', { name: 'Zeta' });
    link.focus();

    await user.keyboard('{ArrowDown}{ArrowRight}{ArrowLeft}{ArrowUp}');
    expect(link).toHaveFocus();

    const href = window.location.href;
    await user.click(within(bodyRows()[2]!).getAllByRole('cell')[0]!);
    expect(window.location.href).toBe(href);
    expect(bodyRows().every((row) => row.getAttribute('onclick') === null)).toBe(true);
    expect(bodyRows().every((row) => !row.hasAttribute('tabindex'))).toBe(true);
  });
});
