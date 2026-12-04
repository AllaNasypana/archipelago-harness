import { formatInteger, formatPercent } from './format-number';

const plain = (text: string) => text.replace(/\s/g, '');

describe('formatPercent', () => {
  it.each([
    [0, '0%'],
    [72, '72%'],
    [100, '100%'],
  ])('formats %i as %s in en and in uk (AC-5)', (value, expected) => {
    expect(plain(formatPercent('en', value))).toBe(expected);
    expect(plain(formatPercent('uk', value))).toBe(expected);
  });
});

describe('formatInteger', () => {
  it.each([
    [0, '0'],
    [7, '7'],
  ])('formats %i as %s in en and in uk (AC-1)', (value, expected) => {
    expect(formatInteger('en', value)).toBe(expected);
    expect(formatInteger('uk', value)).toBe(expected);
  });

  it('groups thousands with the locale separator (AC-1)', () => {
    expect(formatInteger('en', 1234)).toBe('1,234');
    expect(plain(formatInteger('uk', 1234))).toBe('1234');
    expect(formatInteger('uk', 1234)).not.toBe('1234');
  });
});
