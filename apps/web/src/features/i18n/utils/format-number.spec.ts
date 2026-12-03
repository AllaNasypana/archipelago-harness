import { formatPercent } from './format-number';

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
