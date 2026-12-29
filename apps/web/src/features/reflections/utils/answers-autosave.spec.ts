import { answers, type Answers } from '@/test/answers-bff';
import type { SaveAnswersOutcome } from '../types';
import { createAnswersAutosave } from './answers-autosave';

const running = new Set<(outcome: SaveAnswersOutcome) => void>();
const settle = () => vi.advanceTimersByTimeAsync(0);
const saved = (version: number): SaveAnswersOutcome => ({ kind: 'saved', version });
const FAILED: SaveAnswersOutcome = { kind: 'failed' };
const stale = (current: Answers | null): SaveAnswersOutcome => ({ kind: 'stale', current });

/** A store that has read the answers of version 3, with a sender the test answers. */
function start() {
  const pending: ((outcome: SaveAnswersOutcome) => void)[] = [];
  const send = vi.fn<(body: Answers) => Promise<SaveAnswersOutcome>>(() => {
    const save = Promise.withResolvers<SaveAnswersOutcome>();
    pending.push(save.resolve);
    running.add(save.resolve);
    return save.promise;
  });
  const onLocked = vi.fn();
  const store = createAnswersAutosave({ send, onLocked });
  store.receive(answers('', 3));
  return {
    store,
    onLocked,
    sent: () => send.mock.calls.map(([body]) => body),
    type: async (text: string) => {
      store.change('wentWell', text);
      await settle();
    },
    flush: async () => {
      store.flush();
      await settle();
    },
    end: async (outcome: SaveAnswersOutcome) => {
      pending.shift()!(outcome);
      await settle();
    },
    status: () => store.getSnapshot().status,
    text: () => store.getSnapshot().answers?.wentWell,
  };
}

/** Types, sends and answers with `outcome`. */
async function savedOnce(outcome: SaveAnswersOutcome, text = 'A') {
  const all = start();
  await all.type(text);
  await all.flush();
  await all.end(outcome);
  return all;
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(async () => {
  for (const end of running) end(FAILED);
  running.clear();
  await vi.advanceTimersByTimeAsync(10_000);
  vi.useRealTimers();
});

describe('save states: events (AC-2, AC-3)', () => {
  it('starts untouched with the read answers, and sends nothing on flush (AC-2)', async () => {
    const all = start();
    const snapshot = all.store.getSnapshot();
    expect(snapshot).toMatchObject({ status: 'untouched', answers: answers('', 3) });
    expect(all.store.getSnapshot()).toBe(snapshot);

    await all.flush();

    expect(all.sent()).toEqual([]);
  });

  it('waits after a change, tells its subscriber and sends one request on flush (AC-2)', async () => {
    const all = start();
    const listener = vi.fn();
    all.store.subscribe(listener);

    await all.type('a');
    expect(all.status()).toBe('waiting');
    await all.type('ab');
    expect(all.sent()).toEqual([]);
    await all.flush();

    expect(listener).toHaveBeenCalled();
    expect(all.status()).toBe('saving');
    expect(all.sent()).toEqual([answers('ab', 3)]);
  });

  it('is saved after the answer and sends the new version next (AC-2)', async () => {
    const all = await savedOnce(saved(4));
    expect(all.status()).toBe('saved');
    await all.flush();
    expect(all.sent()).toHaveLength(1);

    await all.type('AB');
    expect(all.status()).toBe('waiting');
    await all.flush();

    expect(all.sent()[1]).toEqual(answers('AB', 4));
  });

  it('keeps text typed during a save for after it (AC-2)', async () => {
    const all = start();
    await all.type('a');
    await all.flush();

    await all.type('ab');
    expect(all.status()).toBe('saving');
    expect(all.sent()).toHaveLength(1);
    await all.end(saved(4));

    expect(all.status()).toBe('waiting');
    expect(all.sent()).toHaveLength(1);
    await all.flush();
    expect(all.sent()[1]).toEqual(answers('ab', 4));
  });

  it.each([
    ['success', saved(4), 4],
    ['a failure', FAILED, 3],
  ] as const)(
    'sends text flushed during a save as soon as it ends with %s (AC-2)',
    async (_name, outcome, version) => {
      const all = start();
      await all.type('a');
      await all.flush();
      await all.type('ab');
      await all.flush();
      expect(all.sent()).toHaveLength(1);

      await all.end(outcome);

      expect(all.sent()[1]).toEqual(answers('ab', version));
      expect(all.status()).toBe('saving');
    },
  );

  it('fails, keeps the text and saves only on Retry, once while busy (AC-3)', async () => {
    const all = await savedOnce(FAILED);
    expect(all.status()).toBe('failed');
    expect(all.text()).toBe('A');
    await all.flush();
    expect(all.sent()).toHaveLength(1);

    all.store.retry();
    all.store.retry();
    await settle();

    expect(all.store.getSnapshot()).toMatchObject({ status: 'saving', isRetrying: true });
    expect(all.sent()).toEqual([answers('A', 3), answers('A', 3)]);
  });

  it('waits again on a change of a failed text (AC-3)', async () => {
    const all = await savedOnce(FAILED);

    await all.type('AB');

    expect(all.status()).toBe('waiting');
    await all.flush();
    expect(all.sent()[1]).toEqual(answers('AB', 3));
  });

  it('waits, not fails, when text waits behind a failed save (AC-3)', async () => {
    const all = start();
    await all.type('a');
    await all.flush();
    await all.type('ab');

    await all.end(FAILED);

    expect(all.status()).toBe('waiting');
    expect(all.sent()).toHaveLength(1);
  });

  it('locks on a finalized week and sends nothing more (AC-7)', async () => {
    const all = start();
    await all.type('a');
    await all.flush();
    await all.type('ab');
    await all.flush();

    await all.end({ kind: 'finalized' });
    await all.flush();
    all.store.retry();
    await settle();

    expect(all.status()).toBe('locked');
    expect(all.text()).toBe('ab');
    expect(all.onLocked).toHaveBeenCalledTimes(1);
    expect(all.sent()).toHaveLength(1);
  });

  it('changes no state when the session has ended (R10)', async () => {
    const all = await savedOnce({ kind: 'session_ended' });

    expect(all.status()).toBe('saving');
    expect(all.sent()).toHaveLength(1);
  });
});

describe('save states: reads (AC-5)', () => {
  it('takes a higher version while untouched or saved (AC-5)', async () => {
    const untouched = start();
    untouched.store.receive(answers('newer', 4));
    expect(untouched.text()).toBe('newer');
    expect(untouched.status()).toBe('untouched');

    const all = await savedOnce(saved(4));
    all.store.receive(answers('newer', 5));

    expect(all.text()).toBe('newer');
    expect(all.status()).toBe('saved');
    await all.type('next');
    await all.flush();
    expect(all.sent()[1]).toEqual(answers('next', 5));
  });

  it.each([2, 3])('takes nothing from a read of version %i (AC-5)', (version) => {
    const all = start();

    all.store.receive(answers('other', version));

    expect(all.text()).toBe('');
  });

  it.each([
    ['waiting', []],
    ['saving', ['flush']],
    ['failed', ['flush', 'fail']],
    ['locked', ['flush', 'finalize']],
  ] as const)('takes nothing from a higher version while %s (AC-5)', async (status, steps) => {
    const all = start();
    await all.type('mine');
    for (const step of steps) {
      if (step === 'flush') await all.flush();
      else await all.end(step === 'fail' ? FAILED : { kind: 'finalized' });
    }

    all.store.receive(answers('theirs', 9));
    await settle();

    expect(all.status()).toBe(status);
    expect(all.text()).toBe('mine');
  });
});

describe('save states: the read after stale_write (AC-3)', () => {
  it('counts the refused save as saved when the read equals it (AC-3)', async () => {
    const all = await savedOnce(stale(answers('A', 8)));

    expect(all.status()).toBe('saved');
    expect(all.sent()).toHaveLength(1);
    await all.type('AB');
    await all.flush();
    expect(all.sent()[1]).toEqual(answers('AB', 8));
  });

  it('saves the text typed meanwhile at once after a match (AC-3, C4)', async () => {
    const all = start();
    await all.type('A');
    await all.flush();
    await all.type('AB');

    await all.end(stale(answers('A', 4)));

    expect(all.sent()[1]).toEqual(answers('AB', 4));
  });

  it('matches an earlier save whose answer was lost (AC-3, C4)', async () => {
    const all = await savedOnce(FAILED);
    await all.type('AB');
    await all.flush();

    await all.end(stale(answers('A', 4)));

    expect(all.sent()[2]).toEqual(answers('AB', 4));
  });

  it('matches no save sent with an older base version (US-08-07-web AC-1)', async () => {
    const all = await savedOnce(saved(4));
    await all.type('B');
    await all.flush();

    await all.end(stale(answers('A', 6)));

    expect(all.status()).toBe('conflict');
    expect(all.sent()).toHaveLength(2);
  });

  it('keeps the base version when the read fails (AC-3, C3)', async () => {
    const all = await savedOnce(stale(null));
    expect(all.status()).toBe('failed');
    expect(all.text()).toBe('A');

    all.store.retry();
    await settle();

    expect(all.sent()[1]).toEqual(answers('A', 3));
  });
});

/** A store whose save of "A" was refused and whose read gave other answers. */
const conflicted = () => savedOnce(stale(answers('theirs', 8)));

describe('save states: the conflict (US-08-07-web AC-1)', () => {
  it('starts on a read of other answers and keeps the text (AC-1)', async () => {
    const all = await conflicted();

    expect(all.status()).toBe('conflict');
    expect(all.text()).toBe('A');
    expect(all.sent()).toHaveLength(1);
  });

  it.each([
    ['waiting', false],
    ['due to follow at once', true],
  ])('keeps text %s and does not send it (AC-1)', async (_name, isFlushed) => {
    const all = start();
    await all.type('a');
    await all.flush();
    await all.type('ab');
    if (isFlushed) await all.flush();

    await all.end(stale(answers('theirs', 8)));
    await vi.advanceTimersByTimeAsync(10_000);

    expect(all.status()).toBe('conflict');
    expect(all.text()).toBe('ab');
    expect(all.sent()).toHaveLength(1);
  });

  it('sends nothing and changes no text on a change, flush, Retry, leave or read (AC-1)', async () => {
    const all = await conflicted();
    expect(all.status()).toBe('conflict');

    await all.type('typed');
    await all.flush();
    all.store.retry();
    all.store.receive(answers('newer', 9));
    all.store.leave();
    await settle();

    expect(all.status()).toBe('conflict');
    expect(all.text()).toBe('A');
    expect(all.sent()).toHaveLength(1);
  });

  it('waits after a failed read and finds the conflict with the next save (AC-1, C1)', async () => {
    const all = start();
    await all.type('a');
    await all.flush();
    await all.type('ab');
    await all.end(stale(null));
    expect(all.status()).toBe('waiting');

    await all.flush();
    expect(all.sent()[1]).toEqual(answers('ab', 3));
    await all.end(stale(answers('theirs', 8)));

    expect(all.status()).toBe('conflict');
  });
});

describe('save states: Load (US-08-07-web AC-2, AC-4)', () => {
  it.each([8, 3, 2])(
    'takes the answers read, of version %i, as the base of the next save (AC-2)',
    async (version) => {
      const all = await conflicted();

      expect(all.store.takeLatest(answers('latest', version))).toBe(true);

      expect(all.status()).toBe('untouched');
      expect(all.text()).toBe('latest');
      await all.type('next');
      await all.flush();
      expect(all.sent()[1]).toEqual(answers('next', version));
    },
  );

  it('matches no save sent before the Load (AC-2)', async () => {
    const all = await conflicted();
    all.store.takeLatest(answers('theirs', 8));
    await all.type('B');
    await all.flush();

    await all.end(stale(answers('A', 9)));

    expect(all.status()).toBe('conflict');
    expect(all.text()).toBe('B');
  });

  it.each([
    ['untouched', []],
    ['waiting', ['type']],
    ['failed', ['type', 'flush', 'fail']],
    ['locked', ['type', 'flush', 'finalize']],
  ] as const)('changes nothing while %s (AC-2)', async (status, steps) => {
    const all = start();
    for (const step of steps) {
      if (step === 'type') await all.type('mine');
      else if (step === 'flush') await all.flush();
      else await all.end(step === 'fail' ? FAILED : { kind: 'finalized' });
    }
    const text = all.text();

    expect(all.store.takeLatest(answers('latest', 9))).toBe(false);

    expect(all.status()).toBe(status);
    expect(all.text()).toBe(text);
  });

  it('accepts a failed read and stays in the conflict (AC-4)', async () => {
    const all = await conflicted();

    expect(all.store.takeLatest(null)).toBe(true);

    expect(all.status()).toBe('conflict');
    expect(all.text()).toBe('A');
  });

  it.each([
    ['answers', answers('latest', 9)],
    ['a failure', null],
  ])('refuses %s after the page was left (AC-4)', async (_name, read) => {
    const all = await conflicted();
    all.store.leave();

    expect(all.store.takeLatest(read)).toBe(false);

    expect(all.text()).toBe('A');
  });
});

describe('save states: the review says finalized (US-08-07-web AC-5)', () => {
  it('locks when the conflict starts after it, without onLocked (AC-5)', async () => {
    const all = start();
    await all.type('A');
    await all.flush();
    all.store.markFinalized();

    await all.end(stale(answers('theirs', 8)));

    expect(all.status()).toBe('locked');
    expect(all.text()).toBe('A');
    expect(all.onLocked).not.toHaveBeenCalled();
    expect(all.sent()).toHaveLength(1);
  });

  it('turns a conflict into the lock, which a later Load cannot change (AC-5)', async () => {
    const all = await conflicted();

    all.store.markFinalized();

    expect(all.status()).toBe('locked');
    expect(all.onLocked).not.toHaveBeenCalled();
    expect(all.store.takeLatest(answers('latest', 9))).toBe(false);
    expect(all.store.takeLatest(null)).toBe(false);
    expect(all.status()).toBe('locked');
    expect(all.text()).toBe('A');
  });

  it('leaves a failed save as it is (AC-5)', async () => {
    const all = await savedOnce(FAILED);

    all.store.markFinalized();

    expect(all.status()).toBe('failed');
  });
});

describe('save states: leaving (AC-6)', () => {
  it('sends waiting text at once (AC-6)', async () => {
    const all = start();
    await all.type('a');

    all.store.leave();
    await settle();

    expect(all.sent()).toEqual([answers('a', 3)]);
  });

  it('sends text typed during a save after it (AC-6)', async () => {
    const all = start();
    await all.type('a');
    await all.flush();
    await all.type('ab');

    all.store.leave();
    await settle();
    expect(all.sent()).toHaveLength(1);
    await all.end(saved(4));

    expect(all.sent()[1]).toEqual(answers('ab', 4));
  });

  it('does not send the text of a failed save (AC-6)', async () => {
    const all = await savedOnce(FAILED);

    all.store.leave();
    await settle();

    expect(all.sent()).toHaveLength(1);
  });

  it('does not call onLocked after leave (AC-7)', async () => {
    const all = start();
    await all.type('a');
    all.store.leave();
    await settle();

    await all.end({ kind: 'finalized' });

    expect(all.sent()).toHaveLength(1);
    expect(all.onLocked).not.toHaveBeenCalled();
  });

  it('works again after enter (AC-6)', async () => {
    const all = start();
    all.store.leave();
    all.store.enter();
    await all.type('a');
    await all.flush();

    await all.end({ kind: 'finalized' });

    expect(all.onLocked).toHaveBeenCalledTimes(1);
  });
});
