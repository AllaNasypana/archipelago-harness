import {
  dropAllMarks,
  dropMark,
  dropPendingMarks,
  getRereadSnapshot,
  getServerRereadSnapshot,
  markPending,
  setRereadHold,
  settleMark,
  subscribeRereadStore,
} from './page-reread-store';

const STATE = { dataUpdatedAt: 10, errorUpdateCount: 0 };
const owners = ['a', 'b'];

afterEach(() => {
  for (const owner of owners) setRereadHold(owner, false);
  dropAllMarks();
});

describe('page re-read store holds (AC-2)', () => {
  it('is not held with no owner (AC-2)', () => {
    expect(getRereadSnapshot().isHeld).toBe(false);
  });

  it('holds while an owner is set, and the same owner set twice is one hold (AC-2)', () => {
    setRereadHold('a', true);
    setRereadHold('a', true);
    expect(getRereadSnapshot().isHeld).toBe(true);

    setRereadHold('a', false);
    expect(getRereadSnapshot().isHeld).toBe(false);
  });

  it('stays held while another owner holds (AC-2)', () => {
    setRereadHold('a', true);
    setRereadHold('b', true);

    setRereadHold('a', false);

    expect(getRereadSnapshot().isHeld).toBe(true);
    setRereadHold('b', false);
    expect(getRereadSnapshot().isHeld).toBe(false);
  });

  it('releasing an owner that never held is a no-op that notifies nobody (AC-2)', () => {
    const onChange = vi.fn();
    const unsubscribe = subscribeRereadStore(onChange);
    const before = getRereadSnapshot();

    setRereadHold('a', false);

    expect(onChange).not.toHaveBeenCalled();
    expect(getRereadSnapshot()).toBe(before);
    unsubscribe();
  });

  it('changes the snapshot identity and notifies only on a change (AC-2)', () => {
    const onChange = vi.fn();
    const unsubscribe = subscribeRereadStore(onChange);
    const first = getRereadSnapshot();
    expect(getRereadSnapshot()).toBe(first);

    setRereadHold('a', true);
    const held = getRereadSnapshot();
    setRereadHold('a', true);

    expect(held).not.toBe(first);
    expect(getRereadSnapshot()).toBe(held);
    expect(onChange).toHaveBeenCalledTimes(1);
    unsubscribe();
    setRereadHold('a', false);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('gives the server one constant snapshot: not held, no mark (AC-2)', () => {
    const server = getServerRereadSnapshot();

    expect(getServerRereadSnapshot()).toBe(server);
    expect(server.isHeld).toBe(false);
    expect(server.marks.size).toBe(0);
  });
});

describe('page re-read store marks (AC-4, AC-5)', () => {
  it('keeps a pending mark with the state it was taken from, and a new one replaces it (AC-4)', () => {
    markPending('k', STATE);
    expect(getRereadSnapshot().marks.get('k')).toEqual({ phase: 'pending', ...STATE });

    markPending('k', { dataUpdatedAt: 20, errorUpdateCount: 1 });

    expect(getRereadSnapshot().marks.get('k')).toEqual({
      phase: 'pending',
      dataUpdatedAt: 20,
      errorUpdateCount: 1,
    });
  });

  it('freezes a mark to the settled state and replaces the map on every change (AC-4)', () => {
    markPending('k', STATE);
    const before = getRereadSnapshot().marks;

    settleMark('k', { dataUpdatedAt: 10, errorUpdateCount: 1 });

    expect(getRereadSnapshot().marks).not.toBe(before);
    expect(before.get('k')?.phase).toBe('pending');
    expect(getRereadSnapshot().marks.get('k')).toEqual({
      phase: 'settled',
      dataUpdatedAt: 10,
      errorUpdateCount: 1,
    });
  });

  it('drops one mark by its key, and every mark (AC-4)', () => {
    markPending('k1', STATE);
    markPending('k2', STATE);

    dropMark('k1');
    expect([...getRereadSnapshot().marks.keys()]).toEqual(['k2']);

    dropAllMarks();
    expect(getRereadSnapshot().marks.size).toBe(0);
  });

  it('drops the pending marks and keeps the settled ones (AC-5)', () => {
    markPending('pending', STATE);
    markPending('settled', STATE);
    settleMark('settled', STATE);

    dropPendingMarks();

    expect([...getRereadSnapshot().marks.keys()]).toEqual(['settled']);
  });

  it('turns a pending mark of kept data back into a settled one instead of dropping it (AC-5)', () => {
    markPending('kept', STATE, true);
    markPending('plain', STATE);

    dropPendingMarks();

    expect([...getRereadSnapshot().marks.keys()]).toEqual(['kept']);
    expect(getRereadSnapshot().marks.get('kept')).toEqual({ phase: 'settled', ...STATE });
  });
});
