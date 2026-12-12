// BR-016, BR-017, PRG-AC-02, PRG-AC-05, D-05-05: a Goal's progress is a whole number of percent,
// 0 to 100 inclusive; fractions and numbers outside the range are rejected. Only numbers are in
// the set: a JSON string, `null` and an absent `progress`, and `null` or an absent `note`, are
// transport cases tested beside the DTO. The Note follows the Contribution Note rules, so it is
// that very set (D-05-05). Mirrored by class-validator (api) and Zod (web) (ADR-004).
import { contributionVectors } from './contribution.js';
import type { NumberVectorSet } from './contribution.js';

const progress: NumberVectorSet = {
  accept: [
    { value: 0, note: 'lower bound, nothing done' },
    { value: 1, note: 'one percent' },
    { value: 50, note: 'half' },
    { value: 99, note: 'one under the upper bound' },
    { value: 100, note: 'upper bound, all done' },
  ],
  reject: [
    { value: -1, note: 'one under the lower bound' },
    { value: 101, note: 'one over the upper bound' },
    { value: 0.5, note: 'a fraction near the lower bound' },
    { value: 99.5, note: 'a fraction near the upper bound' },
  ],
};

export const progressVectors = { progress, note: contributionVectors.note };
