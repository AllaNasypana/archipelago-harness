import { act, renderHook } from '@testing-library/react';
import { AddContribution } from '../components/add-contribution';
import type { SavedContribution } from '../types';
import { useSavedContribution } from './use-saved-contribution';
import { useSavedContributionState } from './use-saved-contribution-state';

const ENTRY: SavedContribution = {
  date: '2026-11-30',
  goalId: 'g-1',
  projectId: 'p-1',
  week: { weekStart: '2026-11-30', weekEnd: '2026-12-06' },
};

afterEach(() => {
  window.history.replaceState({}, '', '/');
});

describe('useSavedContributionState (AC-5)', () => {
  it('starts with no stamp (AC-5)', () => {
    const { result } = renderHook(() => useSavedContributionState());

    expect(result.current.stamp).toBeNull();
  });

  it('stamps the entry with the pathname and the search of the page URL at the moment of the report (AC-5, pattern 13)', () => {
    window.history.replaceState({}, '', '/en/contributions?from=2026-12-01&goalId=g');
    const { result } = renderHook(() => useSavedContributionState());

    act(() => result.current.report(ENTRY));

    expect(result.current.stamp).toEqual({
      entry: ENTRY,
      pathname: '/en/contributions',
      search: 'from=2026-12-01&goalId=g',
    });
  });

  it('stamps the URL of the report, not the one of the mount (AC-5)', () => {
    window.history.replaceState({}, '', '/en/contributions');
    const { result } = renderHook(() => useSavedContributionState());
    window.history.replaceState({}, '', '/en/contributions?goalId=x');

    act(() => result.current.report(ENTRY));

    expect(result.current.stamp?.search).toBe('goalId=x');
  });

  it('replaces the stamp on a second report (AC-5)', () => {
    const { result } = renderHook(() => useSavedContributionState());
    act(() => result.current.report(ENTRY));

    act(() => result.current.report({ ...ENTRY, date: '2026-12-01' }));

    expect(result.current.stamp?.entry.date).toBe('2026-12-01');
  });

  it('clears the stamp for report(null) and for clear() (AC-2, AC-4)', () => {
    const { result } = renderHook(() => useSavedContributionState());
    act(() => result.current.report(ENTRY));

    act(() => result.current.report(null));
    expect(result.current.stamp).toBeNull();

    act(() => result.current.report(ENTRY));
    act(() => result.current.clear());
    expect(result.current.stamp).toBeNull();
  });
});

describe('useSavedContribution (AC-4, AC-5)', () => {
  it('reads the value of the AddContribution owner and throws outside it (pattern 05)', () => {
    const inside = renderHook(() => useSavedContribution(), {
      wrapper: ({ children }) => <AddContribution dialog={null}>{children}</AddContribution>,
    });
    expect(inside.result.current.stamp).toBeNull();
    expect(typeof inside.result.current.report).toBe('function');
    expect(typeof inside.result.current.clear).toBe('function');

    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderHook(() => useSavedContribution())).toThrow();
  });
});
