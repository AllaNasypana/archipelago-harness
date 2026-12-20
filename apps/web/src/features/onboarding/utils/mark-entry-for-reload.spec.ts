import { markEntryForReload } from './mark-entry-for-reload';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('markEntryForReload (US-06-14-web AC-3, AC-4)', () => {
  it('replaces the entry with the href and a state Next treats as its own, without its tree (AC-3)', () => {
    const replaceState = vi.spyOn(window.history, 'replaceState');

    markEntryForReload('/en/onboarding/project?project=p-1');

    expect(replaceState).toHaveBeenCalledExactlyOnceWith(
      { _N: true },
      '',
      '/en/onboarding/project?project=p-1',
    );
    expect(window.history.state).toEqual({ _N: true });
    expect(window.location.pathname + window.location.search).toBe(
      '/en/onboarding/project?project=p-1',
    );
  });
});
