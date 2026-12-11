import { formatDuration } from './format-duration';
import { formatInteger } from './format-number';

describe('formatDuration', () => {
  it.each([
    [150, '2 h 30 min', '2 год 30 хв'],
    [45, '45 min', '45 хв'],
    [180, '3 h', '3 год'],
    [0, '0 min', '0 хв'],
    [60, '1 h', '1 год'],
    [61, '1 h 1 min', '1 год 1 хв'],
  ])('formats %i minutes as "%s" in en and "%s" in uk (AC-1, ADR-020)', (minutes, en, uk) => {
    expect(formatDuration('en', minutes)).toBe(en);
    expect(formatDuration('uk', minutes)).toBe(uk);
  });

  it('groups the hours with the locale separator, never a typed space (AC-1, ADR-020)', () => {
    expect(formatDuration('en', 60030)).toBe('1,000 h 30 min');
    expect(formatDuration('uk', 60030)).toBe(`${formatInteger('uk', 1000)} год 30 хв`);
  });

  it.each([-1, 1.5, Number.NaN])('rejects %s minutes with a RangeError (AC-1)', (minutes) => {
    expect(() => formatDuration('en', minutes)).toThrow(RangeError);
  });
});
