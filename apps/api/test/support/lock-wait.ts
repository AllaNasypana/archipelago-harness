import { vi } from 'vitest';
import { waitsForLock } from './goal-status-race.js';

/**
 * Holds the transaction of the next `method` call open: the real method runs, `written`
 * resolves, and the call returns only after `proceed()`.
 */
export function holdAfter<T extends object>(
  target: T,
  method: keyof T & string,
) {
  let markWritten!: () => void;
  let proceed!: () => void;
  const written = new Promise<void>((resolve) => (markWritten = resolve));
  const released = new Promise<void>((resolve) => (proceed = resolve));
  type Method = (...args: unknown[]) => Promise<unknown>;
  const methods = target as Record<string, Method>;
  const real = methods[method]!.bind(target);
  vi.spyOn(methods, method).mockImplementationOnce(async (...args) => {
    const result = await real(...args);
    markWritten();
    await released;
    return result;
  });
  return { written, proceed: () => proceed() };
}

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
