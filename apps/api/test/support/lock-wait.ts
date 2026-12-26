import { waitsForLock } from './goal-status-race.js';

/** Settled state of a promise, and its value or reason. */
export function track(promise: Promise<unknown>) {
  const state = { settled: false, outcome: Promise.resolve<unknown>(null) };
  state.outcome = promise.then(
    (value) => ((state.settled = true), value),
    (reason: unknown) => ((state.settled = true), reason),
  );
  return state;
}

/** Fails unless the rival is still running and a session waits for a lock. */
export async function expectWaiting(rival: { settled: boolean }) {
  const waiting = await waitsForLock(0, () => rival.settled);
  expect(rival.settled, 'the rival must not end first').toBe(false);
  expect(waiting, 'the rival must wait for a lock').toBe(true);
}
