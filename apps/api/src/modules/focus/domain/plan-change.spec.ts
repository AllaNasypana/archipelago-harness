import { planChangeOf, positionsAfter } from './plan-change.js';

const goal = (goalId: string, plannedAttention: number) => ({
  goalId,
  plannedAttention,
});
const CURRENT = [goal('a', 40), goal('b', 30), goal('c', 20)];

describe('planChangeOf (US-06-07-api AC-1, AC-2, AC-3, BR-020 D41)', () => {
  it.each([
    ['a Goal added', [...CURRENT, goal('d', 5)]],
    ['a Goal dropped', [goal('a', 40), goal('b', 30)]],
    ['a Goal replaced', [goal('a', 40), goal('b', 30), goal('d', 20)]],
    [
      'one Planned Attention changed',
      [goal('a', 41), goal('b', 30), goal('c', 20)],
    ],
    [
      'a Goal replaced by one of the same allocation',
      [goal('a', 40), goal('b', 30), goal('x', 20)],
    ],
  ])('is substantive for %s (AC-1)', (_name, requested) => {
    expect(planChangeOf(CURRENT, requested)).toBe('substantive');
  });

  it.each([
    ['a swap of two Goals', [goal('b', 30), goal('a', 40), goal('c', 20)]],
    ['a rotation', [goal('c', 20), goal('a', 40), goal('b', 30)]],
    ['a reversal', [goal('c', 20), goal('b', 30), goal('a', 40)]],
  ])(
    'is order_only for %s with the same Goals and allocations (AC-2)',
    (_name, requested) => {
      expect(planChangeOf(CURRENT, requested)).toBe('order_only');
    },
  );

  it('is unchanged for the same Goals, allocations and order (AC-3)', () => {
    expect(
      planChangeOf(CURRENT, [goal('a', 40), goal('b', 30), goal('c', 20)]),
    ).toBe('unchanged');
  });

  it('is unchanged for one Goal alone, equal (AC-3)', () => {
    expect(planChangeOf([goal('a', 1)], [goal('a', 1)])).toBe('unchanged');
  });

  it('is substantive when a reorder comes with a changed allocation (AC-1, AC-2)', () => {
    expect(
      planChangeOf(CURRENT, [goal('c', 20), goal('a', 45), goal('b', 30)]),
    ).toBe('substantive');
  });

  it('is substantive when a reorder comes with a changed Goal set (AC-1, AC-2)', () => {
    expect(
      planChangeOf(CURRENT, [goal('d', 20), goal('a', 40), goal('b', 30)]),
    ).toBe('substantive');
  });

  it('compares allocations per Goal, not per position (AC-2)', () => {
    expect(
      planChangeOf(
        [goal('a', 40), goal('b', 30)],
        [goal('b', 40), goal('a', 30)],
      ),
    ).toBe('substantive');
  });

  it('does not change its inputs', () => {
    const requested = [goal('b', 30), goal('a', 40), goal('c', 20)];

    planChangeOf(CURRENT, requested);

    expect(CURRENT.map((g) => g.goalId)).toEqual(['a', 'b', 'c']);
    expect(requested.map((g) => g.goalId)).toEqual(['b', 'a', 'c']);
  });
});

describe('positionsAfter (US-06-07-api AC-1, AC-2, C3)', () => {
  it('puts the requested Goals first in request order, then the others in their old order', () => {
    expect(positionsAfter(['a', 'b', 'c'], ['c', 'a'])).toEqual([
      'c',
      'a',
      'b',
    ]);
  });

  it('keeps a Goal dropped by an earlier version after the requested ones, in its old place', () => {
    expect(positionsAfter(['a', 'b', 'c', 'd'], ['d', 'b'])).toEqual([
      'd',
      'b',
      'a',
      'c',
    ]);
  });

  it('answers the request order when it covers every Goal (a reorder)', () => {
    expect(positionsAfter(['a', 'b', 'c'], ['b', 'c', 'a'])).toEqual([
      'b',
      'c',
      'a',
    ]);
  });

  it('gives a Goal new to the plan its request position and leaves the old ones after it', () => {
    expect(positionsAfter(['a', 'b'], ['n', 'b', 'a'])).toEqual([
      'n',
      'b',
      'a',
    ]);
    expect(positionsAfter(['a', 'b'], ['n'])).toEqual(['n', 'a', 'b']);
  });

  it('answers the same order for the same request (nothing to move)', () => {
    expect(positionsAfter(['a', 'b', 'c'], ['a', 'b', 'c'])).toEqual([
      'a',
      'b',
      'c',
    ]);
  });
});
