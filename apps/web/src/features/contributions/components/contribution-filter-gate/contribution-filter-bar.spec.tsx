import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { takeFilterFocus } from '@/lib/utils/pending-filter-focus';
import { TestProviders } from '@/test/render-with-i18n';
import type { FilterGoal, FilterProject } from '../../types';
import { ContributionFilterBar } from './contribution-filter-bar';

let search = '';
const push = vi.fn<(href: string, options?: { scroll: boolean }) => unknown>();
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

const WEEK = { today: '2026-12-10', weekStart: '2026-12-07', weekEnd: '2026-12-13' };
const P1 = '0f8fad5b-d9cb-469f-a165-70867728950e';
const P2 = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
const G1 = '11111111-1111-4111-8111-111111111111';
const G2 = '22222222-2222-4222-8222-222222222222';
const UNKNOWN = '99999999-9999-4999-8999-999999999999';
const projects: FilterProject[] = [
  { id: P1, name: 'Health Plan', archived: false },
  { id: P2, name: 'Old Plan', archived: true },
];
const goal = (id: string, name: string, projectId: string, archived = false): FilterGoal => ({
  id,
  name,
  archived,
  project: { id: projectId, name: 'Plan', archived: false },
});
const goals = [goal(G1, 'Run', P1), goal(G2, 'Swim', P2, true)];
const TEXT = {
  en: ['From', 'To', 'Project', 'Goal', 'All projects', 'All goals', 'Dec 7, 2026', 'Dec 13, 2026'],
  uk: ['Від', 'До', 'Проєкт', 'Ціль', 'Усі проєкти', 'Усі цілі', '7 груд. 2026', '13 груд. 2026'],
} as const;

const newUser = () => userEvent.setup({ pointerEventsCheck: 0 });
type User = ReturnType<typeof userEvent.setup>;
// Radix hides the rest of the page while a list or calendar is open, the trigger too.
const from = () => screen.getByRole('button', { name: /^(From|Від)/, hidden: true });
const to = () => screen.getByRole('button', { name: /^(To|До)/, hidden: true });
const select = (name: string) => screen.getByRole('combobox', { name, hidden: true });
const day = (name: RegExp) => screen.getByRole('button', { name });
const isSelected = (el: HTMLElement) => el.closest('[aria-selected="true"]') !== null;
const isDisabled = (el: HTMLElement) =>
  el.matches(':disabled') || el.closest('[aria-disabled="true"]') !== null;

function renderBar(
  query = '',
  {
    locale = 'en',
    ...props
  }: { locale?: 'en' | 'uk'; projects?: FilterProject[]; goals?: FilterGoal[] } = {},
) {
  search = query;
  return render(
    <TestProviders locale={locale}>
      <ContributionFilterBar week={WEEK} projects={projects} goals={goals} {...props} />
    </TestProviders>,
  );
}
async function open(user: User, trigger: HTMLElement) {
  await user.click(trigger);
  return screen.findByRole('dialog', { name: /^(Choose a date|Вибір дати)$/ });
}
async function listed(user: User, name: string) {
  await user.click(select(name));
  const labels = (await screen.findAllByRole('option')).map((option) => option.textContent);
  await user.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
  return labels;
}

beforeEach(() => {
  push.mockReset();
  takeFilterFocus('/en/contributions');
  takeFilterFocus('/uk/contributions');
});

describe('ContributionFilterBar controls (AC-1, AC-2)', () => {
  it.each(['en', 'uk'] as const)(
    'shows four labelled controls and the api week in %s (AC-1, AC-2)',
    (locale) => {
      const [
        fromLabel,
        toLabel,
        projectLabel,
        goalLabel,
        allProjects,
        allGoals,
        weekStart,
        weekEnd,
      ] = TEXT[locale];
      renderBar('', { locale });

      expect(screen.getByText(fromLabel)).toBeVisible();
      expect(screen.getByText(toLabel)).toBeVisible();
      expect(from()).toHaveTextContent(weekStart);
      expect(to()).toHaveTextContent(weekEnd);
      expect(select(projectLabel)).toHaveTextContent(allProjects);
      expect(select(goalLabel)).toHaveTextContent(allGoals);
    },
  );

  it('tabs From, To, Project, Goal, then Clear in that order (AC-1, a11y)', async () => {
    const user = newUser();
    renderBar(`projectId=${P1}`);

    await user.tab();
    expect(from()).toHaveFocus();
    await user.tab();
    expect(to()).toHaveFocus();
    await user.tab();
    expect(select('Project')).toHaveFocus();
    await user.tab();
    expect(select('Goal')).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('link', { name: 'Clear filters' })).toHaveFocus();
  });

  it('has no Clear in either calendar and dims the days after the api today (AC-2, C4)', async () => {
    const user = newUser();
    renderBar();

    await open(user, from());

    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();
    expect(isDisabled(day(/December 11, 2026/))).toBe(true);
    expect(isDisabled(day(/December 10, 2026/))).toBe(false);
  });

  it('shows the default To after today dimmed in its calendar, and it cannot be chosen (AC-2, C4)', async () => {
    const user = newUser();
    renderBar();

    await open(user, to());

    await waitFor(() => expect(day(/December 10, 2026/)).toHaveFocus());
    expect(isSelected(day(/December 13, 2026/))).toBe(true);
    expect(isDisabled(day(/December 13, 2026/))).toBe(true);
    await user.click(day(/December 13, 2026/));
    expect(push).not.toHaveBeenCalled();
  });

  it('opens the To calendar at its right edge (AC-2, R15)', async () => {
    const user = newUser();
    renderBar();

    const dialog = await open(user, to());

    expect(dialog).toHaveAttribute('data-align', 'end');
  });

  it('shows one date alone and a placeholder for the other (AC-2, D-04-04)', () => {
    renderBar('to=2026-12-09');

    expect(from()).not.toHaveTextContent(/\d{4}/);
    expect(to()).toHaveTextContent('Dec 9, 2026');
  });
});

describe('ContributionFilterBar changes (AC-1)', () => {
  it('pushes both shown dates once, without scrolling, after a From pick (AC-1, C1)', async () => {
    const user = newUser();
    renderBar();
    await open(user, from());

    await user.click(day(/December 8, 2026/));

    expect(push).toHaveBeenCalledExactlyOnceWith(
      '/en/contributions?from=2026-12-08&to=2026-12-13',
      {
        scroll: false,
      },
    );
  });

  it('returns the focus to the date field it used (AC-1)', async () => {
    const user = newUser();
    renderBar();
    await open(user, from());

    await user.click(day(/December 8, 2026/));

    await waitFor(() => expect(from()).toHaveFocus());
  });

  it('chooses a Project: one push, the Project in the URL, the dates kept (AC-1)', async () => {
    const user = newUser();
    renderBar('from=2026-12-01&to=2026-12-03');

    await user.click(select('Project'));
    await user.click(await screen.findByRole('option', { name: 'Health Plan' }));

    expect(push).toHaveBeenCalledExactlyOnceWith(
      `/en/contributions?from=2026-12-01&to=2026-12-03&projectId=${P1}`,
      { scroll: false },
    );
  });

  it('marks the used select for the target href so it keeps the focus (AC-1)', async () => {
    const user = newUser();
    renderBar();
    let marked: string | null = null;
    push.mockImplementation((href) => {
      marked = takeFilterFocus(href);
    });

    await user.click(select('Goal'));
    await user.click(await screen.findByRole('option', { name: 'Run' }));

    expect(marked).toBe('goalId');
  });

  it('drops a Goal that is not of the chosen Project in the same push (AC-7d)', async () => {
    const user = newUser();
    renderBar(`projectId=${P2}&goalId=${G2}`);

    await user.click(select('Project'));
    await user.click(await screen.findByRole('option', { name: 'Health Plan' }));

    expect(push.mock.calls[0]?.[0]).toBe(`/en/contributions?projectId=${P1}`);
  });

  it('is busy from the pick until the push settles, with the controls enabled (AC-1, R18)', async () => {
    let settle!: () => void;
    push.mockImplementation(() => new Promise<void>((resolve) => (settle = resolve)));
    const user = newUser();
    const { container } = renderBar();
    expect(container.firstElementChild).not.toHaveAttribute('aria-busy', 'true');

    await user.click(select('Project'));
    await user.click(await screen.findByRole('option', { name: 'Health Plan' }));

    await waitFor(() => expect(container.firstElementChild).toHaveAttribute('aria-busy', 'true'));
    expect(select('Goal')).toBeEnabled();
    await act(async () => settle());
    await waitFor(() =>
      expect(container.firstElementChild).not.toHaveAttribute('aria-busy', 'true'),
    );
  });
});

describe('ContributionFilterBar options (AC-1, AC-7b, AC-7c)', () => {
  it('lists All projects and every Project, archived ones marked, in the given order (AC-1)', async () => {
    renderBar();

    expect(await listed(newUser(), 'Project')).toEqual([
      'All projects',
      'Health Plan',
      'Old Plan (archived)',
    ]);
  });

  it('lists every Goal with no Project, and only the Project Goals with one (AC-1)', async () => {
    renderBar();
    expect(await listed(newUser(), 'Goal')).toEqual(['All goals', 'Run', 'Swim (archived)']);
  });

  it('narrows the Goal list to the selected Project (AC-1)', async () => {
    renderBar(`projectId=${P1}`);

    expect(await listed(newUser(), 'Goal')).toEqual(['All goals', 'Run']);
  });

  it('shows the Goal of another Project by its name, and lists it (AC-7b)', async () => {
    renderBar(`projectId=${P1}&goalId=${G2}`);

    expect(select('Goal')).toHaveTextContent('Swim (archived)');
    expect(select('Goal')).not.toHaveTextContent('All goals');
    expect(await listed(newUser(), 'Goal')).toEqual(['All goals', 'Run', 'Swim (archived)']);
  });

  it('shows "Unknown project" / "Unknown goal" for a value with no option, never "All …" (AC-7c)', () => {
    renderBar(`projectId=${UNKNOWN}&goalId=${UNKNOWN}`);

    expect(select('Project')).toHaveTextContent('Unknown project');
    expect(select('Project')).not.toHaveTextContent('All projects');
    expect(select('Goal')).toHaveTextContent('Unknown goal');
    expect(select('Goal')).not.toHaveTextContent('All goals');
    expect(select('Project')).toHaveAttribute('data-placeholder');
  });

  it('shows them in Ukrainian, also when the options could not be read (AC-7c, F10)', () => {
    renderBar(`projectId=${P1}&goalId=${G1}`, { locale: 'uk', projects: [], goals: [] });

    expect(select('Проєкт')).toHaveTextContent('Невідомий проєкт');
    expect(select('Ціль')).toHaveTextContent('Невідома ціль');
  });

  it('shows only "All …" when the options could not be read and no ID is in the URL (AC-7c)', () => {
    renderBar('', { projects: [], goals: [] });

    expect(select('Project')).toHaveTextContent('All projects');
    expect(select('Goal')).toHaveTextContent('All goals');
  });
});

describe('ContributionFilterBar range error (AC-3, AC-4)', () => {
  const alert = () => screen.getByRole('alert');

  it('shows a rejected pick as a draft, marks both fields and sends nothing (AC-3)', async () => {
    const user = newUser();
    renderBar('to=2026-12-03');
    await open(user, from());

    await user.click(day(/December 5, 2026/));

    expect(push).not.toHaveBeenCalled();
    expect(alert()).toHaveTextContent("From can't be later than To.");
    await waitFor(() => expect(from()).toHaveTextContent('Dec 5, 2026'));
    for (const field of [from(), to()]) {
      expect(field).toHaveAttribute('aria-invalid', 'true');
      expect(field.getAttribute('aria-describedby') ?? '').toContain(alert().id);
    }
    expect(screen.getAllByRole('alert')).toHaveLength(1);
  });

  it('removes the message and the marks with a valid pick (AC-3)', async () => {
    const user = newUser();
    renderBar('to=2026-12-03');
    await open(user, from());
    await user.click(day(/December 5, 2026/));
    await open(user, from());

    await user.click(day(/December 2, 2026/));

    expect(push).toHaveBeenCalledExactlyOnceWith(
      '/en/contributions?from=2026-12-02&to=2026-12-03',
      {
        scroll: false,
      },
    );
    expect(screen.queryByRole('alert')).toBeNull();
    expect(from()).not.toHaveAttribute('aria-invalid', 'true');
  });

  it.each([
    ['en', "From can't be later than To."],
    ['uk', '«Від» не може бути пізніше за «До».'],
  ] as const)(
    'shows the message of a reversed URL in %s, with both dates shown (AC-4)',
    (locale, text) => {
      renderBar('from=2026-12-05&to=2026-12-03', { locale });

      expect(alert()).toHaveTextContent(text);
      expect(from()).toHaveAttribute('aria-invalid', 'true');
      expect(to()).toHaveAttribute('aria-invalid', 'true');
      expect(from()).toHaveTextContent(locale === 'en' ? 'Dec 5, 2026' : '5 груд. 2026');
      expect(to()).toHaveTextContent(locale === 'en' ? 'Dec 3, 2026' : '3 груд. 2026');
    },
  );

  it('shows no message and no mark for an ordered URL (AC-3)', () => {
    renderBar('from=2026-12-01&to=2026-12-03');

    expect(screen.queryByRole('alert')).toBeNull();
    expect(from()).not.toHaveAttribute('aria-invalid', 'true');
  });
});

describe('ContributionFilterBar Clear filters (AC-6a)', () => {
  it('is not shown with no filter, and not for malformed values only (AC-6a, AC-7e)', () => {
    renderBar('from=nope&projectId=abc');

    expect(from()).toBeVisible();
    expect(screen.queryByRole('link', { name: 'Clear filters' })).toBeNull();
  });

  it.each([
    ['en', 'Clear filters', '/en/contributions'],
    ['uk', 'Скинути фільтри', '/uk/contributions'],
  ] as const)(
    'is a link to the bare list with a filter in %s, marking the From focus on a click (AC-6a)',
    async (locale, name, href) => {
      renderBar(`goalId=${G1}`, { locale });

      const link = screen.getByRole('link', { name });
      expect(link).toHaveAttribute('href', href);
      await newUser().click(link);
      expect(takeFilterFocus(href)).toBe('from');
    },
  );

  it('marks nothing on a modified click (AC-6a)', async () => {
    const user = newUser();
    renderBar(`goalId=${G1}`);

    await user.keyboard('{Control>}');
    await user.click(screen.getByRole('link', { name: 'Clear filters' }));
    await user.keyboard('{/Control}');

    expect(takeFilterFocus('/en/contributions')).toBeNull();
  });
});
