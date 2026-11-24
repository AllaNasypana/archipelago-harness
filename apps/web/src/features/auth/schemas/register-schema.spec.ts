import {
  emailVectors,
  fullNameVectors,
  passwordConfirmationPassword,
  passwordConfirmationVectors,
  passwordVectors,
} from '@archipelago/shared/validation-vectors';
import { registerRequestSchema, registerSchema } from './register-schema';

const valid = {
  fullName: 'Ada Lovelace',
  email: 'user@example.com',
  password: 'Abcdef1!',
  passwordConfirmation: 'Abcdef1!',
  acceptTerms: true,
};

/** Issue codes by form field, in the order Zod reports them. */
function codesOf(schema: typeof registerSchema, input: unknown): Record<string, string[]> {
  const result = schema.safeParse(input);
  const codes: Record<string, string[]> = {};
  for (const issue of result.error?.issues ?? []) {
    (codes[String(issue.path[0])] ??= []).push(issue.message);
  }
  return codes;
}

const vectors = (set: { value: string; note: string }[]) =>
  set.map((v) => [v.note, v.value] as const);

describe('registerSchema vectors (AC-2, ADR-004)', () => {
  it.each(vectors(fullNameVectors.accept))('accepts the fullName vector: %s', (_note, value) => {
    const result = registerSchema.safeParse({ ...valid, fullName: value });

    expect(result.success).toBe(true);
    expect(result.data?.fullName).toBe(value.trim());
  });

  it.each(vectors(fullNameVectors.reject))('rejects the fullName vector: %s', (_note, value) => {
    const codes = codesOf(registerSchema, { ...valid, fullName: value });

    expect(Object.keys(codes)).toEqual(['fullName']);
    expect(codes.fullName?.[0]).toMatch(/^(min_length|max_length|control_characters)$/);
  });

  it.each(vectors(emailVectors.accept))('accepts the email vector: %s', (_note, value) => {
    const result = registerSchema.safeParse({ ...valid, email: value });

    expect(result.success).toBe(true);
    expect(result.data?.email).toBe(value.trim());
  });

  it.each(vectors(emailVectors.reject))('rejects the email vector: %s', (_note, value) => {
    const codes = codesOf(registerSchema, { ...valid, email: value });

    expect(Object.keys(codes)).toEqual(['email']);
    expect(codes.email?.[0]).toMatch(/^(is_email|max_length)$/);
  });

  it.each(vectors(passwordVectors.accept))(
    'accepts the password vector and never trims it: %s',
    (_note, value) => {
      const result = registerSchema.safeParse({
        ...valid,
        password: value,
        passwordConfirmation: value,
      });

      expect(result.success).toBe(true);
      expect(result.data?.password).toBe(value);
    },
  );

  it.each(vectors(passwordVectors.reject))('rejects the password vector: %s', (_note, value) => {
    const codes = codesOf(registerSchema, {
      ...valid,
      password: value,
      passwordConfirmation: value,
    });

    expect(Object.keys(codes)).toEqual(['password']);
    expect(codes.password?.[0]).toMatch(/^(min_length|max_length|password_policy)$/);
  });

  it.each(vectors(passwordConfirmationVectors.accept))(
    'accepts the confirmation vector: %s',
    (_note, value) => {
      const result = registerSchema.safeParse({
        ...valid,
        password: passwordConfirmationPassword,
        passwordConfirmation: value,
      });

      expect(result.success).toBe(true);
    },
  );

  it.each(vectors(passwordConfirmationVectors.reject))(
    'rejects the confirmation vector with matches_password: %s',
    (_note, value) => {
      const codes = codesOf(registerSchema, {
        ...valid,
        password: passwordConfirmationPassword,
        passwordConfirmation: value,
      });

      expect(codes).toEqual({ passwordConfirmation: ['matches_password'] });
    },
  );
});

describe('registerSchema codes (AC-2, D-01-11)', () => {
  const emailOver254 = emailVectors.reject.find((v) => v.note.startsWith('255 units'))?.value;

  it.each([
    ['an empty full name', { fullName: '' }, { fullName: ['min_length'] }],
    ['a blank full name', { fullName: '   ' }, { fullName: ['min_length'] }],
    ['a one-unit full name', { fullName: 'A' }, { fullName: ['min_length'] }],
    ['a 101-unit full name', { fullName: 'a'.repeat(101) }, { fullName: ['max_length'] }],
    ['a full name with a newline', { fullName: 'Al\nB' }, { fullName: ['control_characters'] }],
    ['an empty email', { email: '' }, { email: ['is_email'] }],
    ['an email without @', { email: 'plain' }, { email: ['is_email'] }],
    ['a 255-unit email', { email: emailOver254 }, { email: ['max_length'] }],
    [
      'a short password',
      { password: 'Abc1!', passwordConfirmation: 'Abc1!' },
      { password: ['min_length'] },
    ],
    [
      'a 129-unit password',
      {
        password: `Abcdef1!${'a'.repeat(121)}`,
        passwordConfirmation: `Abcdef1!${'a'.repeat(121)}`,
      },
      { password: ['max_length'] },
    ],
    [
      'a password with no digit',
      { password: 'Abcdefg!', passwordConfirmation: 'Abcdefg!' },
      { password: ['password_policy'] },
    ],
    [
      'an empty confirmation',
      { passwordConfirmation: '' },
      { passwordConfirmation: ['matches_password'] },
    ],
  ])('reports %s', (_name, change, expected) => {
    expect(codesOf(registerSchema, { ...valid, ...change })).toEqual(expected);
  });

  it.each([
    ['a missing fullName', 'fullName', undefined],
    ['a numeric fullName', 'fullName', 1],
    ['a missing email', 'email', undefined],
    ['a null email', 'email', null],
    ['a missing password', 'password', undefined],
  ])('reports is_string for %s', (_name, field, value) => {
    const codes = codesOf(registerSchema, { ...valid, [field]: value });

    expect(codes[field]).toEqual(['is_string']);
  });

  it('adds no matches_password when the password is not a string (the `when` guard)', () => {
    const codes = codesOf(registerSchema, { ...valid, password: undefined });

    expect(codes).toEqual({ password: ['is_string'] });
  });
});

describe('registerSchema consent (AC-2)', () => {
  it('accepts true', () => {
    expect(registerSchema.safeParse(valid).success).toBe(true);
    expect(registerSchema.safeParse(valid).data?.acceptTerms).toBe(true);
  });

  it.each([
    ['false', false],
    ['missing', undefined],
    ['the string "true"', 'true'],
    ['the number 1', 1],
    ['null', null],
  ])('rejects %s with equals', (_name, value) => {
    expect(codesOf(registerSchema, { ...valid, acceptTerms: value })).toEqual({
      acceptTerms: ['equals'],
    });
  });
});

describe('registerSchema combined errors (AC-2, C1)', () => {
  it('reports a short password and a mismatched confirmation together', () => {
    expect(
      codesOf(registerSchema, { ...valid, password: 'Abc1!', passwordConfirmation: 'Abc1!x' }),
    ).toEqual({ password: ['min_length'], passwordConfirmation: ['matches_password'] });
  });

  it('reports an invalid fullName and a mismatched confirmation together', () => {
    expect(codesOf(registerSchema, { ...valid, fullName: '', passwordConfirmation: 'x' })).toEqual({
      fullName: ['min_length'],
      passwordConfirmation: ['matches_password'],
    });
  });

  it('reports every failing field at once, including missing consent', () => {
    expect(
      codesOf(registerSchema, {
        fullName: '',
        email: 'x',
        password: 'abc',
        passwordConfirmation: 'abd',
        acceptTerms: false,
      }),
    ).toEqual({
      fullName: ['min_length'],
      email: ['is_email'],
      password: ['min_length', 'password_policy'],
      passwordConfirmation: ['matches_password'],
      acceptTerms: ['equals'],
    });
  });
});

describe('registerSchema output (AC-2, AC-4)', () => {
  it('trims fullName and email but never the password', () => {
    const result = registerSchema.safeParse({
      ...valid,
      fullName: '  Ada  ',
      email: ' user@example.com ',
      password: ' Abcdef1! ',
      passwordConfirmation: ' Abcdef1! ',
    });

    expect(result.data).toEqual({
      fullName: 'Ada',
      email: 'user@example.com',
      password: ' Abcdef1! ',
      passwordConfirmation: ' Abcdef1! ',
      acceptTerms: true,
    });
  });
});

describe('registerRequestSchema (AC-4, api AC-6)', () => {
  const parse = (extra: Record<string, unknown>) =>
    registerRequestSchema.safeParse({ ...valid, ...extra });

  it('keeps a valid timeZone and locale', () => {
    expect(parse({ timeZone: 'Europe/Kyiv', locale: 'uk' }).data).toMatchObject({
      timeZone: 'Europe/Kyiv',
      locale: 'uk',
    });
  });

  it('accepts a body without timeZone and locale', () => {
    const result = parse({});

    expect(result.success).toBe(true);
    expect(result.data?.timeZone).toBeUndefined();
    expect(result.data?.locale).toBeUndefined();
  });

  it.each([
    ['a numeric timeZone', { timeZone: 5 }],
    ['an unsupported locale', { locale: 'de' }],
    ['a null locale', { locale: null }],
  ])('turns %s into undefined and never an issue', (_name, extra) => {
    const result = parse(extra);

    expect(result.success).toBe(true);
    expect(result.data?.timeZone).toBeUndefined();
    expect(result.data?.locale).toBeUndefined();
  });

  it('still reports the confirmation mismatch', () => {
    expect(
      codesOf(registerRequestSchema as typeof registerSchema, {
        ...valid,
        passwordConfirmation: 'x',
      }),
    ).toEqual({
      passwordConfirmation: ['matches_password'],
    });
  });
});
