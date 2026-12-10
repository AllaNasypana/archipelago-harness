import { dateRangeVectors } from '@archipelago/shared/validation-vectors';
import { isDateRangeOrdered } from './is-date-range-ordered';

const toRange = ({ from, to }: { from: string | null; to: string | null }) => ({
  ...(from !== null && { from }),
  ...(to !== null && { to }),
});

describe('isDateRangeOrdered (AC-3, AC-4, ADR-004)', () => {
  it.each(dateRangeVectors.accept.map((v) => [v.note, v.value] as const))(
    'accepts the shared vector: %s',
    (_note, value) => {
      expect(isDateRangeOrdered(toRange(value))).toBe(true);
    },
  );

  it.each(dateRangeVectors.reject.map((v) => [v.note, v.value] as const))(
    'rejects the shared vector: %s',
    (_note, value) => {
      expect(isDateRangeOrdered(toRange(value))).toBe(false);
    },
  );

  it.each([
    ['both absent', {}],
    ['only from', { from: '2026-12-31' }],
    ['only to', { to: '2026-01-01' }],
    ['the same day', { from: '2026-12-10', to: '2026-12-10' }],
  ])('is true for %s', (_name, range) => {
    expect(isDateRangeOrdered(range)).toBe(true);
  });

  it('is false for one day of overlap the wrong way round', () => {
    expect(isDateRangeOrdered({ from: '2026-12-11', to: '2026-12-10' })).toBe(false);
  });
});
