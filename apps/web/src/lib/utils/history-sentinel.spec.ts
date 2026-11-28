import { isOnSentinel, pushSentinel } from './history-sentinel';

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
