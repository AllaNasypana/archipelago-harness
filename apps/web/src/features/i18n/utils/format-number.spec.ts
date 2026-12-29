import {
  formatInteger,
  formatPercent,
  formatPercentagePoints,
  formatShare,
  formatSignedPercent,
  formatWholePercentagePoints,
} from './format-number';
import { deviationTone } from '@/lib/utils/deviation-tone';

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

describe('formatShare (US-06-11-web AC-3)', () => {
  it.each([
    [100 / 3, '33.3%', '33,3%'],
    [0, '0.0%', '0,0%'],
    [0.049, '<0.1%', '<0,1%'],
    [0.001, '<0.1%', '<0,1%'],
    [0.05, '0.1%', '0,1%'],
    [0.1, '0.1%', '0,1%'],
    [99.96, '100.0%', '100,0%'],
    [100, '100.0%', '100,0%'],
    [12.34, '12.3%', '12,3%'],
  ])('formats %d as %s in en and %s in uk, one decimal (AC-3)', (value, en, uk) => {
    expect(formatShare('en', value)).toBe(en);
    expect(formatShare('uk', value)).toBe(uk);
  });

  it('returns no no-break space or narrow no-break space (AC-3, pattern 10)', () => {
    for (const locale of ['en', 'uk'] as const) {
      for (const value of [0, 0.049, 33.3, 100]) {
        expect(formatShare(locale, value)).not.toMatch(/[\xa0\u{202f}]/u);
      }
    }
  });
});

describe('formatPercentagePoints (US-07-02-web AC-1)', () => {
  it.each([
    [15, '+15.0 pp', '+15,0 в. п.'],
    [-10, '−10.0 pp', '−10,0 в. п.'],
    [0, '0.0 pp', '0,0 в. п.'],
    [0.04, '0.0 pp', '0,0 в. п.'],
    [-0.04, '0.0 pp', '0,0 в. п.'],
    [0.05, '+0.1 pp', '+0,1 в. п.'],
    [-0.05, '−0.1 pp', '−0,1 в. п.'],
    [100 / 3, '+33.3 pp', '+33,3 в. п.'],
  ])('formats %d as %s in en and %s in uk, with plain spaces (AC-1)', (value, en, uk) => {
    expect(formatPercentagePoints('en', value)).toBe(en);
    expect(formatPercentagePoints('uk', value)).toBe(uk);
  });
});

describe('formatWholePercentagePoints (US-08-03-web AC-1)', () => {
  it.each([
    [15, '+15 pp', '+15 в. п.'],
    [-10, '−10 pp', '−10 в. п.'],
    [0, '0 pp', '0 в. п.'],
    [100, '+100 pp', '+100 в. п.'],
    [-100, '−100 pp', '−100 в. п.'],
  ])('formats %i as %s in en and %s in uk, with plain spaces (AC-1)', (value, en, uk) => {
    expect(formatWholePercentagePoints('en', value)).toBe(en);
    expect(formatWholePercentagePoints('uk', value)).toBe(uk);
  });
});

describe('formatPercentagePoints and deviationTone (US-07-02-web AC-1)', () => {
  it.each([
    [15, 'text-info', '+'],
    [0.05, 'text-info', '+'],
    [100 / 3, 'text-info', '+'],
    [-10, 'text-warning-text', '−'],
    [-0.05, 'text-warning-text', '−'],
    [-100 / 3, 'text-warning-text', '−'],
    [0, 'text-muted-foreground', '0'],
    [0.04, 'text-muted-foreground', '0'],
    [-0.04, 'text-muted-foreground', '0'],
  ])('shows for %d the sign of the tone %s (AC-1)', (value, tone, first) => {
    expect(deviationTone(value).split(' ')).toContain(tone);
    for (const locale of ['en', 'uk'] as const) {
      expect(formatPercentagePoints(locale, value)[0]).toBe(first);
    }
  });
});
