import { screen, within } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import { ProjectTable } from './project-table';

const projects = [
  { id: 'id-b', name: 'Zeta', description: null, priority: 'P3', status: 'active' },
  { id: 'id-a', name: 'Alpha Plan', description: 'x', priority: 'P1', status: 'archived' },
  { id: 'id-c', name: 'Mid', description: null, priority: 'P2', status: 'active' },
] as const;

const HEADERS = {
  en: ['Name', 'Priority', 'Goals', 'Actions'],
  uk: ['Назва', 'Пріоритет', 'Цілі', 'Дії'],
} as const;

function render(locale: 'en' | 'uk' = 'en', showArchivedBadge = false) {
  return renderWithI18n(
    <ProjectTable locale={locale} projects={[...projects]} showArchivedBadge={showArchivedBadge} />,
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

  it('shows no Edit action (AC-1)', () => {
    render();

    expect(screen.queryByRole('link', { name: /edit|редагувати/i })).toBeNull();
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
});
