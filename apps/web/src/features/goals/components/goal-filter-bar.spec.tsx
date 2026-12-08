import { Activity } from 'react';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TestProviders } from '@/test/render-with-i18n';
import type { ProjectFilterOption } from '../types';
import { markGoalFilterFocus, takeGoalFilterFocus } from '../utils/pending-goal-filter-focus';
import { GoalFilterBar } from './goal-filter-bar';

let search = '';
const push = vi.fn();
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(search),
  useRouter: () => ({ push }),
}));

// A plain anchor: a click in jsdom must not start a real navigation.
vi.mock('next/link', () => ({
  default: ({
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- Link props the anchor must not receive
    scroll,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- same
    prefetch,
    onClick,
    children,
    ...rest
  }: {
    scroll?: boolean;
    prefetch?: boolean;
    onClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
    children: React.ReactNode;
  }) => (
    <a
      {...rest}
      onClick={(event) => {
        onClick?.(event);
        event.preventDefault();
      }}
    >
      {children}
    </a>
  ),
}));

const ID = '0f8fad5b-d9cb-469f-a165-70867728950e';
const OLD = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
const projects: ProjectFilterOption[] = [
  { id: ID, name: 'Health Plan', archived: false },
  { id: OLD, name: 'Old Plan', archived: true },
];
const TEXT = {
  en: {
    nav: 'Archive view',
    views: ['Active', 'Archived', 'All'],
    status: 'Status',
    project: 'Project',
    priority: 'Priority',
    allStatuses: 'All statuses',
    allProjects: 'All projects',
    allPriorities: 'All priorities',
    clear: 'Clear filters',
    suffix: '(archived)',
  },
  uk: {
    nav: 'Архівний вигляд',
    views: ['Активні', 'Архівні', 'Усі'],
    status: 'Статус',
    project: 'Проєкт',
    priority: 'Пріоритет',
    allStatuses: 'Усі статуси',
    allProjects: 'Усі проєкти',
    allPriorities: 'Усі пріоритети',
    clear: 'Скинути фільтри',
    suffix: '(архівний)',
  },
} as const;

type User = ReturnType<typeof userEvent.setup>;
const newUser = () => userEvent.setup({ pointerEventsCheck: 0 });
// Radix hides all but the open list from assistive tech, the trigger too.
const control = (name: string) => screen.getByRole('combobox', { name, hidden: true });

/** Opens the list of a filter, clicks the option by its name. */
async function choose(user: User, filter: string, option: string) {
  await user.click(control(filter));
  expect(await screen.findByRole('listbox')).toBeInTheDocument();
  await user.click(await screen.findByRole('option', { name: option }));
}

/** The labels the open list of a filter offers, read and closed again with Escape. */
async function listed(user: User, filter: string) {
  await user.click(control(filter));
  expect(await screen.findByRole('listbox')).toBeInTheDocument();
  const labels = (await screen.findAllByRole('option')).map((option) => option.textContent);
  await user.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
  return labels;
}

function renderBar(query = '', locale: 'en' | 'uk' = 'en') {
  search = query;
  return render(
    <TestProviders locale={locale}>
      <GoalFilterBar projects={projects} />
    </TestProviders>,
  );
}

beforeEach(() => {
  push.mockReset();
  takeGoalFilterFocus('/en/goals');
});

describe('GoalFilterBar', () => {
  it.each(['en', 'uk'] as const)(
    'renders a named nav of three pill links with %s labels (AC-1)',
    (locale) => {
      renderBar('', locale);

      const nav = screen.getByRole('navigation', { name: TEXT[locale].nav });
      const links = within(nav).getAllByRole('link');
      expect(links.map((link) => link.textContent)).toEqual([...TEXT[locale].views]);
      expect(links.map((link) => link.getAttribute('href'))).toEqual([
        `/${locale}/goals`,
        `/${locale}/goals?view=archived`,
        `/${locale}/goals?view=all`,
      ]);
    },
  );

  it.each([
    ['', 'Active'],
    ['view=archived', 'Archived'],
    ['view=all', 'All'],
    ['view=nope', 'Active'],
  ])('marks only the selected pill with aria-current for "%s" (AC-1, AC-3)', (query, name) => {
    renderBar(query);

    const nav = screen.getByRole('navigation', { name: 'Archive view' });
    const current = within(nav)
      .getAllByRole('link')
      .filter((link) => link.getAttribute('aria-current') === 'page');
    expect(current).toHaveLength(1);
    expect(current[0]).toHaveTextContent(name);
  });

  it.each(['en', 'uk'] as const)('has three selects with %s accessible names (AC-1)', (locale) => {
    renderBar('', locale);

    expect(screen.getAllByRole('combobox')).toHaveLength(3);
    expect(screen.getByRole('combobox', { name: TEXT[locale].status })).toBeVisible();
    expect(screen.getByRole('combobox', { name: TEXT[locale].project })).toBeVisible();
    expect(screen.getByRole('combobox', { name: TEXT[locale].priority })).toBeVisible();
  });

  it('keeps the labels visually hidden (AC-1)', () => {
    renderBar();

    for (const name of ['Status', 'Project', 'Priority']) {
      const select = screen.getByRole('combobox', { name });
      const label = document.querySelector(`label[for="${select.id}"]`);
      expect(label).toHaveClass('sr-only');
    }
  });

  it('names each select after its filter and marks the trigger for the focus lookup (AC-1)', () => {
    renderBar();

    for (const [name, key] of [
      ['Status', 'status'],
      ['Project', 'projectId'],
      ['Priority', 'priority'],
    ] as const) {
      const select = screen.getByRole('combobox', { name });
      expect(select.tagName).toBe('BUTTON');
      expect(select).toHaveAttribute('data-filter', key);
    }
    for (const link of within(screen.getByRole('navigation')).getAllByRole('link')) {
      expect(link).toHaveAttribute('data-filter', 'view');
    }
  });

  it.each(['en', 'uk'] as const)('lists the Status options in %s (AC-6)', async (locale) => {
    renderBar('', locale);

    expect(await listed(newUser(), TEXT[locale].status)).toEqual([
      TEXT[locale].allStatuses,
      locale === 'en' ? 'Active' : 'Активні',
      locale === 'en' ? 'Completed' : 'Виконані',
    ]);
  });

  it('lists the Priority options "All ..." then P1 to P3 (AC-6)', async () => {
    renderBar();

    expect(await listed(newUser(), 'Priority')).toEqual(['All priorities', 'P1', 'P2', 'P3']);
  });

  it.each(['en', 'uk'] as const)(
    'lists "All projects" then every Project in order, archived ones suffixed in %s (AC-6)',
    async (locale) => {
      renderBar('', locale);

      expect(await listed(newUser(), TEXT[locale].project)).toEqual([
        TEXT[locale].allProjects,
        'Health Plan',
        `Old Plan ${TEXT[locale].suffix}`,
      ]);
    },
  );

  it('shows the filters of the URL as the chosen labels, the archived Project suffixed (AC-6)', () => {
    renderBar(`view=all&status=completed&projectId=${OLD}&priority=3`);

    expect(control('Status').textContent).toBe('Completed');
    expect(control('Project').textContent).toBe('Old Plan (archived)');
    expect(control('Priority').textContent).toBe('P3');
  });

  it('marks the chosen option of an open list with aria-selected (AC-6)', async () => {
    renderBar(`status=completed`);

    await newUser().click(control('Status'));

    expect(await screen.findByRole('option', { name: 'Completed' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByRole('option', { name: 'All statuses' })).toHaveAttribute(
      'aria-selected',
      'false',
    );
  });

  it('shows the "All ..." option and ignores an invalid or unknown value (AC-6)', () => {
    renderBar('status=zzz&priority=9&projectId=11111111-1111-4111-8111-111111111111');

    expect(control('Status').textContent).toBe('All statuses');
    expect(control('Project').textContent).toBe('All projects');
    expect(control('Priority').textContent).toBe('All priorities');
    expect(push).not.toHaveBeenCalled();
    expect(screen.queryByRole('link', { name: 'Clear filters' })).not.toBeInTheDocument();
  });

  it('draws the "All ..." option as a real choice, never as a placeholder (AC-6, C5)', () => {
    renderBar();

    for (const [name, label] of [
      ['Status', 'All statuses'],
      ['Project', 'All projects'],
      ['Priority', 'All priorities'],
    ]) {
      expect(control(name).textContent).toBe(label);
      expect(control(name)).not.toHaveAttribute('data-placeholder');
    }
  });

  it('pushes the new href without scrolling when a select changes (AC-1, AC-2)', async () => {
    renderBar('view=archived');

    await choose(newUser(), 'Status', 'Completed');

    expect(push).toHaveBeenCalledExactlyOnceWith('/en/goals?view=archived&status=completed', {
      scroll: false,
    });
  });

  it('pushes the Project and Priority values and combines them (AC-2)', async () => {
    renderBar('status=active');
    const user = newUser();

    await choose(user, 'Project', 'Health Plan');
    await choose(user, 'Priority', 'P2');

    expect(push.mock.calls.map((call) => call[0])).toEqual([
      `/en/goals?status=active&projectId=${ID}`,
      '/en/goals?status=active&priority=2',
    ]);
  });

  it('removes the filter when "All ..." is chosen (AC-2)', async () => {
    renderBar('status=completed&priority=1');

    await choose(newUser(), 'Status', 'All statuses');

    expect(push).toHaveBeenCalledExactlyOnceWith('/en/goals?priority=1', { scroll: false });
  });

  it('shows Clear filters only for a non-default state, linking to the bare list (AC-4)', () => {
    const { unmount } = renderBar('');
    expect(screen.queryByRole('link', { name: 'Clear filters' })).not.toBeInTheDocument();
    unmount();

    renderBar('priority=2');
    expect(screen.getByRole('link', { name: 'Clear filters' })).toHaveAttribute(
      'href',
      '/en/goals',
    );
  });

  it.each(['view=all', 'view=archived', 'status=active'])(
    'shows Clear filters for "%s" (AC-4)',
    (query) => {
      renderBar(query);

      expect(screen.getByRole('link', { name: 'Clear filters' })).toBeVisible();
    },
  );

  it('shows the Ukrainian Clear filters link with the uk locale (AC-4)', () => {
    renderBar('view=all', 'uk');

    expect(screen.getByRole('link', { name: 'Скинути фільтри' })).toHaveAttribute(
      'href',
      '/uk/goals',
    );
  });

  it('disables no control (AC-1)', () => {
    renderBar('view=all&status=active');

    for (const select of screen.getAllByRole('combobox')) expect(select).toBeEnabled();
    expect(screen.getAllByRole('combobox')).toHaveLength(3);
  });
});

describe('GoalFilterBar with several bars in the document (AC-1, C7, R6)', () => {
  function renderTwo(query = '') {
    search = query;
    return render(
      <TestProviders>
        <Activity mode="hidden">
          <div data-testid="A">
            <GoalFilterBar projects={projects} />
          </div>
        </Activity>
        <div data-testid="B">
          <GoalFilterBar projects={projects} />
        </div>
      </TestProviders>,
    );
  }
  const barB = () => within(screen.getByTestId('B'));

  it('keeps the accessible names of the visible bar with a hidden bar earlier in the document (AC-1)', () => {
    renderTwo();

    expect(barB().getByRole('combobox', { name: 'Status' })).toBeVisible();
    expect(barB().getByRole('combobox', { name: 'Project' })).toBeVisible();
    expect(barB().getByRole('combobox', { name: 'Priority' })).toBeVisible();
    expect(barB().getByRole('navigation', { name: 'Archive view' })).toBeVisible();
  });

  it.each([
    ['status', 'Status'],
    ['projectId', 'Project'],
    ['priority', 'Priority'],
  ] as const)(
    'focuses the %s select of the visible bar for its marked href (AC-1)',
    (control, name) => {
      markGoalFilterFocus({ control, href: '/en/goals' });

      renderTwo();

      expect(barB().getByRole('combobox', { name })).toHaveFocus();
      expect(takeGoalFilterFocus('/en/goals')).toBeNull();
    },
  );

  it('focuses the selected pill of the visible bar for a view mark (AC-1)', () => {
    markGoalFilterFocus({ control: 'view', href: '/en/goals?view=all' });

    renderTwo('view=all');

    expect(barB().getByRole('link', { name: 'All' })).toHaveFocus();
  });

  it('focuses nothing for another href (AC-1)', () => {
    markGoalFilterFocus({ control: 'status', href: '/en/goals?status=completed' });

    renderTwo('');

    expect(document.body).toHaveFocus();
  });

  it('focuses nothing when no mark was set (AC-1)', () => {
    renderTwo('status=active');

    expect(document.body).toHaveFocus();
  });
});

describe('GoalFilterBar Enter on a closed select (D-03-37, D-03-40, AC-2, AC-3)', () => {
  it.each(['Status', 'Project', 'Priority'])(
    'opens the %s list on Enter, leaves the URL alone until an option is chosen (AC-2)',
    async (name) => {
      const user = newUser();
      renderBar('status=active');
      act(() => control(name).focus());

      await user.keyboard('{Enter}');

      expect(await screen.findByRole('listbox')).toBeInTheDocument();
      expect(control(name)).toHaveAttribute('aria-expanded', 'true');
      expect(push).not.toHaveBeenCalled();
      await user.keyboard('{Escape}');
      await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
      await waitFor(() => expect(control(name)).toHaveFocus());
      expect(push).not.toHaveBeenCalled();
    },
  );

  it('chooses the highlighted option with the arrows and Enter: one push, the focus back on the select (AC-3)', async () => {
    const user = newUser();
    renderBar();
    act(() => control('Priority').focus());

    await user.keyboard('{Enter}');
    await screen.findByRole('listbox');
    await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');

    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
    expect(push).toHaveBeenCalledExactlyOnceWith('/en/goals?priority=2', { scroll: false });
    await waitFor(() => expect(control('Priority')).toHaveFocus());
  });

  it('chooses with Space too (AC-3)', async () => {
    const user = newUser();
    renderBar();
    act(() => control('Status').focus());

    await user.keyboard(' ');
    await screen.findByRole('listbox');
    await user.keyboard('{ArrowDown}{ArrowDown} ');

    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
    expect(push).toHaveBeenCalledExactlyOnceWith('/en/goals?status=completed', { scroll: false });
  });

  it('pushes nothing when the chosen option is the one already shown, or on Escape or Tab (AC-2, AC-3)', async () => {
    const user = newUser();
    renderBar('status=active');
    await choose(user, 'Status', 'Active');
    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());

    act(() => control('Priority').focus());
    await user.keyboard('{Enter}');
    await screen.findByRole('listbox');
    await user.keyboard('{ArrowDown}{Tab}');
    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());

    expect(push).not.toHaveBeenCalled();
  });

  it('keeps the focus on the trigger marked with data-filter after a choice (AC-3)', async () => {
    const user = newUser();
    renderBar();

    await choose(user, 'Project', 'Health Plan');

    await waitFor(() => expect(control('Project')).toHaveFocus());
    expect(control('Project')).toHaveAttribute('data-filter', 'projectId');
  });
});

describe('GoalFilterBar search in a long Project list (AC-7, P-1, P-2)', () => {
  const NAMES = ['Atlas', 'Borealis', 'Cedar', 'Delta', 'Ember', 'Fjord', 'Glacier', 'Harbor'];
  const many = (count: number): ProjectFilterOption[] =>
    NAMES.slice(0, count).map((name, index) => ({
      id: `0f8fad5b-d9cb-469f-a165-70867728950${index}`,
      name,
      archived: false,
    }));
  const filter = (key: string) => document.querySelector(`[data-filter="${key}"]`);
  const searchField = () => screen.queryByRole('textbox', { name: 'Search projects\u2026' });

  function renderMany(count: number, query = '') {
    search = query;
    return render(
      <TestProviders>
        <GoalFilterBar projects={many(count)} />
      </TestProviders>,
    );
  }

  async function openProject(user: User) {
    await user.click(control('Project'));
    await screen.findByRole('listbox');
  }

  it('shows the search field in the Project filter with 8 Projects, "All projects" making 9 options (AC-7)', async () => {
    renderMany(8);

    await openProject(newUser());

    expect(
      await screen.findByRole('textbox', { name: 'Search projects\u2026' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Project' })).toBeInTheDocument();
  });

  it('puts "Search projects…" on the field as placeholder and name (AC-7, P-12)', async () => {
    renderMany(8);

    await openProject(newUser());

    const field = await screen.findByRole('textbox', { name: 'Search projects\u2026' });
    expect(field).toHaveAttribute('placeholder', 'Search projects\u2026');
    expect(field).toHaveAttribute('aria-label', 'Search projects\u2026');
  });

  it('shows no search field with 7 Projects, 8 options with "All projects" (AC-7)', async () => {
    renderMany(7);

    await openProject(newUser());

    expect(searchField()).toBeNull();
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it.each([
    ['Status', 3],
    ['Priority', 4],
  ])(
    'shows no search field in the %s filter even beside a long Project list (AC-7)',
    async (name, count) => {
      renderMany(8);
      const user = newUser();

      await user.click(control(name));

      expect(await screen.findAllByRole('option')).toHaveLength(count);
      expect(searchField()).toBeNull();
      expect(screen.queryByRole('textbox')).toBeNull();
    },
  );

  it('typing a query, highlighting and closing navigate nothing (AC-2, AC-7)', async () => {
    renderMany(8);
    const user = newUser();
    await openProject(user);
    await waitFor(() => expect(searchField()).toHaveFocus());

    await user.keyboard('bore');
    expect(await screen.findAllByRole('option')).toHaveLength(1);
    await user.keyboard('{ArrowDown}');
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());

    expect(push).not.toHaveBeenCalled();
  });

  it('choosing a filtered option pushes once and puts the focus back on the Project filter (AC-3, AC-7)', async () => {
    renderMany(8);
    const user = newUser();
    await openProject(user);
    await waitFor(() => expect(searchField()).toHaveFocus());

    await user.keyboard('glac');
    await user.click(await screen.findByRole('option', { name: 'Glacier' }));

    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
    expect(push).toHaveBeenCalledExactlyOnceWith(
      '/en/goals?projectId=0f8fad5b-d9cb-469f-a165-708677289506',
      { scroll: false },
    );
    await waitFor(() => expect(filter('projectId')).toHaveFocus());
  });

  it('Enter in the field chooses the first match and pushes once (AC-7, P-6)', async () => {
    renderMany(8);
    const user = newUser();
    await openProject(user);
    await waitFor(() => expect(searchField()).toHaveFocus());

    await user.keyboard('cedar{Enter}');

    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
    expect(push).toHaveBeenCalledExactlyOnceWith(
      '/en/goals?projectId=0f8fad5b-d9cb-469f-a165-708677289502',
      { scroll: false },
    );
  });

  it('"All projects" stays a listed, real choice that clears the filter, found by search (AC-6, AC-7)', async () => {
    renderMany(8, 'projectId=0f8fad5b-d9cb-469f-a165-708677289506');
    const user = newUser();
    expect(control('Project').textContent).toBe('Glacier');
    await openProject(user);
    await waitFor(() => expect(searchField()).toHaveFocus());

    await user.keyboard('all{Enter}');

    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
    expect(push).toHaveBeenCalledExactlyOnceWith('/en/goals', { scroll: false });
  });

  it('Enter with an empty query or no match pushes nothing (AC-2, AC-7, P-6)', async () => {
    renderMany(8, 'projectId=0f8fad5b-d9cb-469f-a165-708677289506');
    const user = newUser();
    await openProject(user);
    await waitFor(() => expect(searchField()).toHaveFocus());

    await user.keyboard('{Enter}');
    await user.keyboard('qqq{Enter}');

    expect(screen.getByRole('listbox')).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });
});

describe('GoalFilterBar Clear filters focus (US-00-24-web)', () => {
  const clear = () => screen.getByRole('link', { name: 'Clear filters' });

  it('marks the Status focus for the bare list on a plain click (AC-1)', async () => {
    renderBar('priority=2&status=active');

    await newUser().click(clear());

    expect(takeGoalFilterFocus('/en/goals')).toBe('status');
  });

  it('marks the Status focus for the bare list of the locale (AC-1)', async () => {
    renderBar('view=all', 'uk');

    await newUser().click(screen.getByRole('link', { name: 'Скинути фільтри' }));

    expect(takeGoalFilterFocus('/uk/goals')).toBe('status');
  });

  it('marks nothing on a modified click (AC-1)', async () => {
    const user = newUser();
    renderBar('priority=2');

    await user.keyboard('{Meta>}');
    await user.click(clear());
    await user.keyboard('{/Meta}');

    expect(takeGoalFilterFocus('/en/goals')).toBeNull();
  });

  it('after the clear, focus is on Status and Tab goes Project, Priority, with no Clear link and no live region (AC-1, AC-2)', async () => {
    const user = newUser();
    markGoalFilterFocus({ control: 'status', href: '/en/goals' });

    renderBar('');

    expect(control('Status')).toHaveFocus();
    expect(screen.queryByRole('link', { name: 'Clear filters' })).not.toBeInTheDocument();
    await user.tab();
    expect(control('Project')).toHaveFocus();
    await user.tab();
    expect(control('Priority')).toHaveFocus();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
