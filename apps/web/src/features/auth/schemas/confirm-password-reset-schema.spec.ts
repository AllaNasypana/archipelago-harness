import {
  passwordConfirmationPassword,
  passwordConfirmationVectors,
  passwordVectors,
} from '@archipelago/shared/validation-vectors';
import {
  confirmPasswordResetBodySchema,
  confirmPasswordResetSchema,
} from './confirm-password-reset-schema';

const TOKEN = 'tok-SECRET_123';
const valid = { password: 'Abcdef1!', passwordConfirmation: 'Abcdef1!' };
const validBody = { token: TOKEN, ...valid };

type Parseable = {
  safeParse(input: unknown): {
    success: boolean;
    error?: { issues: { path: PropertyKey[]; message: string }[] };
  };
};

/** Issue codes by field, in the order Zod reports them. */
function codesOf(schema: Parseable, input: unknown): Record<string, string[]> {
  const codes: Record<string, string[]> = {};
  for (const issue of schema.safeParse(input).error?.issues ?? []) {
    (codes[String(issue.path[0])] ??= []).push(issue.message);
  }
  return codes;
}

const vectors = (set: { value: string; note: string }[]) =>
  set.map((v) => [v.note, v.value] as const);

describe.each([
  ['confirmPasswordResetSchema', confirmPasswordResetSchema, {}],
  ['confirmPasswordResetBodySchema', confirmPasswordResetBodySchema, { token: TOKEN }],
] as const)('%s vectors (AC-1, ADR-004)', (_name, schema, base) => {
  it.each(vectors(passwordVectors.accept))(
    'accepts the password vector and never trims it: %s (AC-1)',
    (_note, value) => {
      const result = schema.safeParse({ ...base, password: value, passwordConfirmation: value });

      expect(result.success).toBe(true);
      expect(result.data?.password).toBe(value);
    },
  );

  it.each(vectors(passwordVectors.reject))(
    'rejects the password vector: %s (AC-1)',
    (_note, value) => {
      const codes = codesOf(schema, { ...base, password: value, passwordConfirmation: value });

      expect(Object.keys(codes)).toEqual(['password']);
      expect(codes.password?.[0]).toMatch(/^(min_length|max_length|password_policy)$/);
    },
  );

  it.each(vectors(passwordConfirmationVectors.accept))(
    'accepts the confirmation vector: %s (AC-1)',
    (_note, value) => {
      const result = schema.safeParse({
        ...base,
        password: passwordConfirmationPassword,
        passwordConfirmation: value,
      });

      expect(result.success).toBe(true);
    },
  );

  it.each(vectors(passwordConfirmationVectors.reject))(
    'rejects the confirmation vector with matches_password: %s (AC-1)',
    (_note, value) => {
      const codes = codesOf(schema, {
        ...base,
        password: passwordConfirmationPassword,
        passwordConfirmation: value,
      });

      expect(codes).toEqual({ passwordConfirmation: ['matches_password'] });
    },
  );

  it('reports a short password and a mismatched confirmation together (AC-1)', () => {
    expect(codesOf(schema, { ...base, password: 'Abc1!', passwordConfirmation: 'Abc1!x' })).toEqual(
      { password: ['min_length'], passwordConfirmation: ['matches_password'] },
    );
  });

  it('reports is_string for a missing password and adds no matches_password (AC-1)', () => {
    expect(codesOf(schema, { ...base, ...valid, password: undefined })).toEqual({
      password: ['is_string'],
    });
  });

  it('reports is_string for a non-string confirmation without matches_password (AC-1)', () => {
    expect(codesOf(schema, { ...base, ...valid, passwordConfirmation: 5 })).toEqual({
      passwordConfirmation: ['is_string'],
    });
  });
});

describe('confirmPasswordResetSchema output (AC-1)', () => {
  it('yields only password and passwordConfirmation, untrimmed (AC-1)', () => {
    const result = confirmPasswordResetSchema.safeParse({
      password: ' Abcdef1! ',
      passwordConfirmation: ' Abcdef1! ',
      token: TOKEN,
    });

    expect(result.data).toEqual({ password: ' Abcdef1! ', passwordConfirmation: ' Abcdef1! ' });
  });
});

describe('confirmPasswordResetBodySchema token (AC-1, AC-6)', () => {
  const tokenOf = (length: number) => 'a'.repeat(length);

  it.each([
    ['one unit', 'x'],
    ['1024 ASCII units', tokenOf(1024)],
    ['512 emoji (1024 UTF-16 units)', '😀'.repeat(512)],
    ['surrounding spaces, kept as they are', ' a '],
  ])('accepts a token of %s and never trims it', (_name, token) => {
    const result = confirmPasswordResetBodySchema.safeParse({ ...validBody, token });

    expect(result.success).toBe(true);
    expect(result.data?.token).toBe(token);
  });

  it.each([
    ['empty', '', 'is_not_empty'],
    ['1025 units', tokenOf(1025), 'max_length'],
    ['512 emoji and one letter (1025 units)', `${'😀'.repeat(512)}a`, 'max_length'],
    ['a number', 5, 'is_string'],
    ['missing', undefined, 'is_string'],
  ])('rejects a token that is %s with %s', (_name, token, code) => {
    expect(codesOf(confirmPasswordResetBodySchema, { ...validBody, token })).toEqual({
      token: [code],
    });
  });

  it('strips unknown keys (AC-6)', () => {
    const result = confirmPasswordResetBodySchema.safeParse({ ...validBody, userId: 'u' });

    expect(result.data).toEqual(validBody);
  });
});
