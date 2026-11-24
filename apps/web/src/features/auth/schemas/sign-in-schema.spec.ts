import { signInEmailVectors, signInPasswordVectors } from '@archipelago/shared/validation-vectors';
import { signInSchema } from './sign-in-schema';

const validEmail = 'user@example.com';
const validPassword = 'Abcdef1!';

function failedCodes(input: unknown): Record<string, string[]> {
  const result = signInSchema.safeParse(input);
  expect(result.success).toBe(false);
  const codes: Record<string, string[]> = {};
  for (const issue of result.error?.issues ?? []) {
    const field = String(issue.path[0]);
    (codes[field] ??= []).push(issue.message);
  }
  return codes;
}

describe('signInSchema', () => {
  it.each(signInEmailVectors.accept.map((v) => [v.note, v.value] as const))(
    'accepts the email vector: %s (AC-6a)',
    (_note, value) => {
      const result = signInSchema.safeParse({ email: value, password: validPassword });

      expect(result.success).toBe(true);
      expect(result.data?.email).toBe(value.trim());
    },
  );

  it.each(signInEmailVectors.reject.map((v) => [v.note, v.value] as const))(
    'rejects the email vector with an api code: %s (AC-6a)',
    (_note, value) => {
      const codes = failedCodes({ email: value, password: validPassword });

      expect(Object.keys(codes)).toEqual(['email']);
      expect(codes.email?.[0]).toMatch(/^(is_not_empty|max_length)$/);
    },
  );

  it.each(signInPasswordVectors.accept.map((v) => [v.note, v.value] as const))(
    'accepts the password vector and never trims it: %s (AC-6a)',
    (_note, value) => {
      const result = signInSchema.safeParse({ email: validEmail, password: value });

      expect(result.success).toBe(true);
      expect(result.data?.password).toBe(value);
    },
  );

  it.each(signInPasswordVectors.reject.map((v) => [v.note, v.value] as const))(
    'rejects the password vector with an api code: %s (AC-6a)',
    (_note, value) => {
      const codes = failedCodes({ email: validEmail, password: value });

      expect(Object.keys(codes)).toEqual(['password']);
      expect(codes.password?.[0]).toMatch(/^(is_not_empty|max_length)$/);
    },
  );

  it.each([
    ['a missing field', { password: validPassword }, 'email'],
    ['a non-string email', { email: 1, password: validPassword }, 'email'],
    ['a missing password', { email: validEmail }, 'password'],
    ['a non-string password', { email: validEmail, password: null }, 'password'],
  ])('reports is_string for %s (AC-6a)', (_name, input, field) => {
    expect(failedCodes(input)[field]).toEqual(['is_string']);
  });
});
