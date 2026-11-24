import { emailVectors } from '@archipelago/shared/validation-vectors';
import { forgotPasswordSchema, passwordResetBodySchema } from './forgot-password-schema';

const vectors = (set: { value: string; note: string }[]) =>
  set.map((v) => [v.note, v.value] as const);

describe('forgotPasswordSchema vectors (AC-2, ADR-004)', () => {
  it.each(vectors(emailVectors.accept))('accepts the email vector: %s', (_note, value) => {
    const result = forgotPasswordSchema.safeParse({ email: value });

    expect(result.success).toBe(true);
    expect(result.data?.email).toBe(value.trim());
  });

  it.each(vectors(emailVectors.reject))('rejects the email vector: %s', (_note, value) => {
    const result = forgotPasswordSchema.safeParse({ email: value });

    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.path[0])).toEqual(
      result.error?.issues.map(() => 'email'),
    );
    expect(result.error?.issues[0]?.message).toMatch(/^(is_email|max_length)$/);
  });

  it('reports max_length for a 255-unit address and accepts 254 (AC-2)', () => {
    const domain = 'example.com';
    const addressOf = (units: number) => `${'a'.repeat(units - 1 - domain.length)}@${domain}`;

    expect(forgotPasswordSchema.safeParse({ email: addressOf(254) }).success).toBe(true);
    const tooLong = forgotPasswordSchema.safeParse({ email: addressOf(255) });
    expect(tooLong.error?.issues[0]?.message).toBe('max_length');
  });

  it.each([
    ['a missing email', {}],
    ['a number', { email: 1 }],
    ['null', { email: null }],
  ])('reports is_string for %s (AC-2)', (_name, input) => {
    const result = forgotPasswordSchema.safeParse(input);

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe('is_string');
  });
});

describe('passwordResetBodySchema (AC-7)', () => {
  it.each(['en', 'uk'] as const)('keeps the %s locale and trims the email', (locale) => {
    const result = passwordResetBodySchema.safeParse({ email: '  a@b.c ', locale });

    expect(result.data).toEqual({ email: 'a@b.c', locale });
  });

  it.each([
    ['fr', { email: 'a@b.c', locale: 'fr' }],
    ['a missing locale', { email: 'a@b.c' }],
    ['a non-string locale', { email: 'a@b.c', locale: 1 }],
  ])('falls back to en for %s', (_name, input) => {
    expect(passwordResetBodySchema.safeParse(input).data).toEqual({
      email: 'a@b.c',
      locale: 'en',
    });
  });
});
