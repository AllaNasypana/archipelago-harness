import { weeklyFocusQuerySchema } from './weekly-focus-query-schema';

describe('weeklyFocusQuerySchema (US-06-19-web AC-2, AC-6)', () => {
  it.each([
    ['an absent key', {}],
    ['an undefined value', { week: undefined }],
  ])('reads %s as undefined, the only "no week" (AC-1, AC-2)', (_name, query) => {
    expect(weeklyFocusQuerySchema.parse(query).week).toBeUndefined();
  });

  it.each([
    ['a Monday', '2026-11-23'],
    ['a Wednesday', '2026-11-25'],
    ['a shape that is no real day', '2026-13-45'],
    ['the edge Monday', '9999-12-20'],
  ])('keeps %s as it is, the api decides (AC-2)', (_name, week) => {
    expect(weeklyFocusQuerySchema.parse({ week }).week).toBe(week);
  });

  it.each([
    ['text', 'abc'],
    ['the empty string', ''],
    ['a date without zero padding', '2026-1-5'],
    ['a date with a time', '2026-11-23T00:00'],
    ['a date with a trailing newline', '2026-11-23\n'],
    ['a repeated key', ['2026-11-23', '2026-11-30']],
    ['an empty array', []],
  ])('turns %s into null, which is replaced with no api call (AC-2)', (_name, week) => {
    expect(weeklyFocusQuerySchema.parse({ week }).week).toBeNull();
  });

  it.each(['plan', 'comparison', 'history'] as const)('keeps the tab %s (AC-6)', (tab) => {
    expect(weeklyFocusQuerySchema.parse({ tab }).tab).toBe(tab);
  });

  it.each([
    ['an absent tab', {}],
    ['an unknown tab', { tab: 'summary' }],
    ['an uppercase tab', { tab: 'History' }],
    ['the empty tab', { tab: '' }],
    ['a repeated tab', { tab: ['history', 'comparison'] }],
    ['a number', { tab: 5 }],
  ])('selects Plan for %s, with no failure (AC-6)', (_name, query) => {
    expect(weeklyFocusQuerySchema.parse(query).tab).toBe('plan');
  });

  it('keeps a valid tab beside an invalid week, and ignores other keys (AC-2)', () => {
    expect(weeklyFocusQuerySchema.parse({ week: 'abc', tab: 'history', from: 'x' })).toEqual({
      week: null,
      tab: 'history',
    });
  });
});
