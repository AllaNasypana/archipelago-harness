import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PAGE_TITLE_ID } from '@/components/ui/page-header';
import { formatPercent } from '@/features/i18n';
import type { Goal } from '@/lib/api/get-goal';
import { renderWithI18n } from '@/test/render-with-i18n';
import { GoalTable } from './goal-table';

const goals: Goal[] = [
  {
    id: 'g-b',
    name: 'Run a marathon',
    description: null,
    priority: 'P3',
    status: 'active',
    archived: false,
    progress: 72,
    deadline: null,
    project: { id: 'p-1', name: 'Health Plan', archived: false },
  },
  {
    id: 'g-a',
    name: 'Alpha Goal',
    description: 'x',
    priority: 'P1',
    status: 'completed',
    archived: false,
    progress: 100,
    deadline: '2026-12-01',
    project: { id: 'p-2', name: 'Old Plan', archived: true },
  },
  {
    id: 'g-c',
    name: 'Mid Goal',
    description: null,
    priority: 'P2',
    status: 'active',
    archived: false,
    progress: 0,
    deadline: null,
    project: { id: 'p-1', name: 'Health Plan', archived: false },
  },
];

const TITLES = { en: 'Goals', uk: 'Цілі' } as const;
const HEADERS = {
  en: ['Name', 'Project', 'Priority', 'Status', 'Progress', 'Actions'],
  uk: ['Назва', 'Проєкт', 'Пріоритет', 'Статус', 'Прогрес', 'Дії'],
} as const;

function render(locale: 'en' | 'uk' = 'en', rows: readonly Goal[] = goals) {
  return renderWithI18n(
    <>
      <h1 id={PAGE_TITLE_ID}>{TITLES[locale]}</h1>
      <GoalTable locale={locale} goals={[...rows]} />
    </>,
    locale,
  );
}
const bodyRows = () => screen.getAllByRole('row').slice(1);
const cells = (row: HTMLElement) => within(row).getAllByRole('cell');
const mutedLine = (row: HTMLElement) => within(row).getByRole('rowheader').querySelector('p')!;
const squash = (text: string | null) => (text ?? '').replace(/\s+/g, ' ').trim();

describe('GoalTable', () => {
  it.each(['en', 'uk'] as const)(
    'has the six %s column headers in order, each scope=col, Actions included (AC-1, AC-2, AC-3)',
    (locale) => {
      render(locale);

      const headers = screen.getAllByRole('columnheader');
      expect(headers.map((th) => th.textContent)).toEqual([...HEADERS[locale]]);
      for (const th of headers) expect(th).toHaveAttribute('scope', 'col');
    },
  );

  it('keeps the given order, never re-sorting (AC-1)', () => {
    render();

    expect(bodyRows()).toHaveLength(3);
    expect(bodyRows().map((row) => within(row).getByRole('rowheader').textContent)).toEqual([
      expect.stringContaining('Run a marathon'),
      expect.stringContaining('Alpha Goal'),
      expect.stringContaining('Mid Goal'),
    ]);
  });

  it('renders one row per Goal and no more (AC-1)', () => {
    render('en', [goals[0]!]);

    expect(bodyRows()).toHaveLength(1);
  });

  it.each(['en', 'uk'] as const)(
    'links the Name to Goal Details with the %s locale prefix (AC-1)',
    (locale) => {
      render(locale);

      expect(screen.getByRole('link', { name: 'Alpha Goal' })).toHaveAttribute(
        'href',
        `/${locale}/goals/g-a`,
      );
    },
  );

  it.each([
    ['en', 'View Alpha Goal'],
    ['uk', 'Переглянути Alpha Goal'],
  ] as const)('gives each row a %s View link named with the Goal (AC-1)', (locale, name) => {
    render(locale);

    expect(screen.getByRole('link', { name })).toHaveAttribute('href', `/${locale}/goals/g-a`);
    expect(screen.getAllByRole('link', { name: /^(View|Переглянути) / })).toHaveLength(3);
  });

  it('shows the priority and status badges and the percentage per row (AC-1)', () => {
    render();

    const [first, second] = bodyRows();
    expect(within(first!).getAllByText('P3')[0]).toBeVisible();
    expect(within(second!).getAllByText('P1')[0]).toBeVisible();
    expect(within(cells(first!)[2]!).getByText('Active')).toBeInTheDocument();
    expect(within(cells(second!)[2]!).getByText('Completed')).toBeInTheDocument();
    expect(cells(first!)[3]).toHaveTextContent('72%');
    expect(cells(second!)[3]).toHaveTextContent('100%');
    expect(cells(bodyRows()[2]!)[3]).toHaveTextContent('0%');
  });

  it('formats the percentage per locale through formatPercent (AC-1, ADR-020)', () => {
    render('uk');

    const expected = formatPercent('uk', 72);
    expect(cells(bodyRows()[0]!)[3]).toHaveTextContent(expected);
    expect(mutedLine(bodyRows()[0]!)).toHaveTextContent(expected);
  });

  it.each([
    ['en', 'Active', 'Completed'],
    ['uk', 'Активна', 'Виконана'],
  ] as const)('shows the %s status texts in the Status cell (AC-1)', (locale, active, done) => {
    render(locale);

    expect(within(cells(bodyRows()[0]!)[2]!).getByText(active)).toBeInTheDocument();
    expect(within(cells(bodyRows()[1]!)[2]!).getByText(done)).toBeInTheDocument();
  });

  describe('archived Project (AC-4)', () => {
    it('shows Archived next to the Project name and "(archived)" in the muted line only for an archived Project', () => {
      render();

      const [active, archived] = bodyRows();
      const projectCell = cells(archived!)[0]!;
      expect(projectCell).toHaveTextContent('Old Plan');
      expect(within(projectCell).getByText('Archived')).toHaveClass('badge', 'badge-neutral');
      expect(squash(mutedLine(archived!).textContent)).toContain('Old Plan (archived)');
      expect(within(cells(active!)[0]!).queryByText('Archived')).toBeNull();
      expect(mutedLine(active!).textContent).not.toContain('archived');
      expect(screen.getAllByText('Archived')).toHaveLength(1);
    });

    it('shows the uk badge and suffix (AC-4)', () => {
      render('uk');

      expect(within(cells(bodyRows()[1]!)[0]!).getByText('Архівний')).toBeVisible();
      expect(squash(mutedLine(bodyRows()[1]!).textContent)).toContain('Old Plan (архівний)');
    });
  });

  describe('responsive columns (AC-3)', () => {
    it('hides Project below xl, Status below lg and Progress below sm, header and cells alike', () => {
      render();

      const header = (name: string) => screen.getByRole('columnheader', { name });
      expect(header('Project')).toHaveClass('hidden', 'xl:table-cell');
      expect(header('Status')).toHaveClass('hidden', 'lg:table-cell');
      expect(header('Progress')).toHaveClass('hidden', 'sm:table-cell');
      for (const row of bodyRows()) {
        const [project, priority, status, progress, actions] = cells(row);
        expect(project).toHaveClass('hidden', 'xl:table-cell');
        expect(priority).not.toHaveClass('hidden');
        expect(status).toHaveClass('hidden', 'lg:table-cell');
        expect(progress).toHaveClass('hidden', 'sm:table-cell');
        expect(actions).not.toHaveClass('hidden');
      }
    });

    it('keeps Name, Priority and Actions headers at every width (AC-3)', () => {
      render();

      for (const name of ['Name', 'Priority', 'Actions']) {
        expect(screen.getByRole('columnheader', { name })).not.toHaveClass('hidden');
      }
      expect(screen.getByRole('columnheader', { name: 'Actions' })).toHaveClass('text-right');
    });

    it('gives the View link hidden below sm and inline-flex from sm, as a ghost icon link (AC-3)', () => {
      render();

      const view = screen.getByRole('link', { name: 'View Alpha Goal' });
      expect(view).toHaveClass('hidden', 'sm:inline-flex', 'text-muted-foreground', 'focus-ring');
      expect(view.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
      expect(within(cells(bodyRows()[1]!)[4]!).getByRole('link')).toBe(view);
    });

    it('hides the whole muted line from xl and each part where its column shows (AC-3)', () => {
      render();

      for (const row of bodyRows()) {
        const line = mutedLine(row);
        expect(line).toHaveClass('xl:hidden', 'data-table-meta');
        expect(line.children).toHaveLength(4);
        const [project, sepStatus, status, percent] = [...line.children];
        expect(project).not.toHaveClass('lg:hidden');
        expect(project).not.toHaveClass('xl:hidden');
        expect(sepStatus).toHaveClass('lg:hidden');
        expect(status).toHaveClass('lg:hidden');
        expect(percent).toHaveClass('numeric', 'sm:hidden');
      }
    });

    it('reads "Project · Status · Progress" in the muted line (AC-3)', () => {
      render();

      expect(squash(mutedLine(bodyRows()[0]!).textContent)).toBe('Health Plan · Active · 72%');
      expect(squash(mutedLine(bodyRows()[1]!).textContent)).toBe(
        'Old Plan (archived) · Completed · 100%',
      );
    });

    it('puts the muted line after the Name link, outside it (AC-3)', () => {
      render();

      const row = bodyRows()[0]!;
      const link = within(row).getByRole('link', { name: 'Run a marathon' });
      const line = mutedLine(row);
      expect(line.tagName).toBe('P');
      expect(link.contains(line)).toBe(false);
      expect(link.compareDocumentPosition(line) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('draws the small bar before the value in one flex row, the bar shown from lg (AC-3)', () => {
      render();

      const cell = cells(bodyRows()[0]!)[3]!;
      const wrapper = cell.querySelector('span.flex')!;
      expect(wrapper).toHaveClass('items-center', 'gap-2');
      const [bar, value] = [...wrapper.children];
      expect(bar?.tagName).toBe('PROGRESS');
      expect(bar).toHaveClass('progress-bar', 'progress-bar-sm', 'hidden', 'lg:block');
      expect(bar).toHaveAttribute('value', '72');
      expect(bar).toHaveAttribute('aria-hidden', 'true');
      expect(value).toHaveClass('numeric');
      expect(value).toHaveTextContent('72%');
    });

    it('wraps a 100-character unbroken name inside the Name cell (AC-3)', () => {
      const name = 'N'.repeat(100);
      render('en', [{ ...goals[0]!, name }]);

      expect(screen.getByRole('link', { name })).toHaveClass('wrap-anywhere');
    });

    it('wraps a long Project name in the Project cell (AC-3)', () => {
      const long = 'P'.repeat(100);
      render('en', [{ ...goals[0]!, project: { id: 'p-1', name: long, archived: false } }]);

      expect(within(cells(bodyRows()[0]!)[0]!).getByText(long)).toHaveClass('wrap-anywhere');
    });
  });

  describe('shared data-table classes (F1)', () => {
    it('puts them on the card, table, header row, body rows and muted line', () => {
      const { container } = render();

      expect(container.querySelector('[aria-busy]')).toBeNull();
      const card = screen.getByRole('table').parentElement!;
      expect(card).toHaveClass('card', 'data-table-card');
      expect(card).not.toHaveClass('overflow-hidden');
      expect(screen.getByRole('table')).toHaveClass('data-table');
      expect(screen.getAllByRole('row')[0]).toHaveClass('data-table-head');
      for (const row of bodyRows()) expect(row).toHaveClass('group', 'data-table-row');
      for (const row of bodyRows()) expect(mutedLine(row)).toHaveClass('data-table-meta');
    });

    it('keeps no copied utility of the shared sets on frame, rows or muted line', () => {
      render();

      expect(screen.getAllByRole('row')[0]).not.toHaveClass('bg-muted', 'border-b');
      expect(bodyRows()[0]).not.toHaveClass('border-b', 'hover:bg-muted');
      expect(mutedLine(bodyRows()[0]!)).not.toHaveClass('text-xs', 'text-muted-foreground');
    });

    it('puts the row actions in one data-table-actions wrapper, not the copied utilities (R1)', () => {
      render();

      for (const row of bodyRows()) {
        const actions = cells(row)[4]!.firstElementChild!;
        expect(actions).toHaveClass('data-table-actions');
        expect(actions).not.toHaveClass('flex', 'justify-end', 'gap-1');
        expect(
          within(actions as HTMLElement).getByRole('link', { name: /^View / }),
        ).toBeInTheDocument();
      }
    });
  });
});

describe('GoalTable semantics (AC-2)', () => {
  const TABLE_ELEMENTS = 'table, thead, tbody, tr, th, td';
  const DISPLAY = /(^|:)(block|inline|inline-block|inline-flex|flex|grid|contents)$/;

  it.each(['en', 'uk'] as const)('is named by the %s page title (AC-2)', (locale) => {
    const { container } = render(locale);

    const table = screen.getByRole('table', { name: TITLES[locale] });
    expect(table).toHaveAttribute('aria-labelledby', PAGE_TITLE_ID);
    expect(container.querySelector('caption')).toBeNull();
  });

  it('makes the Name cell a row header (th scope=row) and every other cell a td (AC-2)', () => {
    render();

    expect(screen.getAllByRole('rowheader')).toHaveLength(3);
    for (const row of bodyRows()) {
      const header = within(row).getByRole('rowheader');
      expect(header.tagName).toBe('TH');
      expect(header).toHaveAttribute('scope', 'row');
      expect(header).toHaveClass('text-left', 'font-normal');
      expect(header.querySelector('a')).not.toBeNull();
      expect(cells(row)).toHaveLength(5);
      for (const cell of cells(row)) expect(cell.tagName).toBe('TD');
    }
  });

  it('gives no table element a display utility besides hidden with a table-cell breakpoint (AC-3)', () => {
    const { container } = render();

    for (const element of container.querySelectorAll(TABLE_ELEMENTS)) {
      const tokens = [...element.classList];
      expect(tokens.filter((token) => DISPLAY.test(token))).toEqual([]);
      if (tokens.includes('hidden')) expect(tokens.some((t) => /:table-cell$/.test(t))).toBe(true);
    }
  });

  it('visits the Name link, then View, of each row with Tab (AC-2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render();
    const title = screen.getByRole('heading', { level: 1 });
    title.setAttribute('tabindex', '-1');
    title.focus();

    const stops: (string | null)[] = [];
    for (let i = 0; i < 6; i += 1) {
      await user.tab();
      const el = document.activeElement;
      stops.push(el?.getAttribute('aria-label') ?? el?.textContent ?? null);
    }

    expect(stops).toEqual([
      'Run a marathon',
      'View Run a marathon',
      'Alpha Goal',
      'View Alpha Goal',
      'Mid Goal',
      'View Mid Goal',
    ]);
  });

  it('makes no row clickable and moves nothing with the arrow keys (AC-2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render();
    const link = screen.getByRole('link', { name: 'Run a marathon' });
    link.focus();

    await user.keyboard('{ArrowDown}{ArrowRight}{ArrowLeft}{ArrowUp}');
    expect(link).toHaveFocus();

    const href = window.location.href;
    await user.click(cells(bodyRows()[2]!)[0]!);
    expect(window.location.href).toBe(href);
    for (const row of bodyRows()) {
      expect(row.getAttribute('onclick')).toBeNull();
      expect(row).not.toHaveAttribute('tabindex');
      expect(row.closest('a')).toBeNull();
      expect(within(row).getAllByRole('link')).toHaveLength(2);
    }
  });
});

describe('GoalTable archived badge (US-03-05-web AC-5)', () => {
  const archivedGoal: Goal = {
    ...goals[0]!,
    id: 'g-arch',
    name: 'Shelved Goal',
    status: 'completed',
    archived: true,
    progress: 55,
    project: { id: 'p-2', name: 'Old Plan', archived: true },
  };
  const rows = [archivedGoal, goals[2]!];

  function renderBadge(showArchivedBadge: boolean, locale: 'en' | 'uk' = 'en') {
    return renderWithI18n(
      <>
        <h1 id={PAGE_TITLE_ID}>{TITLES[locale]}</h1>
        <GoalTable locale={locale} goals={rows} showArchivedBadge={showArchivedBadge} />
      </>,
      locale,
    );
  }

  it.each([
    ['en', 'Archived'],
    ['uk', 'Архівна'],
  ] as const)(
    'shows the %s badge next to the name of an archived Goal when asked (AC-5)',
    (locale, text) => {
      renderBadge(true, locale);

      const header = within(bodyRows()[0]!).getByRole('rowheader');
      const badge = within(header).getByText(text);
      expect(badge).toHaveClass('badge', 'badge-neutral');
      expect(badge.parentElement).toHaveClass('data-table-tags');
      expect(within(header).getByRole('link', { name: 'Shelved Goal' })).toBeVisible();
    },
  );

  it('keeps Status, Progress and the Project mark on that row (AC-5)', () => {
    renderBadge(true);

    const row = bodyRows()[0]!;
    expect(within(row).getByText('Completed', { selector: ':not(p *)' })).toBeInTheDocument();
    expect(row).toHaveTextContent('55%');
    expect(squash(mutedLine(row).textContent)).toContain('Old Plan (archived)');
  });

  it('shows no badge on an Active Goal in the same list (AC-5)', () => {
    renderBadge(true);

    const header = within(bodyRows()[1]!).getByRole('rowheader');
    expect(within(header).queryByText('Archived')).not.toBeInTheDocument();
  });

  it('shows no badge without the flag, even for an archived Goal (AC-5)', () => {
    renderBadge(false);

    const header = within(bodyRows()[0]!).getByRole('rowheader');
    expect(within(header).queryByText('Archived')).not.toBeInTheDocument();
  });
});
