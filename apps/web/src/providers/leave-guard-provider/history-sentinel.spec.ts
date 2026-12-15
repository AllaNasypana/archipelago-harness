import { isOnSentinel, markSentinel, pushSentinel } from './history-sentinel';

beforeEach(() => {
  window.history.replaceState({}, '', '/en/projects/create');
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe('pushSentinel', () => {
  it('pushes one marked entry for the current URL (AC-1)', () => {
    const push = vi.spyOn(window.history, 'pushState');

    pushSentinel();

    expect(push).toHaveBeenCalledTimes(1);
    expect(push.mock.calls[0]?.[0]).toMatchObject({ leaveGuardSentinel: true });
    expect(push.mock.calls[0]?.[2]).toBe(window.location.href);
    expect(window.location.pathname).toBe('/en/projects/create');
  });

  it("keeps the keys Next.js already stored in the entry's state (AC-1)", () => {
    window.history.replaceState({ __NA: true, __PRIVATE_NEXTJS_INTERNALS_TREE: [1] }, '');

    pushSentinel();

    expect(window.history.state).toMatchObject({
      __NA: true,
      __PRIVATE_NEXTJS_INTERNALS_TREE: [1],
      leaveGuardSentinel: true,
    });
  });
});

describe('markSentinel (US-05-03-web AC-5)', () => {
  it('marks the current entry again, keeping the keys Next.js stored, without a new entry', () => {
    window.history.replaceState({ __NA: true, __PRIVATE_NEXTJS_INTERNALS_TREE: [1] }, '');
    const length = window.history.length;
    const push = vi.spyOn(window.history, 'pushState');

    markSentinel();

    expect(window.history.state).toMatchObject({
      __NA: true,
      __PRIVATE_NEXTJS_INTERNALS_TREE: [1],
      leaveGuardSentinel: true,
    });
    expect(isOnSentinel()).toBe(true);
    expect(push).not.toHaveBeenCalled();
    expect(window.history.length).toBe(length);
    expect(window.location.pathname).toBe('/en/projects/create');
  });

  it('marks an entry with no state', () => {
    window.history.replaceState(null, '');

    markSentinel();

    expect(isOnSentinel()).toBe(true);
  });
});

describe('isOnSentinel', () => {
  it('is false on an ordinary entry and true after pushSentinel (AC-1, AC-6)', () => {
    expect(isOnSentinel()).toBe(false);

    pushSentinel();

    expect(isOnSentinel()).toBe(true);
  });

  it.each([[null], [{}], [{ leaveGuardSentinel: false }], ['sentinel']])(
    'is false for the state %j (AC-7)',
    (state) => {
      window.history.replaceState(state, '');

      expect(isOnSentinel()).toBe(false);
    },
  );

  it('is false again once the entry is replaced with an unmarked state (AC-7)', () => {
    pushSentinel();
    window.history.replaceState({}, '');

    expect(isOnSentinel()).toBe(false);
  });
});
