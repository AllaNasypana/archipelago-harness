import { dashboardQuerySchema } from './dashboard-query-schema';

const periodOf = (input: object) => dashboardQuerySchema.parse(input).period;

describe('dashboardQuerySchema (AC-7)', () => {
  it('reads a missing period as undefined (AC-7)', () => {
    expect(periodOf({})).toBeUndefined();
  });

  it.each(['current', 'previous'])('keeps the period %s (AC-7)', (period) => {
    expect(periodOf({ period })).toBe(period);
  });

  it.each([
    ['another value', 'next'],
    ['an empty value', ''],
    ['a repeated key', ['current', 'previous']],
    ['the same value twice', ['previous', 'previous']],
    ['another case', 'Previous'],
    ['a padded value', ' current'],
  ])('reads %s as null (AC-7)', (_name, period) => {
    expect(periodOf({ period })).toBeNull();
  });
});
