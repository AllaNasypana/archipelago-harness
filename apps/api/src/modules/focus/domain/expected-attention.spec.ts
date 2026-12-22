import type { Priority } from '../../../common/priority.js';
import { expectedAttentionOf } from './expected-attention.js';

type Pair = { projectPriority: Priority; goalPriority: Priority };
const pair = (projectPriority: Priority, goalPriority: Priority): Pair => ({
  projectPriority,
  goalPriority,
});
const PRIORITIES: Priority[] = ['P1', 'P2', 'P3'];
const KINDS = PRIORITIES.flatMap((project) =>
  PRIORITIES.map((goal) => pair(project, goal)),
);
const WEIGHT = { P1: 3, P2: 2, P3: 1 } as const;
/** BR-023 weights times 10: 40% of the Project's and 60% of the Goal's. */
const weightOf = (item: Pair) =>
  4 * WEIGHT[item.projectPriority] + 6 * WEIGHT[item.goalPriority];
const sum = (values: number[]) => values.reduce((total, v) => total + v, 0);

/** Every list of `size` Goals over the nine kinds. */
function* listsOf(size: number): Generator<Pair[]> {
  const counters = Array.from({ length: size }, () => 0);
  for (;;) {
    yield counters.map((index) => KINDS[index]!);
    let position = size - 1;
    while (position >= 0 && counters[position] === KINDS.length - 1) {
      counters[position] = 0;
      position -= 1;
    }
    if (position < 0) return;
    counters[position]! += 1;
  }
}

describe('expectedAttentionOf (US-06-05-api AC-1, AC-2; BR-023)', () => {
  it('gives 50, 23, 27 for (P1, P1), (P2, P3), (P3, P2): the BR-023 example (AC-1)', () => {
    expect(
      expectedAttentionOf([
        pair('P1', 'P1'),
        pair('P2', 'P3'),
        pair('P3', 'P2'),
      ]),
    ).toEqual([50, 23, 27]);
  });

  it('moves the leftover percent with the order: the reversed example gives 27, 23, 50 (AC-2)', () => {
    expect(
      expectedAttentionOf([
        pair('P3', 'P2'),
        pair('P2', 'P3'),
        pair('P1', 'P1'),
      ]),
    ).toEqual([27, 23, 50]);
  });

  it.each(
    KINDS.map(
      (kind) => [`${kind.projectPriority}/${kind.goalPriority}`, kind] as const,
    ),
  )('gives one Goal %s the whole 100 (AC-2)', (_name, kind) => {
    expect(expectedAttentionOf([kind])).toEqual([100]);
  });

  it('gives three equal Goals 34, 33, 33: a leftover goes to the earlier Goal (AC-2)', () => {
    expect(
      expectedAttentionOf([
        pair('P2', 'P2'),
        pair('P2', 'P2'),
        pair('P2', 'P2'),
      ]),
    ).toEqual([34, 33, 33]);
  });

  it('gives (P1, P1), (P1, P1), (P3, P3) 43, 43, 14: two leftovers go to the two largest remainders (AC-2)', () => {
    expect(
      expectedAttentionOf([
        pair('P1', 'P1'),
        pair('P1', 'P1'),
        pair('P3', 'P3'),
      ]),
    ).toEqual([43, 43, 14]);
  });

  it('gives five equal Goals 20 each (AC-2)', () => {
    expect(
      expectedAttentionOf(Array.from({ length: 5 }, () => pair('P3', 'P1'))),
    ).toEqual([20, 20, 20, 20, 20]);
  });

  it('answers nothing for no Goals', () => {
    expect(expectedAttentionOf([])).toEqual([]);
  });

  it.each([1, 2, 3, 4, 5])(
    'sums to exactly 100, with whole percents of at least 1 and within one of the exact share, for every list of %i Goals (AC-2)',
    (size) => {
      let broken: { goals: Pair[]; result: number[] } | undefined;
      for (const goals of listsOf(size)) {
        const result = expectedAttentionOf(goals);
        const total = sum(goals.map(weightOf));
        // Plain comparisons: an `expect` per Goal does not fit the time limit for 5 Goals.
        const holds =
          result.length === size &&
          sum(result) === 100 &&
          goals.every((goal, index) => {
            const value = result[index]!;
            const exact = (100 * weightOf(goal)) / total;
            return (
              Number.isInteger(value) &&
              value >= 1 &&
              value >= Math.floor(exact) &&
              value <= Math.ceil(exact)
            );
          });
        if (!holds) {
          broken = { goals, result };
          break;
        }
      }

      expect(broken).toBeUndefined();
    },
  );

  it.each([2, 3, 4, 5])(
    'gives equal Goals of %i the same share or one more to the earlier one (AC-2)',
    (size) => {
      for (const goals of listsOf(size)) {
        const result = expectedAttentionOf(goals);
        goals.forEach((goal, index) => {
          goals.forEach((other, later) => {
            if (later <= index || weightOf(other) !== weightOf(goal)) return;
            expect(result[index]! - result[later]!).toBeGreaterThanOrEqual(0);
            expect(result[index]! - result[later]!).toBeLessThanOrEqual(1);
          });
        });
      }
    },
  );
});
