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

  it('matches no save sent with an older base version (AC-3, C3)', async () => {
    const all = await savedOnce(saved(4));
    await all.type('B');
    await all.flush();

    await all.end(stale(answers('A', 6)));

    expect(all.status()).toBe('failed');
    expect(all.sent()).toHaveLength(2);
  });

  it.each([
    ['gives other answers', stale(answers('theirs', 8))],
    ['fails', stale(null)],
  ])('keeps the base version when the read %s (AC-3, C3)', async (_name, outcome) => {
    const all = await savedOnce(outcome);
    expect(all.status()).toBe('failed');
    expect(all.text()).toBe('A');

    all.store.retry();
    await settle();

    expect(all.sent()[1]).toEqual(answers('A', 3));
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
