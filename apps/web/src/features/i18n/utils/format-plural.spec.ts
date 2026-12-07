import type { PluralMessage } from '../types';
import { formatPlural } from './format-plural';

const en: PluralMessage = { one: '{count} goal', other: '{count} goals' };
const uk: PluralMessage = {
  one: '{count} ціль',
  few: '{count} цілі',
  many: '{count} цілей',
  other: '{count} цілі',
};
const plain = (text: string) => text.replace(/\s/g, ' ');

describe('formatPlural', () => {
  it.each([
    [0, '0 goals'],
    [1, '1 goal'],
    [2, '2 goals'],
    [5, '5 goals'],
    [11, '11 goals'],
    [21, '21 goals'],
    [22, '22 goals'],
    [100, '100 goals'],
  ])('picks the en form for %i: %s (AC-2)', (count, expected) => {
    expect(formatPlural('en', en, count)).toBe(expected);
  });

  it.each([
    [0, '0 цілей'],
    [1, '1 ціль'],
    [2, '2 цілі'],
    [5, '5 цілей'],
    [11, '11 цілей'],
    [21, '21 ціль'],
    [22, '22 цілі'],
    [100, '100 цілей'],
  ])('picks the uk form for %i: %s (AC-2)', (count, expected) => {
    expect(formatPlural('uk', uk, count)).toBe(expected);
  });

  it('falls back to other for a category the message lacks (AC-2)', () => {
    expect(formatPlural('uk', { one: '{count} a', other: '{count} b' }, 5)).toBe('5 b');
    expect(formatPlural('uk', { other: '{count} b' }, 1)).toBe('1 b');
  });

  it('fills {count} with the locale integer format (AC-1, AC-2)', () => {
    expect(formatPlural('en', en, 1234)).toBe('1,234 goals');
    expect(plain(formatPlural('uk', uk, 1000))).toBe('1 000 цілей');
  });

  it('leaves an unknown placeholder untouched (AC-2)', () => {
    expect(formatPlural('en', { other: '{count} of {name}' }, 3)).toBe('3 of {name}');
  });
});
