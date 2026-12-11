import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { takeFilterFocus } from '@/lib/utils/pending-filter-focus';
import type { FilterGoal, FilterProject } from '../types';
import { useContributionFilters } from './use-contribution-filters';

let search = '';
const push = vi.fn<(href: string, options?: { scroll: boolean }) => unknown>();
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(search),
  useRouter: () => ({ push }),
}));

const WEEK = { today: '2026-12-10', weekStart: '2026-12-07', weekEnd: '2026-12-13' };
const P1 = '0f8fad5b-d9cb-469f-a165-70867728950e';
const P2 = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
const G1 = '11111111-1111-4111-8111-111111111111';
const G2 = '22222222-2222-4222-8222-222222222222';
const G3 = '33333333-3333-4333-8333-333333333333';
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
const goals = [goal(G1, 'Run', P1), goal(G2, 'Swim', P2), goal(G3, 'Bike', P1, true)];
const OPTIONS_TEXT = {
  en: ['All projects', 'Old Plan (archived)', 'All goals', 'Bike (archived)'],
  uk: ['Усі проєкти', 'Old Plan (архівний)', 'Усі цілі', 'Bike (архівна)'],
} as const;

const wrapper = (locale: Locale) =>
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <I18nProvider locale={locale} messages={getMessages(locale)}>
        {children}
      </I18nProvider>
    );
  };
function setup(query = '', locale: Locale = 'en') {
  search = query;
  return renderHook(() => useContributionFilters({ week: WEEK, projects, goals }), {
    wrapper: wrapper(locale),
  });
}

beforeEach(() => {
  push.mockReset();
  takeFilterFocus('/en/contributions');
});

describe('useContributionFilters state (AC-2, AC-4)', () => {
  it('shows the api week for an empty URL, with no error and no Clear (AC-2, AC-6a)', () => {
    const { result } = setup();

    expect(result.current.filters).toEqual({});
    expect(result.current.shown).toEqual({ from: '2026-12-07', to: '2026-12-13' });
    expect(result.current.rangeError).toBe(false);
    expect(result.current.isPending).toBe(false);
    expect(result.current.clearHref).toBeNull();
    expect(result.current.rootRef).toHaveProperty('current');
  });

  it('shows a lone URL date and leaves the other field empty (AC-2)', () => {
    expect(setup('to=2026-12-09').result.current.shown).toEqual({ from: '', to: '2026-12-09' });
  });

  it('shows the dates of a reversed URL, marked with the message (AC-4)', () => {
    const { result } = setup('from=2026-12-05&to=2026-12-03');

    expect(result.current.shown).toEqual({ from: '2026-12-05', to: '2026-12-03' });
    expect(result.current.rangeError).toBe(true);
  });

  it.each([
    ['en', '/en/contributions'],
    ['uk', '/uk/contributions'],
  ] as const)('has clearHref %s with a filter (AC-6a)', (locale, href) => {
    expect(setup(`projectId=${P1}`, locale).result.current.clearHref).toBe(href);
  });

  it('has no clearHref when only malformed values are in the URL (AC-6a, AC-7e)', () => {
    expect(setup('from=nope&projectId=abc').result.current.clearHref).toBeNull();
  });

  it.each(['en', 'uk'] as const)('builds the %s option lists (AC-1)', (locale) => {
    const [allProjects, oldProject, allGoals, archivedGoal] = OPTIONS_TEXT[locale];
    const { result } = setup('', locale);

    expect(result.current.projectOptions.map((option) => option.label)).toEqual([
      allProjects,
      'Health Plan',
      oldProject,
    ]);
    expect(result.current.goalOptions.map((option) => option.label)).toEqual([
      allGoals,
      'Run',
      'Swim',
      archivedGoal,
    ]);
  });

  it('narrows the Goal options to the selected Project and adds a URL Goal of another one (AC-1, AC-7b)', () => {
    const narrowed = setup(`projectId=${P1}`).result.current.goalOptions;
    expect(narrowed.map((option) => option.value)).toEqual(['', G1, G3]);

    const foreign = setup(`projectId=${P1}&goalId=${G2}`).result.current.goalOptions;
    expect(foreign.map((option) => option.value)).toEqual(['', G1, G2, G3]);
  });
});

describe('useContributionFilters from Goal Details (US-04-25-web AC-1, AC-3, AC-4, AC-5)', () => {
  const FROM_GOAL = `to=2026-12-10&projectId=${P1}&goalId=${G1}`;

  it('reads the Project, the Goal and To, shows From empty and narrows the Goals (AC-1)', () => {
    const { result } = setup(FROM_GOAL);

    expect(result.current.filters).toEqual({ to: '2026-12-10', projectId: P1, goalId: G1 });
    expect(result.current.shown).toEqual({ from: '', to: '2026-12-10' });
    expect(result.current.goalOptions.map((option) => option.value)).toEqual(['', G1, G3]);
  });

  it('keeps its state from the URL alone and clears to the bare path (AC-3)', () => {
    const first = setup(FROM_GOAL).result.current;
    const second = setup(FROM_GOAL).result.current;

    expect(first.clearHref).toBe('/en/contributions');
    expect(second.filters).toEqual(first.filters);
    expect(second.shown).toEqual(first.shown);
    expect(second.clearHref).toBe(first.clearHref);
  });

  it.each([
    ['en', 'Old Plan (archived)'],
    ['uk', 'Old Plan (архівний)'],
  ] as const)('labels an archived Project of the link in %s (AC-4)', (locale, label) => {
    const { result } = setup(`to=2026-12-10&projectId=${P2}&goalId=${G2}`, locale);

    expect(result.current.filters.projectId).toBe(P2);
    expect(result.current.projectOptions.find((option) => option.value === P2)?.label).toBe(label);
  });

  it('has no Project filter, so the bar shows "All", when the link has none (AC-5)', () => {
    const { result } = setup(`to=2026-12-10&goalId=${G1}`);

    expect(result.current.filters.projectId).toBeUndefined();
    expect(result.current.filters.goalId).toBe(G1);
  });
});

describe('useContributionFilters date picks (AC-1, AC-2, AC-3)', () => {
  it('pushes once with scroll disabled, writing both shown dates (AC-1, C1)', () => {
    const { result } = setup();

    act(() => result.current.handleDatePick('from', '2026-12-08'));

    expect(push).toHaveBeenCalledExactlyOnceWith(
      '/en/contributions?from=2026-12-08&to=2026-12-13',
      { scroll: false },
    );
  });

  it('keeps the other parameters and a lone date lone (AC-1, D-04-04)', () => {
    const { result } = setup(`to=2026-12-09&projectId=${P1}`);

    act(() => result.current.handleDatePick('to', '2026-12-05'));

    expect(push).toHaveBeenCalledExactlyOnceWith(
      `/en/contributions?to=2026-12-05&projectId=${P1}`,
      {
        scroll: false,
      },
    );
  });

  it('shows a rejected pick as a draft, with the message, and pushes nothing (AC-3)', () => {
    const { result } = setup('to=2026-12-03');

    act(() => result.current.handleDatePick('from', '2026-12-05'));

    expect(push).not.toHaveBeenCalled();
    expect(result.current.shown).toEqual({ from: '2026-12-05', to: '2026-12-03' });
    expect(result.current.rangeError).toBe(true);
    expect(result.current.filters).toEqual({ to: '2026-12-03' });
  });

  it('rejects a From after the default week end and shows it as a draft (AC-3)', () => {
    const { result } = setup();

    act(() => result.current.handleDatePick('from', '2026-12-14'));

    expect(push).not.toHaveBeenCalled();
    expect(result.current.shown.from).toBe('2026-12-14');
    expect(result.current.rangeError).toBe(true);
  });

  it('drops the draft with a valid pick in the other field and navigates with the shown values (AC-3)', () => {
    const { result } = setup('from=2026-12-01&to=2026-12-03');
    act(() => result.current.handleDatePick('from', '2026-12-05'));

    act(() => result.current.handleDatePick('to', '2026-12-08'));

    expect(push).toHaveBeenCalledExactlyOnceWith(
      '/en/contributions?from=2026-12-01&to=2026-12-08',
      { scroll: false },
    );
    expect(result.current.rangeError).toBe(false);
    expect(result.current.shown).toEqual({ from: '2026-12-01', to: '2026-12-03' });
  });

  it('drops the draft with a valid pick in the same field (AC-3)', () => {
    const { result } = setup('to=2026-12-03');
    act(() => result.current.handleDatePick('from', '2026-12-05'));

    act(() => result.current.handleDatePick('from', '2026-12-02'));

    expect(push).toHaveBeenCalledExactlyOnceWith(
      '/en/contributions?from=2026-12-02&to=2026-12-03',
      {
        scroll: false,
      },
    );
    expect(result.current.rangeError).toBe(false);
  });

  it('a later rejected pick replaces the draft (AC-3)', () => {
    const { result } = setup('to=2026-12-03');
    act(() => result.current.handleDatePick('from', '2026-12-05'));

    act(() => result.current.handleDatePick('from', '2026-12-06'));

    expect(result.current.shown.from).toBe('2026-12-06');
    expect(push).not.toHaveBeenCalled();
  });

  it('drops the draft when the URL search changes, and a return to the same URL does not revive it (C2)', () => {
    const { result, rerender } = setup('to=2026-12-03');
    act(() => result.current.handleDatePick('from', '2026-12-05'));
    expect(result.current.rangeError).toBe(true);

    search = `to=2026-12-03&projectId=${P1}`;
    rerender();
    expect(result.current.rangeError).toBe(false);
    expect(result.current.shown).toEqual({ from: '', to: '2026-12-03' });

    search = 'to=2026-12-03';
    rerender();
    expect(result.current.rangeError).toBe(false);
    expect(result.current.shown).toEqual({ from: '', to: '2026-12-03' });
  });

  it('keeps the draft while the search stays the same (AC-3)', () => {
    const { result, rerender } = setup('to=2026-12-03');
    act(() => result.current.handleDatePick('from', '2026-12-05'));

    rerender();

    expect(result.current.rangeError).toBe(true);
  });
});

describe('useContributionFilters selects (AC-1, AC-7d)', () => {
  it('pushes the Project once, keeping the dates (AC-1)', () => {
    const { result } = setup('from=2026-12-01&to=2026-12-03');

    act(() => result.current.handleSelect('projectId', P1));

    expect(push).toHaveBeenCalledExactlyOnceWith(
      `/en/contributions?from=2026-12-01&to=2026-12-03&projectId=${P1}`,
      { scroll: false },
    );
  });

  it('drops a goalId that is not of the chosen Project in the same navigation (AC-7d)', () => {
    const { result } = setup(`projectId=${P2}&goalId=${G2}`);

    act(() => result.current.handleSelect('projectId', P1));

    expect(push.mock.calls[0]?.[0]).toBe(`/en/contributions?projectId=${P1}`);
  });

  it('keeps a goalId of the chosen Project (AC-7d)', () => {
    const { result } = setup(`goalId=${G1}`);

    act(() => result.current.handleSelect('projectId', P1));

    expect(push.mock.calls[0]?.[0]).toBe(`/en/contributions?projectId=${P1}&goalId=${G1}`);
  });

  it('removes the Project for "" and keeps the goalId (AC-7d, F8a)', () => {
    const { result } = setup(`projectId=${P1}&goalId=${G1}`);

    act(() => result.current.handleSelect('projectId', ''));

    expect(push.mock.calls[0]?.[0]).toBe(`/en/contributions?goalId=${G1}`);
  });

  it('pushes a Goal and removes it for "" (AC-1)', () => {
    const { result } = setup(`projectId=${P1}`);

    act(() => result.current.handleSelect('goalId', G1));
    expect(push.mock.calls[0]?.[0]).toBe(`/en/contributions?projectId=${P1}&goalId=${G1}`);

    const { result: second } = setup(`projectId=${P1}&goalId=${G1}`);
    act(() => second.current.handleSelect('goalId', ''));
    expect(push.mock.calls[1]?.[0]).toBe(`/en/contributions?projectId=${P1}`);
  });

  it('pushes the bare path when the last filter is removed (AC-1)', () => {
    const { result } = setup(`goalId=${G1}`);

    act(() => result.current.handleSelect('goalId', ''));

    expect(push.mock.calls[0]?.[0]).toBe('/en/contributions');
  });

  it.each(['projectId', 'goalId'] as const)(
    'marks the focus of the %s select for the target href before pushing (AC-1)',
    (name) => {
      const { result } = setup();
      let marked: string | null = null;
      push.mockImplementation((href) => {
        marked = takeFilterFocus(href);
      });

      act(() => result.current.handleSelect(name, name === 'projectId' ? P1 : G1));

      expect(marked).toBe(name);
    },
  );
});

describe('useContributionFilters pending (AC-1)', () => {
  it('is pending from the pick until the push settles (AC-1)', async () => {
    let settle!: () => void;
    push.mockImplementation(() => new Promise<void>((resolve) => (settle = resolve)));
    const { result } = setup();

    act(() => result.current.handleDatePick('from', '2026-12-08'));
    expect(result.current.isPending).toBe(true);

    await act(async () => settle());
    expect(result.current.isPending).toBe(false);
  });
});
