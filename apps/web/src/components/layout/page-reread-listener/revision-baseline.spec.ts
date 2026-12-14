import { nextBaseline, type RevisionAnswerEvent, type RevisionState } from './revision-baseline';

const none: RevisionState = { baseline: null, generation: 3 };
const at = (baseline: string): RevisionState => ({ baseline, generation: 3 });
const answer = (revision: string | null, rest: Partial<RevisionAnswerEvent> = {}) =>
  ({
    type: 'answer',
    revision,
    generation: 3,
    canCompare: true,
    isIdle: true,
    ...rest,
  }) satisfies RevisionAnswerEvent;

describe('nextBaseline (AC-1 to AC-4, AC-7)', () => {
  it('resets the baseline and adds one to the generation (AC-2, AC-3)', () => {
    expect(nextBaseline(at('7'), { type: 'reset' })).toEqual({
      state: { baseline: null, generation: 4 },
      outcome: 'ignored',
    });
  });

  it('adopts the first answer when there is no baseline (AC-2)', () => {
    expect(nextBaseline(none, answer('5'))).toEqual({
      state: { baseline: '5', generation: 3 },
      outcome: 'adopted',
    });
  });

  it('reports an answer equal to the baseline as same, changing nothing (AC-1)', () => {
    expect(nextBaseline(at('5'), answer('5'))).toEqual({ state: at('5'), outcome: 'same' });
  });

  it('reports a different answer while idle as changed and takes it as the baseline (AC-1)', () => {
    expect(nextBaseline(at('5'), answer('6'))).toEqual({ state: at('6'), outcome: 'changed' });
  });

  it('ignores a different answer while a re-read is due or running, keeping the baseline (AC-4)', () => {
    expect(nextBaseline(at('5'), answer('6', { isIdle: false }))).toEqual({
      state: at('5'),
      outcome: 'ignored',
    });
  });

  it('ignores an answer of an older generation, even a different one (AC-3)', () => {
    expect(nextBaseline(at('5'), answer('6', { generation: 2 }))).toEqual({
      state: at('5'),
      outcome: 'ignored',
    });
    expect(nextBaseline(none, answer('6', { generation: 2 }))).toEqual({
      state: none,
      outcome: 'ignored',
    });
  });

  it('ignores an answer that cannot be compared, a mutation being pending (AC-3)', () => {
    expect(nextBaseline(at('5'), answer('6', { canCompare: false }))).toEqual({
      state: at('5'),
      outcome: 'ignored',
    });
    expect(nextBaseline(none, answer('6', { canCompare: false }))).toEqual({
      state: none,
      outcome: 'ignored',
    });
  });

  it('ignores a failed poll, keeping the baseline or its absence (AC-7)', () => {
    expect(nextBaseline(at('5'), answer(null))).toEqual({ state: at('5'), outcome: 'ignored' });
    expect(nextBaseline(none, answer(null))).toEqual({ state: none, outcome: 'ignored' });
  });

  it('compares the values as strings, never as numbers (AC-1)', () => {
    expect(nextBaseline(at('9'), answer('10')).outcome).toBe('changed');
    expect(nextBaseline(at('10'), answer('9')).outcome).toBe('changed');
    expect(nextBaseline(at('007'), answer('7')).outcome).toBe('changed');
  });
});
