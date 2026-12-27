import { isSigningOut, savesEnded, setSigningOut, trackSave } from './running-saves';

/** Whether the wait has ended, asked after the pending microtasks ran. */
function wait() {
  const state = { isOver: false };
  void savesEnded().then(() => (state.isOver = true));
  return state;
}
const run = (milliseconds = 0) => vi.advanceTimersByTimeAsync(milliseconds);
const save = () => {
  const running = Promise.withResolvers<void>();
  trackSave(running.promise);
  return running;
};

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('running saves (AC-4, AC-6)', () => {
  it('waits for nothing when no save runs (AC-6)', async () => {
    const waiting = wait();
    await run();

    expect(waiting.isOver).toBe(true);
  });

  it.each(['resolve', 'reject'] as const)('waits until a save ends by %s (AC-6)', async (end) => {
    const running = save();
    const waiting = wait();
    await run(100);
    expect(waiting.isOver).toBe(false);

    running[end]();
    await run();

    expect(waiting.isOver).toBe(true);
  });

  it('waits for a save added during the wait too (AC-4)', async () => {
    const first = save();
    const waiting = wait();
    const second = save();
    first.resolve();
    await run();
    expect(waiting.isOver).toBe(false);

    second.resolve();
    await run();

    expect(waiting.isOver).toBe(true);
  });

  it('ends at 5 s when a save never does (AC-4, AC-6)', async () => {
    const running = save();
    const waiting = wait();
    await run(4999);
    expect(waiting.isOver).toBe(false);

    await run(1);

    expect(waiting.isOver).toBe(true);
    running.resolve();
    await run();
  });

  it('ends at once on pagehide (AC-6)', async () => {
    const running = save();
    const waiting = wait();
    await run();

    window.dispatchEvent(new Event('pagehide'));
    await run();

    expect(waiting.isOver).toBe(true);
    running.resolve();
    await run();
  });

  it('keeps "signing out" until it is cleared (AC-6)', () => {
    expect(isSigningOut()).toBe(false);
    setSigningOut(true);
    expect(isSigningOut()).toBe(true);
    setSigningOut(false);
    expect(isSigningOut()).toBe(false);
  });
});
