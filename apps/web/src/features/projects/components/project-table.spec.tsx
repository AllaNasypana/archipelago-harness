import { screen, within } from '@testing-library/react';
import { buttonVariants } from '@/components/ui/button-variants';
import { renderWithI18n } from '@/test/render-with-i18n';
import type { ProjectSummary } from '@/lib/api/get-project';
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

const HEADERS = {
  en: ['Name', 'Priority', 'Goals', 'Actions'],
  uk: ['Назва', 'Пріоритет', 'Цілі', 'Дії'],
} as const;

function render(
  locale: 'en' | 'uk' = 'en',
  showArchivedBadge = false,
  status: 'active' | 'archived' | 'all' = 'active',
  rows: readonly ProjectSummary[] = projects,
) {
  return renderWithI18n(
    <ProjectTable
      locale={locale}
      projects={[...rows]}
      showArchivedBadge={showArchivedBadge}
      status={status}
    />,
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
    expect(bodyRows().map((row) => within(row).getAllByRole('cell')[0]?.textContent)).toEqual([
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

  describe('Goals count under the name below sm (US-02-09)', () => {
    const nameCell = (row: HTMLElement) => within(row).getAllByRole('cell')[0]!;

    it.each([
      ['en', 'Goals: 0'],
      ['uk', 'Цілі: 0'],
    ] as const)('shows the %s count line in every Name cell (AC-1, AC-5)', (locale, line) => {
      render(locale);

      for (const row of bodyRows()) {
        expect(within(nameCell(row)).getByText(line)).toBeInTheDocument();
      }
      expect(screen.getAllByText(line)).toHaveLength(3);
    });

    it('puts the line outside the link, after the name row, and keeps the link name (AC-1, AC-4)', () => {
      render();

      const cell = nameCell(bodyRows()[0]!);
      const line = within(cell).getByText('Goals: 0');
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
      const line = within(cell).getByText('Goals: 0');
      expect(badge.compareDocumentPosition(line) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(line.parentElement).toBe(cell);
    });

    it('hides the Goals header and cells below sm and shows them from sm (AC-1, AC-2)', () => {
      render();

      const header = screen.getByRole('columnheader', { name: 'Goals' });
      expect(header).toHaveClass('hidden', 'sm:table-cell');
      for (const row of bodyRows()) {
        const cell = within(row).getAllByRole('cell')[2]!;
        expect(cell).toHaveTextContent(/^0$/);
        expect(cell).toHaveClass('hidden', 'sm:table-cell');
      }
    });

    it('hides the count line from sm up, muted, darkening on row hover (AC-1, AC-2)', () => {
      render();

      const line = screen.getAllByText('Goals: 0')[0]!;
      expect(line).toHaveClass('sm:hidden', 'text-xs', 'text-muted-foreground');
      expect(line).toHaveClass('group-hover:text-foreground');
      for (const row of bodyRows()) expect(row).toHaveClass('group');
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
