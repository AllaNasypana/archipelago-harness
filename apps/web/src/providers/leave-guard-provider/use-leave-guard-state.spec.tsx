import { act, renderHook, waitFor } from '@testing-library/react';
import { getRereadSnapshot } from '@/lib/utils/page-reread-store';
import { useLeaveGuardState } from './use-leave-guard-state';

let back: ReturnType<typeof vi.spyOn>;
let push: ReturnType<typeof vi.spyOn>;
let page: HTMLElement;
let origin: HTMLButtonElement;

beforeEach(() => {
  window.history.replaceState({}, '', '/en/projects/create');
  back = vi.spyOn(window.history, 'back').mockImplementation(() => {});
  push = vi.spyOn(window.history, 'pushState');
  page = document.createElement('main');
  page.innerHTML = '<h1 tabindex="-1">Title</h1><button type="button">Origin</button>';
  document.body.append(page);
  origin = page.querySelector('button') as HTMLButtonElement;
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  page.remove();
});

const renderGuard = () => renderHook(() => useLeaveGuardState());
const isSentinelEntry = () =>
  (window.history.state as { leaveGuardSentinel?: boolean } | null)?.leaveGuardSentinel === true;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** The browser has left the sentinel entry: its state is the page's own again, then `popstate`. */
function browserBack() {
  act(() => {
    window.history.replaceState({}, '');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
}

function armed() {
  const view = renderGuard();
  const onDiscard = vi.fn();
  act(() => view.result.current.guard.arm(onDiscard));
  return { ...view, onDiscard };
}

describe('request (AC-1)', () => {
  it('runs the action at once when the guard is not armed', () => {
    const { result } = renderGuard();
    const action = vi.fn();

    act(() => result.current.guard.request(action));

    expect(action).toHaveBeenCalledTimes(1);
    expect(result.current.dialog.open).toBe(false);
  });

  it('holds the action and opens the dialog when armed', () => {
    const { result } = armed();
    const action = vi.fn();

    act(() => result.current.guard.request(action));

    expect(action).not.toHaveBeenCalled();
    expect(result.current.dialog.open).toBe(true);
    expect(result.current.guard.isArmed()).toBe(true);
  });
});

describe('Stay (AC-2)', () => {
  it('closes the dialog, drops the action and touches no history', () => {
    const { result } = armed();
    const action = vi.fn();
    act(() => result.current.guard.request(action));
    back.mockClear();
    push.mockClear();

    act(() => result.current.dialog.onStay());

    expect(result.current.dialog.open).toBe(false);
    expect(action).not.toHaveBeenCalled();
    expect(back).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
    expect(result.current.guard.isArmed()).toBe(true);
  });

  it('returns focus to the control that started the exit (AC-2)', () => {
    const { result } = armed();
    origin.focus();
    act(() => result.current.guard.request(vi.fn()));
    act(() => result.current.dialog.onStay());
    origin.blur();
    const event = new Event('focus', { cancelable: true });

    act(() => result.current.dialog.onCloseAutoFocus(event));

    expect(event.defaultPrevented).toBe(true);
    expect(origin).toHaveFocus();
  });

  it('returns focus to the page title when that control is gone (AC-2)', () => {
    const { result } = armed();
    origin.focus();
    act(() => result.current.guard.request(vi.fn()));
    act(() => result.current.dialog.onStay());
    origin.remove();

    act(() => result.current.dialog.onCloseAutoFocus(new Event('focus', { cancelable: true })));

    expect(page.querySelector('h1')).toHaveFocus();
  });
});

describe('Discard (AC-2)', () => {
  it('runs onDiscard, leaves the sentinel, waits for popstate and a macrotask, then runs the action (D1)', async () => {
    const events: string[] = [];
    let inPopstate = false;
    window.addEventListener('popstate', () => events.push('popstate'));
    back.mockImplementation(() => {
      events.push('back');
      setTimeout(() => {
        window.history.replaceState({}, '');
        inPopstate = true;
        window.dispatchEvent(new PopStateEvent('popstate'));
        inPopstate = false;
      }, 0);
    });
    const { result } = renderGuard();
    act(() => result.current.guard.arm(() => events.push('onDiscard')));
    act(() =>
      result.current.guard.request(() => events.push(inPopstate ? 'in-popstate' : 'action')),
    );

    await act(async () => result.current.dialog.onDiscard());

    await waitFor(() => expect(events).toContain('action'));
    expect(events).toEqual(['onDiscard', 'back', 'popstate', 'action']);
    expect(result.current.dialog.open).toBe(false);
    expect(result.current.guard.isArmed()).toBe(false);
  });

  it('keeps focus where it is: onCloseAutoFocus only prevents the default', async () => {
    const { result } = armed();
    origin.focus();
    act(() => result.current.guard.request(vi.fn()));
    act(() => result.current.dialog.onDiscard());
    origin.blur();
    const event = new Event('focus', { cancelable: true });

    act(() => result.current.dialog.onCloseAutoFocus(event));

    expect(event.defaultPrevented).toBe(true);
    expect(origin).not.toHaveFocus();
    await act(async () => wait(0));
  });
});

describe('arm and disarm (AC-1, AC-5)', () => {
  it('pushes one sentinel; arming again on the sentinel pushes none', () => {
    const { result } = armed();

    expect(push).toHaveBeenCalledTimes(1);
    expect(isSentinelEntry()).toBe(true);

    act(() => result.current.guard.arm(vi.fn()));

    expect(push).toHaveBeenCalledTimes(1);
  });

  it('prevents beforeunload while armed and not after disarm (AC-4)', () => {
    const { result } = armed();
    const unload = () => {
      const event = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(unload()).toBe(true);

    act(() => result.current.guard.disarm());

    expect(unload()).toBe(false);
  });

  it('disarms synchronously and idempotently without touching the history', () => {
    const { result } = armed();
    back.mockClear();
    push.mockClear();

    act(() => {
      result.current.guard.disarm();
      result.current.guard.disarm();
    });

    expect(result.current.guard.isArmed()).toBe(false);
    expect(back).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
    browserBack();
    expect(result.current.dialog.open).toBe(false);
  });
});

describe('leave (AC-5, AC-6, AC-7)', () => {
  it('resolves at once and moves no history when the page is not on the sentinel', async () => {
    const { result } = armed();
    act(() => {
      window.history.replaceState({}, '');
    });
    back.mockClear();

    await act(() => result.current.guard.leave());

    expect(back).not.toHaveBeenCalled();
    expect(result.current.guard.isArmed()).toBe(false);
  });

  it('disarms, goes back once from the sentinel and resolves after popstate', async () => {
    const { result } = armed();
    let isDone = false;

    const leaving = result.current.guard.leave();
    void leaving.then(() => (isDone = true));

    expect(result.current.guard.isArmed()).toBe(false);
    expect(back).toHaveBeenCalledTimes(1);
    await act(async () => wait(20));
    expect(isDone).toBe(false);
    browserBack();
    await act(() => leaving);
    expect(isDone).toBe(true);
  });

  it('resolves after 500 ms when popstate never comes (D1)', async () => {
    vi.useFakeTimers();
    const { result } = armed();
    let isDone = false;

    void result.current.guard.leave().then(() => (isDone = true));
    await vi.advanceTimersByTimeAsync(499);
    expect(isDone).toBe(false);
    await vi.advanceTimersByTimeAsync(1);

    expect(isDone).toBe(true);
  });

  it('arms again after a pending leave when no disarm came in between (D2)', async () => {
    const { result } = armed();
    const leaving = result.current.guard.leave();
    push.mockClear();

    act(() => result.current.guard.arm(vi.fn()));
    browserBack();
    await act(() => leaving);

    await waitFor(() => expect(result.current.guard.isArmed()).toBe(true));
    expect(push).toHaveBeenCalledTimes(1);
    expect(isSentinelEntry()).toBe(true);
  });

  it('does not arm after a pending leave when a disarm came in between (D2)', async () => {
    const { result } = armed();
    const leaving = result.current.guard.leave();
    push.mockClear();

    act(() => result.current.guard.arm(vi.fn()));
    act(() => result.current.guard.disarm());
    browserBack();
    await act(() => leaving);
    await act(async () => wait(20));

    expect(result.current.guard.isArmed()).toBe(false);
    expect(push).not.toHaveBeenCalled();
  });
});

describe('browser Back while armed (AC-1, AC-2)', () => {
  it('opens the dialog and keeps the page', () => {
    const { result } = armed();

    browserBack();

    expect(result.current.dialog.open).toBe(true);
    expect(window.location.pathname).toBe('/en/projects/create');
  });

  it('Stay pushes the sentinel again and returns focus to the page title', () => {
    const { result } = armed();
    browserBack();
    push.mockClear();

    act(() => result.current.dialog.onStay());

    expect(result.current.dialog.open).toBe(false);
    expect(push).toHaveBeenCalledTimes(1);
    expect(isSentinelEntry()).toBe(true);
    act(() => result.current.dialog.onCloseAutoFocus(new Event('focus', { cancelable: true })));
    expect(page.querySelector('h1')).toHaveFocus();
  });

  it('Discard runs onDiscard, then only the held history.back()', async () => {
    const { result, onDiscard } = armed();
    browserBack();
    back.mockClear();

    await act(async () => result.current.dialog.onDiscard());

    await waitFor(() => expect(back).toHaveBeenCalledTimes(1));
    expect(onDiscard).toHaveBeenCalledTimes(1);
    expect(result.current.guard.isArmed()).toBe(false);
  });
});

describe('an application exit with a request held (AC-4, D-02-25)', () => {
  it.each([
    [
      'disarm()',
      (guard: ReturnType<typeof renderGuard>['result']['current']['guard']) => guard.disarm(),
    ],
    [
      'leave()',
      (guard: ReturnType<typeof renderGuard>['result']['current']['guard']) => void guard.leave(),
    ],
  ])('%s closes the dialog and Discard can no longer run the held exit', (_name, exit) => {
    const { result } = armed();
    const action = vi.fn();
    act(() => result.current.guard.request(action));
    expect(result.current.dialog.open).toBe(true);
    back.mockClear();

    act(() => exit(result.current.guard));

    expect(result.current.dialog.open).toBe(false);
    act(() => result.current.dialog.onDiscard());
    expect(action).not.toHaveBeenCalled();
    expect(back.mock.calls.length).toBeLessThanOrEqual(1); // the exit's own pop only
  });

  it('does not pull focus back to the old origin or the title after that close', () => {
    const { result } = armed();
    origin.focus();
    act(() => result.current.guard.request(vi.fn()));
    act(() => result.current.guard.disarm());
    origin.blur();
    const event = new Event('focus', { cancelable: true });

    act(() => result.current.dialog.onCloseAutoFocus(event));

    expect(event.defaultPrevented).toBe(true);
    expect(origin).not.toHaveFocus();
    expect(page.querySelector('h1')).not.toHaveFocus();
  });
});

describe('leave races (AC-4, F6)', () => {
  it('a second leave() while one is pending calls history.back() once and both resolve', async () => {
    const { result } = armed();
    back.mockClear();
    let done = 0;

    const first = result.current.guard.leave().then(() => done++);
    const second = result.current.guard.leave().then(() => done++);

    expect(back).toHaveBeenCalledTimes(1);
    browserBack();
    await act(() => Promise.all([first, second]));
    expect(done).toBe(2);
  });

  it('leave() during the pending leave() of Discard: the held exit never runs', async () => {
    const { result } = armed();
    const action = vi.fn();
    act(() => result.current.guard.request(action));
    back.mockClear();

    act(() => result.current.dialog.onDiscard());
    const other = result.current.guard.leave();
    expect(back).toHaveBeenCalledTimes(1);
    browserBack();
    await act(() => other);
    await act(async () => wait(20));

    expect(action).not.toHaveBeenCalled();
    expect(back).toHaveBeenCalledTimes(1);
  });
});

describe('dropSentinel (AC-5, D-02-25)', () => {
  const unloadPrevented = () => {
    const event = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  };

  it('takes the sentinel down once but stays armed: beforeunload prevented, popstate asks nothing, request still holds', async () => {
    const { result } = armed();
    back.mockClear();

    const dropping = result.current.guard.dropSentinel();

    expect(back).toHaveBeenCalledTimes(1);
    expect(result.current.guard.isArmed()).toBe(true);
    browserBack();
    await act(() => dropping);
    expect(unloadPrevented()).toBe(true);
    browserBack();
    expect(result.current.dialog.open).toBe(false);
    act(() => result.current.guard.request(vi.fn()));
    expect(result.current.dialog.open).toBe(true);
  });

  it('closes an open dialog, drops its exit and restores focus as Stay does', async () => {
    const { result } = armed();
    const action = vi.fn();
    origin.focus();
    act(() => result.current.guard.request(action));

    const dropping = result.current.guard.dropSentinel();
    browserBack();
    await act(() => dropping);

    expect(result.current.dialog.open).toBe(false);
    act(() => result.current.dialog.onDiscard());
    expect(action).not.toHaveBeenCalled();
    origin.blur();
    act(() => result.current.dialog.onCloseAutoFocus(new Event('focus', { cancelable: true })));
    expect(origin).toHaveFocus();
  });

  it('makes no history call when the page is not on the sentinel', async () => {
    const { result } = armed();
    act(() => {
      window.history.replaceState({}, '');
    });
    back.mockClear();

    await act(() => result.current.guard.dropSentinel());

    expect(back).not.toHaveBeenCalled();
    expect(result.current.guard.isArmed()).toBe(true);
  });

  it('arm() afterwards pushes the sentinel once and listens for Back again', async () => {
    const { result } = armed();
    const dropping = result.current.guard.dropSentinel();
    browserBack();
    await act(() => dropping);
    push.mockClear();

    act(() => result.current.guard.arm(vi.fn()));

    expect(push).toHaveBeenCalledTimes(1);
    expect(isSentinelEntry()).toBe(true);
    browserBack();
    expect(result.current.dialog.open).toBe(true);
  });

  it('arm() while the pop is pending waits for it, then pushes once', async () => {
    const { result } = armed();
    const dropping = result.current.guard.dropSentinel();
    push.mockClear();

    act(() => result.current.guard.arm(vi.fn()));
    expect(push).not.toHaveBeenCalled();
    browserBack();
    await act(() => dropping);

    await waitFor(() => expect(push).toHaveBeenCalledTimes(1));
  });

  it('a leave() while the pop is pending shares it: one history.back()', async () => {
    const { result } = armed();
    back.mockClear();

    const dropping = result.current.guard.dropSentinel();
    const leaving = result.current.guard.leave();

    expect(back).toHaveBeenCalledTimes(1);
    browserBack();
    await act(() => Promise.all([dropping, leaving]));
  });
});

describe('scope of the question (US-04-04-web AC-6)', () => {
  it('carries the dialog scope of the armed guard in the dialog props of a held request (AC-6)', () => {
    const { result } = renderGuard();
    act(() => result.current.guard.arm(vi.fn(), 'dialog'));

    act(() => result.current.guard.request(vi.fn()));

    expect(result.current.dialog.open).toBe(true);
    expect(result.current.dialog.scope).toBe('dialog');
  });

  it('asks with the dialog scope on Back while a dialog is armed (AC-6)', () => {
    const { result } = renderGuard();
    act(() => result.current.guard.arm(vi.fn(), 'dialog'));

    browserBack();

    expect(result.current.dialog.open).toBe(true);
    expect(result.current.dialog.scope).toBe('dialog');
  });
});

/** A page re-read replaces the current entry with Next's own state and no marker. */
const stripMarker = () => window.history.replaceState({ __NA: true }, '');

describe('page re-read hold (US-05-15-web AC-2)', () => {
  const isHeld = () => getRereadSnapshot().isHeld;

  it('holds from arm to disarm (AC-2)', () => {
    const { result } = armed();
    expect(isHeld()).toBe(true);

    act(() => result.current.guard.disarm());

    expect(isHeld()).toBe(false);
  });

  it('does not hold before it is armed (AC-2)', () => {
    renderGuard();

    expect(isHeld()).toBe(false);
  });

  it('keeps holding while leave() still steps back in history, then releases (AC-2)', async () => {
    const { result } = armed();
    let leaving!: Promise<void>;

    act(() => {
      leaving = result.current.guard.leave();
    });

    expect(isHeld()).toBe(true);
    browserBack();
    await act(async () => {
      await leaving;
    });
    expect(isHeld()).toBe(false);
  });

  it('does not leak when arm and disarm are repeated (AC-2)', () => {
    const { result } = armed();
    act(() => result.current.guard.arm(vi.fn()));
    act(() => result.current.guard.arm(vi.fn()));
    expect(isHeld()).toBe(true);

    act(() => result.current.guard.disarm());
    act(() => result.current.guard.disarm());

    expect(isHeld()).toBe(false);
  });

  it('releases on unmount while armed (AC-2)', () => {
    const { unmount } = armed();
    expect(isHeld()).toBe(true);

    unmount();

    expect(isHeld()).toBe(false);
  });
});

describe('remarkSentinel (US-05-03-web AC-5, owner 2)', () => {
  it('marks a sentinel the page re-read stripped, keeping the keys, with no push or back', () => {
    const { result } = armed();
    stripMarker();
    expect(isSentinelEntry()).toBe(false);
    push.mockClear();
    back.mockClear();

    act(() => result.current.guard.remarkSentinel());

    expect(isSentinelEntry()).toBe(true);
    expect(window.history.state).toMatchObject({ __NA: true });
    expect(push).not.toHaveBeenCalled();
    expect(back).not.toHaveBeenCalled();
  });

  it('does nothing after a Back popped the sentinel', () => {
    const { result } = armed();
    browserBack();
    push.mockClear();

    act(() => result.current.guard.remarkSentinel());

    expect(isSentinelEntry()).toBe(false);
    expect(push).not.toHaveBeenCalled();
    expect(back).not.toHaveBeenCalled();
  });

  it('marks the sentinel pushed again by Stay after a Back', () => {
    const { result } = armed();
    browserBack();
    act(() => result.current.dialog.onStay());
    stripMarker();

    act(() => result.current.guard.remarkSentinel());

    expect(isSentinelEntry()).toBe(true);
  });

  it('does nothing when the guard is not armed', () => {
    const { result } = renderGuard();
    stripMarker();

    act(() => result.current.guard.remarkSentinel());

    expect(isSentinelEntry()).toBe(false);
    expect(push).not.toHaveBeenCalled();
  });

  it('does nothing after disarm', () => {
    const { result } = armed();
    act(() => result.current.guard.disarm());
    stripMarker();

    act(() => result.current.guard.remarkSentinel());

    expect(isSentinelEntry()).toBe(false);
  });

  it('does not write when the entry is already marked', () => {
    const { result } = armed();
    const replace = vi.spyOn(window.history, 'replaceState');

    act(() => result.current.guard.remarkSentinel());

    expect(replace).not.toHaveBeenCalled();
    expect(isSentinelEntry()).toBe(true);
  });

  it('never pushes a sentinel the guard did not push', () => {
    const { result } = armed();
    act(() => result.current.guard.leave());
    window.history.replaceState({}, '');
    push.mockClear();

    act(() => result.current.guard.remarkSentinel());

    expect(isSentinelEntry()).toBe(false);
    expect(push).not.toHaveBeenCalled();
  });
});
