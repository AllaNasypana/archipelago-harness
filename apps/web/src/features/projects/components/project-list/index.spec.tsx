import { createRef } from 'react';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getMessages } from '@/features/i18n';
import { renderWithI18n } from '@/test/render-with-i18n';
import { useProjectList } from '../../hooks/use-project-list';
import type { UseProjectList } from '../../types';
import { ProjectList } from './index';

vi.mock('../../hooks/use-project-list', () => ({ useProjectList: vi.fn() }));
vi.mock('@/hooks/use-retry-load', () => ({
  useRetryLoad: () => {
    throw new Error('the list retries through the query, not useRetryLoad');
  },
}));

const list = vi.mocked(useProjectList);
const onActivate = vi.fn();
const onRetry = vi.fn();
const project = (n: number, extra: Partial<UseProjectList['projects'][number]> = {}) => ({
  id: `p-${n}`,
  name: `Project ${n}`,
  priority: 'P2' as const,
  status: 'active' as const,
  goalCount: n,
  ...extra,
});

function state(overrides: Partial<UseProjectList> = {}) {
  list.mockReturnValue({
    view: 'rows',
    projects: [project(1), project(2)],
    status: 'active',
    isDimmed: false,
    loadMore: null,
    retry: { onRetry, isPending: false },
    rootRef: createRef<HTMLDivElement>(),
    ...overrides,
  });
}
const render = (locale: 'en' | 'uk' = 'en') =>
  renderWithI18n(<ProjectList locale={locale} />, locale);

beforeEach(() => {
  onActivate.mockReset();
  onRetry.mockReset();
  state();
});

describe('ProjectList', () => {
  it('shows the skeleton table while loading, with no error, no empty block and no control (AC-3, AC-5)', () => {
    state({ view: 'loading', projects: [] });

    render();

    expect(screen.getByRole('table').parentElement).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.queryByRole('heading')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it.each(['en', 'uk'] as const)(
    'shows the rows in the given order with each count and no control on the last page in %s (AC-1)',
    (locale) => {
      render(locale);

      const rows = screen.getAllByRole('row').slice(1);
      expect(
        rows.map((row) => within(row).getByRole('link', { name: /^Project \d$/ }).textContent),
      ).toEqual(['Project 1', 'Project 2']);
      expect(screen.getByRole('link', { name: 'Project 1' })).toHaveAttribute(
        'href',
        `/${locale}/projects/p-1`,
      );
      expect(within(rows[1]!).getAllByRole('cell')[1]).toHaveTextContent(/^2$/);
      expect(screen.queryByRole('button', { name: /Load more|Завантажити ще/ })).toBeNull();
    },
  );

  it('puts Load More after the table and activates it by click (AC-1, AC-2)', async () => {
    state({ loadMore: { state: 'idle', onActivate } });
    render();

    const button = screen.getByRole('button', { name: 'Load more' });
    expect(
      screen.getByRole('table').compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    await userEvent.setup().click(button);
    expect(onActivate).toHaveBeenCalledTimes(1);
  });

  it('keeps the Load More control inside the ref root, outside the table (AC-2)', () => {
    const rootRef = createRef<HTMLDivElement>();
    state({ loadMore: { state: 'idle', onActivate }, rootRef });
    render();

    const button = screen.getByRole('button', { name: 'Load more' });
    expect(rootRef.current?.contains(button)).toBe(true);
    expect(rootRef.current?.contains(screen.getByRole('table'))).toBe(true);
    expect(button.closest('table')).toBeNull();
  });

  it.each(['en', 'uk'] as const)(
    'shows the failed Load More line, from projects.list.loadMore.failed, and Try again in %s (AC-4)',
    (locale) => {
      state({ loadMore: { state: 'failed', onActivate } });
      render(locale);

      expect(screen.getByRole('alert')).toHaveTextContent(
        locale === 'en'
          ? "Couldn't load more projects."
          : 'Не вдалося завантажити більше проєктів.',
      );
      expect(
        screen.getByRole('button', { name: locale === 'en' ? 'Try again' : 'Спробувати ще раз' }),
      ).toBeVisible();
      expect(screen.getAllByRole('link', { name: /^Project \d$/ })).toHaveLength(2);
    },
  );

  it.each([
    ['en', 'active', 'No projects yet', 'Create Project'],
    ['en', 'all', 'No projects yet', 'Create Project'],
    ['uk', 'active', 'Проєктів ще немає', 'Створити проєкт'],
    ['uk', 'all', 'Проєктів ще немає', 'Створити проєкт'],
  ] as const)(
    'shows the %s empty block with Create for the %s status when none (AC-5)',
    (locale, status, title, create) => {
      state({ view: 'none', projects: [], status });
      render(locale);

      expect(screen.getByRole('heading', { level: 2, name: title })).toBeVisible();
      expect(screen.getByRole('link', { name: create })).toHaveAttribute(
        'href',
        `/${locale}/projects/create`,
      );
      expect(screen.queryByRole('table')).toBeNull();
    },
  );

  it.each([
    ['en', 'No archived projects'],
    ['uk', 'Архівних проєктів немає'],
  ] as const)('shows the %s archived empty block with no action (AC-5)', (locale, title) => {
    state({ view: 'none', projects: [], status: 'archived' });
    render(locale);

    expect(screen.getByRole('heading', { level: 2, name: title })).toBeVisible();
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it.each(['en', 'uk'] as const)(
    'shows the first-rows error with Try again that runs the query retry in %s (AC-5, AC-6)',
    async (locale) => {
      state({ view: 'error', projects: [] });
      render(locale);

      expect(
        screen.getByRole('heading', { name: getMessages(locale).projects.list.loadError.title }),
      ).toBeVisible();
      expect(screen.queryByRole('table')).toBeNull();
      await userEvent.setup().click(
        screen.getByRole('button', {
          name: getMessages(locale).projects.details.loadError.retry,
        }),
      );
      expect(onRetry).toHaveBeenCalledTimes(1);
    },
  );

  it('marks Try again busy while the retry is pending (AC-6)', () => {
    state({ view: 'error', projects: [], retry: { onRetry, isPending: true } });
    render();

    expect(screen.getByRole('button', { name: /Try again/ })).toHaveAttribute('aria-busy', 'true');
  });

  it('dims the stale rows with aria-busy and opacity-60, with no skeleton and Load More blocked (AC-3)', () => {
    state({ isDimmed: true, loadMore: { state: 'blocked', onActivate } });
    render();

    const frame = screen.getByRole('table').parentElement;
    expect(frame).toHaveAttribute('aria-busy', 'true');
    expect(frame).toHaveClass('opacity-60');
    expect(screen.getAllByRole('link', { name: /^Project \d$/ })).toHaveLength(2);
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByRole('button', { name: 'Load more' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });

  it('is not dimmed when the rows are current (AC-3)', () => {
    render();

    expect(screen.getByRole('table').parentElement).not.toHaveClass('opacity-60');
  });

  it('shows the Archived badge only for the All status and carries the status into the Edit link (AC-1)', () => {
    state({
      status: 'all',
      projects: [project(1, { status: 'archived' }), project(2)],
    });
    render();

    expect(screen.getAllByText('Archived')).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'Edit Project 2' })).toHaveAttribute(
      'href',
      '/en/projects/p-2/edit?from=list&status=all',
    );
  });

  it('shows no Archived badge for the Archived status (AC-1)', () => {
    state({ status: 'archived', projects: [project(1, { status: 'archived' })] });
    render();

    expect(screen.queryByText('Archived')).toBeNull();
    expect(screen.queryByRole('link', { name: 'Edit Project 1' })).toBeNull();
  });
});
