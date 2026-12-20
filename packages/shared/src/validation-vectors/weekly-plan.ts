// BR-019, WF-AC-04, WF-AC-06, WF-AC-07, epic §4.1, D-06-10: a weekly plan has 1 to 100 distinct
// Goals, each with a whole Planned Attention of 1 to 100, and the allocations total at most 100.
// `goals` holds placeholder keys (a test maps each key to one UUID); `total` holds the allocations
// in order. Only values are in the sets: a JSON string, `null`, an absent value, a non-UUID, the
// letter case of an ID and `version` are transport cases tested beside the DTO. Mirrored by
// class-validator (api) and Zod (web) (ADR-004).
import type { NumberVectorSet } from './contribution.js';

export interface ListVector<T> {
  value: T[];
  note: string;
}

export interface ListVectorSet<T> {
  accept: ListVector<T>[];
  reject: ListVector<T>[];
}

const plannedAttention: NumberVectorSet = {
  accept: [
    { value: 1, note: 'lower bound, one percent' },
    { value: 2, note: 'one over the lower bound' },
    { value: 50, note: 'half' },
    { value: 99, note: 'one under the upper bound' },
    { value: 100, note: 'upper bound, the whole attention' },
  ],
  reject: [
    { value: 0, note: 'zero is below the lower bound' },
    { value: -1, note: 'negative' },
    { value: 101, note: 'one over the upper bound' },
    { value: 0.5, note: 'a fraction near the lower bound' },
    { value: 99.5, note: 'a fraction near the upper bound' },
  ],
};

const keys = (count: number) => Array.from({ length: count }, (_, i) => `g${i + 1}`);

const goals: ListVectorSet<string> = {
  accept: [
    { value: ['a'], note: 'one Goal, the lower bound' },
    { value: ['a', 'b'], note: 'two distinct Goals' },
    { value: keys(6), note: 'six Goals, one over the former limit of five' },
    { value: keys(100), note: 'one hundred Goals, the upper bound' },
  ],
  reject: [
    { value: [], note: 'no Goal' },
    { value: ['a', 'a'], note: 'the same Goal twice in a row' },
    { value: ['a', 'b', 'a'], note: 'the same Goal twice, apart' },
    { value: keys(101), note: 'one hundred and one Goals, one over' },
  ],
};

const total: ListVectorSet<number> = {
  accept: [
    { value: [100], note: 'one Goal with all of it' },
    { value: [1], note: 'the least, Needs Review' },
    { value: [40, 30, 20], note: 'the BR-019 example, 90 in total' },
    { value: [20, 20, 20, 20, 20], note: 'five Goals, exactly 100' },
    { value: [99, 1], note: 'two Goals, exactly 100' },
  ],
  reject: [
    { value: [60, 41], note: 'one over 100' },
    { value: [100, 1], note: 'the whole and one more' },
    { value: [34, 33, 34], note: 'three Goals, 101' },
    { value: [50, 50, 1], note: 'exactly 100 and one more' },
  ],
};

export const weeklyPlanVectors = { plannedAttention, goals, total };
