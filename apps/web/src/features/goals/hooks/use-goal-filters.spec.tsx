import { act, render, renderHook, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import type { ProjectFilterOption } from '../types';
import { markGoalFilterFocus, takeGoalFilterFocus } from '../utils/pending-goal-filter-focus';
import { useGoalFilters } from './use-goal-filters';

let search = '';
const push = vi.fn();
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(search),
  useRouter: () => ({ push }),
}));

const ID = '0f8fad5b-d9cb-469f-a165-70867728950e';
const projects: ProjectFilterOption[] = [
  { id: ID, name: 'Health Plan', archived: false },
  { id: '7c9e6679-7425-40de-944b-e07fc1f90ae7', name: 'Old', archived: true },
];

const wrapper = (locale: Locale) =>
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <I18nProvider locale={locale} messages={getMessages(locale)}>
        {children}
      </I18nProvider>
    );
  };

function setup(query: string, locale: Locale = 'en', options: ProjectFilterOption[] = projects) {
  search = query;
  return renderHook(() => useGoalFilters(options), { wrapper: wrapper(locale) });
}

beforeEach(() => {
  push.mockReset();
  takeGoalFilterFocus('/en/goals');
});

describe('useGoalFilters', () => {
  it('reads the default state from an empty URL, Active pill selected (AC-3)', () => {
    const { result } = setup('');

    expect(result.current.filters).toEqual({ view: 'active' });
    expect(result.current.pills.map((pill) => [pill.value, pill.selected])).toEqual([
      ['active', true],
      ['archived', false],
      ['all', false],
    ]);
  });

  it.each([
    ['view=archived', 'archived'],
    ['view=all', 'all'],
    ['view=bogus', 'active'],
    ['view=all&view=archived', 'active'],
  ])('selects the pill for "%s" → %s (AC-3)', (query, view) => {
    const { result } = setup(query);

    expect(result.current.pills.filter((p) => p.selected).map((p) => p.value)).toEqual([view]);
  });

  it('keeps the other filters in the pill hrefs (AC-2)', () => {
    const { result } = setup(`status=completed&priority=2&projectId=${ID}`);

    expect(result.current.pills.map((pill) => pill.href)).toEqual([
      `/en/goals?status=completed&projectId=${ID}&priority=2`,
      `/en/goals?view=archived&status=completed&projectId=${ID}&priority=2`,
      `/en/goals?view=all&status=completed&projectId=${ID}&priority=2`,
    ]);
  });

  it.each(['en', 'uk'] as const)('prefixes the %s locale (AC-2)', (locale) => {
    const { result } = setup('', locale);

    expect(result.current.pills.map((pill) => pill.href)).toEqual([
      `/${locale}/goals`,
      `/${locale}/goals?view=archived`,
      `/${locale}/goals?view=all`,
    ]);
  });

  it('pushes the new href once with scroll disabled when a select changes (AC-1, AC-2)', () => {
    const { result } = setup('view=archived');

    act(() => result.current.handleSelect('status', 'completed'));

    expect(push).toHaveBeenCalledExactlyOnceWith('/en/goals?view=archived&status=completed', {
      scroll: false,
    });
  });

  it.each([
    ['status', 'active', '?status=active'],
    ['projectId', ID, `?projectId=${ID}`],
    ['priority', '3', '?priority=3'],
  ] as const)('combines a %s change with the existing filters (AC-2)', (name, value, added) => {
    const { result } = setup('view=all');

    act(() => result.current.handleSelect(name, value));

    expect(push.mock.calls[0]?.[0]).toBe(`/en/goals?view=all&${added.slice(1)}`);
  });

  it('removes a filter for the empty value (AC-2)', () => {
    const { result } = setup('status=completed&priority=1');

    act(() => result.current.handleSelect('status', ''));

    expect(push).toHaveBeenCalledExactlyOnceWith('/en/goals?priority=1', { scroll: false });
  });

  it('pushes the bare path when the last filter is removed (AC-2)', () => {
    const { result } = setup('priority=1');

    act(() => result.current.handleSelect('priority', ''));

    expect(push.mock.calls[0]?.[0]).toBe('/en/goals');
  });

  it('keeps the Project filter as the matching option id (AC-2, AC-4)', () => {
    const { result } = setup(`projectId=${ID.toUpperCase()}`);

    expect(result.current.filters.projectId).toBe(ID);
  });

  it('ignores an invalid value and a Project that matches nothing, without touching the URL (AC-4)', () => {
    const { result } = setup(
      'status=zzz&priority=9&projectId=11111111-1111-4111-8111-111111111111',
    );

    expect(result.current.filters).toEqual({ view: 'active' });
    expect(push).not.toHaveBeenCalled();
  });

  it('drops the Project filter when no Project options are known (AC-4)', () => {
    const { result } = setup(`projectId=${ID}`, 'en', []);

    expect(result.current.filters.projectId).toBeUndefined();
  });

  it.each([
    ['', null],
    ['view=active', null],
    ['view=bogus&status=x&priority=7&projectId=junk', null],
    ['view=all', '/en/goals'],
    ['view=archived', '/en/goals'],
    ['status=completed', '/en/goals'],
    [`projectId=${ID}`, '/en/goals'],
    ['priority=2', '/en/goals'],
  ])('has clearHref for "%s" → %s (AC-4)', (query, href) => {
    expect(setup(query).result.current.clearHref).toBe(href);
  });

  it('builds the clear href with the locale (AC-4)', () => {
    expect(setup('status=active', 'uk').result.current.clearHref).toBe('/uk/goals');
  });

  it('marks the focus for a pill that goes elsewhere (AC-1)', () => {
    const { result } = setup('');

    act(() => result.current.handlePillNavigate('/en/goals?view=all'));

    expect(takeGoalFilterFocus('/en/goals?view=all')).toBe('view');
  });

  it('sets no mark for a pill click on the current href (AC-1)', () => {
    const { result } = setup('view=all');

    act(() => result.current.handlePillNavigate('/en/goals?view=all'));

    expect(takeGoalFilterFocus('/en/goals?view=all')).toBeNull();
  });

  it('marks the select used with the target href before pushing (AC-1)', () => {
    const { result } = setup('');
    let marked: string | null = null;
    push.mockImplementation((href: string) => {
      marked = takeGoalFilterFocus(href);
    });

    act(() => result.current.handleSelect('priority', '2'));

    expect(marked).toBe('priority');
  });

  it('gives each instance its own ids (AC-1)', () => {
    const first = setup('').result.current.ids;
    const second = setup('').result.current.ids;

    expect(first).not.toEqual(second);
  });

  it('exposes a ref for the root of the bar (AC-1)', () => {
    expect(setup('').result.current.rootRef).toHaveProperty('current');
  });
});

describe('useGoalFilters focus after Clear filters (US-00-24-web)', () => {
  function Harness() {
    const { rootRef } = useGoalFilters(projects);
    return (
      <div ref={rootRef}>
        <button type="button" data-filter="status">
          Status
        </button>
      </div>
    );
  }
  const renderHarness = (query: string) => {
    search = query;
    return render(
      <I18nProvider locale="en" messages={getMessages('en')}>
        <Harness />
      </I18nProvider>,
    );
  };

  it('focuses the Status trigger once the marked href renders, and takes the mark (AC-1)', () => {
    markGoalFilterFocus({ control: 'status', href: '/en/goals' });

    renderHarness('');

    expect(screen.getByRole('button', { name: 'Status' })).toHaveFocus();
    expect(takeGoalFilterFocus('/en/goals')).toBeNull();
  });

  it('focuses nothing when another href renders (Back), and the mark is gone (AC-3)', () => {
    markGoalFilterFocus({ control: 'status', href: '/en/goals' });

    renderHarness('status=active');

    expect(document.body).toHaveFocus();
    expect(takeGoalFilterFocus('/en/goals')).toBeNull();
  });
});
