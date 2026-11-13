import { normalizeEmail } from './email.js';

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
