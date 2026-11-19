import { isEmailAddress, normalizeEmail } from './email.js';

describe('normalizeEmail', () => {
  it.each([
    ['  User@Example.COM  ', 'user@example.com'],
    ["ІМ'Я@ПРИКЛАД.УКР", "ім'я@приклад.укр"],
    [' a@b.c ', 'a@b.c'],
    ['﻿User@Example.COM ', 'user@example.com'],
    [' a b@c.d ', 'a b@c.d'],
  ])('trims whitespace and lower-cases %j (AC-1)', (raw, expected) => {
    expect(normalizeEmail(raw)).toBe(expected);
  });

  it('applies no Unicode normalization (AC-1)', () => {
    const composed = 'é@x.test';
    const decomposed = 'é@x.test';

    expect(normalizeEmail(composed)).toBe(composed);
    expect(normalizeEmail(decomposed)).toBe(decomposed);
    expect(normalizeEmail(composed)).not.toBe(normalizeEmail(decomposed));
  });
});

describe('isEmailAddress (REG-AC-03, D-01-11 (3))', () => {
  it.each([
    'user@example.com',
    'a@b',
    "o'brien+tag@sub.example.co.uk",
    `a@${'b'.repeat(63)}.com`,
  ])('accepts %j (AC-2)', (value) => {
    expect(isEmailAddress(value)).toBe(true);
  });

  it.each([
    ['', 'empty'],
    ['plainaddress', 'no at sign'],
    ['a@b@c', 'two at signs'],
    ['a b@c.d', 'inner space'],
    ['a@b..c', 'empty label'],
    ['a@-b.com', 'label starts with a hyphen'],
    [`a@${'b'.repeat(64)}.com`, 'a 64-character label'],
    ['user@exämple.com', 'non-ASCII domain'],
    ["ім'я@приклад.укр", 'non-ASCII address'],
  ])('rejects %j (%s) (AC-2)', (value) => {
    expect(isEmailAddress(value)).toBe(false);
  });

  it('does not trim: surrounding spaces make the value invalid (AC-2)', () => {
    expect(isEmailAddress(' user@example.com')).toBe(false);
  });
});
