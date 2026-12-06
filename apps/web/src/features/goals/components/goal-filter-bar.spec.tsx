import { Activity } from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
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

const MUTED_WHEN_EMPTY = 'has-[option[value=""]:checked]:text-muted-foreground';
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

  it('names each select after its filter and marks it for the focus lookup (AC-1)', () => {
    renderBar();

    for (const [name, key] of [
      ['Status', 'status'],
      ['Project', 'projectId'],
      ['Priority', 'priority'],
    ] as const) {
      const select = screen.getByRole('combobox', { name });
      expect(select).toHaveAttribute('name', key);
      expect(select).toHaveAttribute('data-filter', key);
    }
    for (const link of within(screen.getByRole('navigation')).getAllByRole('link')) {
      expect(link).toHaveAttribute('data-filter', 'view');
    }
  });

  it.each(['en', 'uk'] as const)('lists the Status options in %s (AC-1)', (locale) => {
    renderBar('', locale);

    const options = within(screen.getByRole('combobox', { name: TEXT[locale].status }))
      .getAllByRole('option')
      .map((o) => [o.getAttribute('value'), o.textContent]);
    expect(options).toEqual([
      ['', TEXT[locale].allStatuses],
      ['active', locale === 'en' ? 'Active' : 'Активні'],
      ['completed', locale === 'en' ? 'Completed' : 'Виконані'],
    ]);
  });

  it('lists the Priority options P1 to P3 with the values 1 to 3 (AC-1, AC-2)', () => {
    renderBar();

    const options = within(screen.getByRole('combobox', { name: 'Priority' }))
      .getAllByRole('option')
      .map((o) => [o.getAttribute('value'), o.textContent]);
    expect(options).toEqual([
      ['', 'All priorities'],
      ['1', 'P1'],
      ['2', 'P2'],
      ['3', 'P3'],
    ]);
  });

  it.each(['en', 'uk'] as const)(
    'lists "All projects" then every Project in order, archived ones suffixed in %s (AC-1)',
    (locale) => {
      renderBar('', locale);

      const options = within(screen.getByRole('combobox', { name: TEXT[locale].project }))
        .getAllByRole('option')
        .map((o) => [o.getAttribute('value'), o.textContent]);
      expect(options).toEqual([
        ['', TEXT[locale].allProjects],
        [ID, 'Health Plan'],
        [OLD, `Old Plan ${TEXT[locale].suffix}`],
      ]);
    },
  );

  it('shows the filters of the URL as the selected values (AC-3)', () => {
    renderBar(`view=all&status=completed&projectId=${OLD}&priority=3`);

    expect(screen.getByRole('combobox', { name: 'Status' })).toHaveValue('completed');
    expect(screen.getByRole('combobox', { name: 'Project' })).toHaveValue(OLD);
    expect(screen.getByRole('combobox', { name: 'Priority' })).toHaveValue('3');
  });

  it('shows the "All ..." option and ignores an invalid or unknown value (AC-4)', () => {
    renderBar('status=zzz&priority=9&projectId=11111111-1111-4111-8111-111111111111');

    expect(screen.getByRole('combobox', { name: 'Status' })).toHaveValue('');
    expect(screen.getByRole('combobox', { name: 'Project' })).toHaveValue('');
    expect(screen.getByRole('combobox', { name: 'Priority' })).toHaveValue('');
    expect(push).not.toHaveBeenCalled();
    expect(screen.queryByRole('link', { name: 'Clear filters' })).not.toBeInTheDocument();
  });

  it('draws the "All ..." option in normal text, not muted (AC-1, C5)', () => {
    renderBar();

    for (const name of ['Status', 'Project', 'Priority']) {
      expect(screen.getByRole('combobox', { name }).className).not.toContain(MUTED_WHEN_EMPTY);
    }
  });

  it('pushes the new href without scrolling when a select changes (AC-1, AC-2)', async () => {
    renderBar('view=archived');

    await userEvent
      .setup()
      .selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'completed');

    expect(push).toHaveBeenCalledExactlyOnceWith('/en/goals?view=archived&status=completed', {
      scroll: false,
    });
  });

  it('pushes the Project and Priority values and combines them (AC-2)', async () => {
    renderBar('status=active');
    const user = userEvent.setup();

    await user.selectOptions(screen.getByRole('combobox', { name: 'Project' }), ID);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Priority' }), '2');

    expect(push.mock.calls.map((call) => call[0])).toEqual([
      `/en/goals?status=active&projectId=${ID}`,
      '/en/goals?status=active&priority=2',
    ]);
  });

  it('removes the filter when "All ..." is chosen (AC-2)', async () => {
    renderBar('status=completed&priority=1');

    await userEvent.setup().selectOptions(screen.getByRole('combobox', { name: 'Status' }), '');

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

describe('GoalFilterBar Enter on a closed select (US-00-21-web AC-2, AC-3)', () => {
  const proto = HTMLSelectElement.prototype as { showPicker?: () => void };
  const showPicker = vi.fn();
  beforeEach(() => {
    showPicker.mockReset();
    proto.showPicker = showPicker;
  });
  afterEach(() => {
    delete proto.showPicker;
  });

  it.each(['Status', 'Project', 'Priority'])(
    'opens the %s list, leaves the URL alone and keeps the focus (AC-2)',
    (name) => {
      renderBar('status=active');
      const select = screen.getByRole('combobox', { name });
      select.focus();

      expect(fireEvent.keyDown(select, { key: 'Enter' })).toBe(false);

      expect(showPicker).toHaveBeenCalledTimes(1);
      expect(push).not.toHaveBeenCalled();
      expect(select).toHaveFocus();
    },
  );

  it('still pushes the href when an option is chosen afterwards (AC-3)', async () => {
    renderBar();
    const select = screen.getByRole('combobox', { name: 'Priority' });
    fireEvent.keyDown(select, { key: 'Enter' });

    await userEvent.setup().selectOptions(select, '2');

    expect(push).toHaveBeenCalledExactlyOnceWith('/en/goals?priority=2', { scroll: false });
  });
});
