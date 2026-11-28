import { screen } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import { useProjectStatusFilter } from '../hooks/use-project-status-filter';
import { ProjectStatusFilter } from './project-status-filter';

vi.mock('../hooks/use-project-status-filter', () => ({ useProjectStatusFilter: vi.fn() }));

const LABELS = {
  en: { nav: 'Project status', names: ['Active', 'Archived', 'All'] },
  uk: { nav: 'Статус проєктів', names: ['Активні', 'Архівні', 'Усі'] },
} as const;

function pills(locale: 'en' | 'uk', selected: 'active' | 'archived' | 'all') {
  const hrefs = {
    active: `/${locale}/projects`,
    archived: `/${locale}/projects?status=archived`,
    all: `/${locale}/projects?status=all`,
  };
  return (['active', 'archived', 'all'] as const).map((value) => ({
    value,
    href: hrefs[value],
    selected: value === selected,
  }));
}

describe('ProjectStatusFilter', () => {
  it.each(['en', 'uk'] as const)(
    'renders a named nav of three links with %s labels and hrefs (AC-2)',
    (locale) => {
      vi.mocked(useProjectStatusFilter).mockReturnValue({
        status: 'active',
        pills: pills(locale, 'active'),
      });
      renderWithI18n(<ProjectStatusFilter />, locale);

      const nav = screen.getByRole('navigation', { name: LABELS[locale].nav });
      const links = screen.getAllByRole('link');
      expect(nav).toContainElement(links[0]!);
      expect(links.map((link) => link.textContent)).toEqual([...LABELS[locale].names]);
      expect(links.map((link) => link.getAttribute('href'))).toEqual(
        pills(locale, 'active').map((pill) => pill.href),
      );
    },
  );

  it.each([
    ['active', 'Active'],
    ['archived', 'Archived'],
    ['all', 'All'],
  ] as const)('marks only the %s pill with aria-current="page" (AC-2, AC-3)', (status, name) => {
    vi.mocked(useProjectStatusFilter).mockReturnValue({ status, pills: pills('en', status) });
    renderWithI18n(<ProjectStatusFilter />);

    const current = screen
      .getAllByRole('link')
      .filter((link) => link.getAttribute('aria-current') === 'page');
    expect(current).toHaveLength(1);
    expect(current[0]).toHaveTextContent(name);
    expect(screen.getByRole('link', { name, current: 'page' })).toBeVisible();
  });
});
