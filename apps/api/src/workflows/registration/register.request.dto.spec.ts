import {
  emailVectors,
  fullNameVectors,
  passwordConfirmationPassword,
  passwordConfirmationVectors,
  passwordVectors,
} from '@archipelago/shared/validation-vectors';
import { ApiErrorException } from '../../common/api-error.js';
import { createValidationPipe } from '../../common/validation-pipe.js';
import { RegisterRequestDto } from './register.request.dto.js';

const metadata = { type: 'body', metatype: RegisterRequestDto } as const;
const validate = (body: unknown) =>
  createValidationPipe().transform(body, metadata);

const VALID = {
  fullName: 'Ada Lovelace',
  email: 'ada@example.com',
  password: 'Abcdef1!',
  passwordConfirmation: 'Abcdef1!',
  acceptTerms: true,
};

async function fieldErrorsOf(body: unknown): Promise<Record<string, string[]>> {
  const error: unknown = await validate(body).then(
    () => undefined,
    (caught: unknown) => caught,
  );
  expect(error).toBeInstanceOf(ApiErrorException);
  const response = (error as ApiErrorException).getResponse() as {
    code: string;
    fieldErrors: Record<string, string[]>;
  };
  expect(response.code).toBe('validation_failed');
  expect(response.fieldErrors, 'fieldErrors of the 400 body').toBeDefined();
  return response.fieldErrors;
}

/** Fails if a field is refused only because it is unknown to the DTO (an undecorated field). */
function expectRuleCodes(codes: string[] | undefined): void {
  expect(codes?.length).toBeGreaterThan(0);
  expect(codes).not.toContain('whitelist_validation');
}

describe('RegisterRequestDto validation vectors (REG-AC-02, REG-AC-03, REG-AC-06, ADR-004)', () => {
  describe('fullName', () => {
    it.each(fullNameVectors.accept)(
      'accepts $note (AC-2)',
      async ({ value }) => {
        const dto = (await validate({
          ...VALID,
          fullName: value,
        })) as RegisterRequestDto;

        expect(dto).toBeInstanceOf(RegisterRequestDto);
        expect(dto.fullName).toBe(value.trim());
      },
    );

    it.each(fullNameVectors.reject)(
      'rejects $note (AC-2)',
      async ({ value }) => {
        const fieldErrors = await fieldErrorsOf({ ...VALID, fullName: value });

        expect(Object.keys(fieldErrors)).toEqual(['fullName']);
        expectRuleCodes(fieldErrors.fullName);
      },
    );
  });

  describe('email', () => {
    it.each(emailVectors.accept)('accepts $note (AC-2)', async ({ value }) => {
      const dto = (await validate({
        ...VALID,
        email: value,
      })) as RegisterRequestDto;

      expect(dto.email).toBe(value.trim());
    });

    it.each(emailVectors.reject)('rejects $note (AC-2)', async ({ value }) => {
      const fieldErrors = await fieldErrorsOf({ ...VALID, email: value });

      expect(Object.keys(fieldErrors)).toEqual(['email']);
      expectRuleCodes(fieldErrors.email);
    });
  });

  describe('password', () => {
    it.each(passwordVectors.accept)(
      'accepts $note and never changes it (AC-2)',
      async ({ value }) => {
        const dto = (await validate({
          ...VALID,
          password: value,
          passwordConfirmation: value,
        })) as RegisterRequestDto;

        expect(dto.password).toBe(value);
        expect(dto.passwordConfirmation).toBe(value);
      },
    );

    it.each(passwordVectors.reject)(
      'rejects $note (AC-2)',
      async ({ value }) => {
        const fieldErrors = await fieldErrorsOf({
          ...VALID,
          password: value,
          passwordConfirmation: value,
        });

        expect(Object.keys(fieldErrors)).toEqual(['password']);
        expectRuleCodes(fieldErrors.password);
      },
    );
  });

  describe('passwordConfirmation', () => {
    const body = (candidate: string) => ({
      ...VALID,
      password: passwordConfirmationPassword,
      passwordConfirmation: candidate,
    });

    it.each(passwordConfirmationVectors.accept)(
      'accepts $note (AC-2)',
      async ({ value }) => {
        const dto = (await validate(body(value))) as RegisterRequestDto;

        expect(dto.passwordConfirmation).toBe(value);
      },
    );

    it.each(passwordConfirmationVectors.reject)(
      'rejects $note with matches_password (AC-2)',
      async ({ value }) => {
        const fieldErrors = await fieldErrorsOf(body(value));

        expect(Object.keys(fieldErrors)).toEqual(['passwordConfirmation']);
        expect(fieldErrors.passwordConfirmation).toContain('matches_password');
      },
    );
  });
});

describe('RegisterRequestDto codes (AC-2, ADR-008)', () => {
  it.each([
    ['', 'min_length'],
    ['A', 'min_length'],
    ['a'.repeat(101), 'max_length'],
    ['Al\nB', 'control_characters'],
  ])('reports fullName %j as %s', async (fullName, code) => {
    const fieldErrors = await fieldErrorsOf({ ...VALID, fullName });

    expect(fieldErrors.fullName).toContain(code);
  });

  it.each([42, true, {}, null])(
    'reports a non-string fullName %j with is_string',
    async (fullName) => {
      const fieldErrors = await fieldErrorsOf({ ...VALID, fullName });

      expect(fieldErrors.fullName).toContain('is_string');
    },
  );

  it.each([
    ['plainaddress', 'is_email'],
    ['', 'is_email'],
    [`${'a'.repeat(200)}@${'b'.repeat(54)}`, 'max_length'],
  ])('reports email %j as %s', async (email, code) => {
    const fieldErrors = await fieldErrorsOf({ ...VALID, email });

    expect(fieldErrors.email).toContain(code);
  });

  it.each([42, true, {}, null])(
    'reports a non-string email %j with is_string',
    async (email) => {
      const fieldErrors = await fieldErrorsOf({ ...VALID, email });

      expect(fieldErrors.email).toContain('is_string');
    },
  );

  it.each([
    ['Abcde1!', 'min_length'],
    [`Abcdef1!${'a'.repeat(121)}`, 'max_length'],
    ['abcdef1!', 'password_policy'],
  ])('reports password %j as %s', async (password, code) => {
    const fieldErrors = await fieldErrorsOf({
      ...VALID,
      password,
      passwordConfirmation: password,
    });

    expect(fieldErrors.password).toContain(code);
  });

  it.each([42, true, {}, null])(
    'reports a non-string password %j with is_string',
    async (password) => {
      const fieldErrors = await fieldErrorsOf({ ...VALID, password });

      expect(fieldErrors.password).toContain('is_string');
    },
  );

  it.each([42, true, {}, null])(
    'reports a non-string passwordConfirmation %j with is_string',
    async (passwordConfirmation) => {
      const fieldErrors = await fieldErrorsOf({
        ...VALID,
        passwordConfirmation,
      });

      expect(fieldErrors.passwordConfirmation).toContain('is_string');
    },
  );

  it('reports a mismatch as matches_password even when password itself is invalid', async () => {
    const fieldErrors = await fieldErrorsOf({
      ...VALID,
      password: 'short',
      passwordConfirmation: 'other',
    });

    expect(fieldErrors.password).toContain('min_length');
    expect(fieldErrors.passwordConfirmation).toContain('matches_password');
  });

  it.each([
    ['missing', undefined],
    ['false', false],
    ['the string "true"', 'true'],
    ['the number 1', 1],
  ])('reports acceptTerms %s as equals', async (_name, acceptTerms) => {
    const fieldErrors = await fieldErrorsOf({ ...VALID, acceptTerms });

    expect(fieldErrors.acceptTerms).toContain('equals');
  });

  it.each([42, null, {}, '', ' Europe/Kyiv', 'Foo/Bar', '+02:00'])(
    'never reports timeZone %j (AC-6)',
    async (timeZone) => {
      const dto = (await validate({
        ...VALID,
        timeZone,
      })) as RegisterRequestDto;

      expect(dto.timeZone).toEqual(timeZone);
    },
  );

  it.each([42, null, {}, 'fr', 'uk'])(
    'never reports locale %j',
    async (locale) => {
      const dto = (await validate({ ...VALID, locale })) as RegisterRequestDto;

      expect(dto.locale).toEqual(locale);
    },
  );

  it('keeps a valid body untouched apart from the trims (AC-1)', async () => {
    const dto = (await validate({
      ...VALID,
      fullName: '  Ada Lovelace ',
      email: ' ada@example.com  ',
      timeZone: 'Europe/Kyiv',
      locale: 'uk',
    })) as RegisterRequestDto;

    expect(dto).toMatchObject({
      fullName: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'Abcdef1!',
      passwordConfirmation: 'Abcdef1!',
      acceptTerms: true,
      timeZone: 'Europe/Kyiv',
      locale: 'uk',
    });
  });

  it('refuses an unknown property as whitelist_validation', async () => {
    expect(await fieldErrorsOf({ ...VALID, extra: 1 })).toEqual({
      extra: ['whitelist_validation'],
    });
  });

  it('reports every failing field at once (AC-2)', async () => {
    const fieldErrors = await fieldErrorsOf({
      fullName: '',
      email: 'x',
      password: 'short',
      passwordConfirmation: 'zzz',
      acceptTerms: false,
    });

    expect(Object.keys(fieldErrors).sort()).toEqual([
      'acceptTerms',
      'email',
      'fullName',
      'password',
      'passwordConfirmation',
    ]);
    for (const codes of Object.values(fieldErrors)) expectRuleCodes(codes);
  });

  it('reports the five required fields of an empty object (AC-2)', async () => {
    const fieldErrors = await fieldErrorsOf({});

    expect(Object.keys(fieldErrors).sort()).toEqual([
      'acceptTerms',
      'email',
      'fullName',
      'password',
      'passwordConfirmation',
    ]);
  });
});
