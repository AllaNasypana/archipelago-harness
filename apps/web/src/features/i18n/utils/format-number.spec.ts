import { formatInteger, formatPercent, formatSignedPercent } from './format-number';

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

describe('formatSignedPercent (US-05-04-web AC-1, C3)', () => {
  it.each([
    [7, '+7%'],
    [-5, '-5%'],
    [0, '0%'],
    [100, '+100%'],
    [-100, '-100%'],
    [1, '+1%'],
    [-1, '-1%'],
  ])('formats %i as %s in en and in uk, with an ASCII hyphen-minus (AC-1)', (value, expected) => {
    expect(formatSignedPercent('en', value)).toBe(expected);
    expect(formatSignedPercent('uk', value)).toBe(expected);
  });

  it('gives a zero change no sign (AC-1)', () => {
    expect(formatSignedPercent('en', 0)).not.toMatch(/[+\-\u2212]/);
  });
});
