import {
  passwordConfirmationPassword,
  passwordConfirmationVectors,
  passwordVectors,
} from '@archipelago/shared/validation-vectors';
import { ApiErrorException } from '../../../common/api-error.js';
import { createValidationPipe } from '../../../common/validation-pipe.js';
import { ConfirmPasswordResetRequestDto } from './confirm-password-reset.request.dto.js';

const metadata = {
  type: 'body',
  metatype: ConfirmPasswordResetRequestDto,
} as const;
const validate = (body: unknown) =>
  createValidationPipe().transform(body, metadata);

const VALID = {
  token: 'sent-token',
  password: 'Abcdef1!',
  passwordConfirmation: 'Abcdef1!',
};

async function responseOf(body: unknown): Promise<{
  code: string;
  fieldErrors?: Record<string, string[]>;
}> {
  const error: unknown = await validate(body).then(
    () => undefined,
    (caught: unknown) => caught,
  );
  expect(error).toBeInstanceOf(ApiErrorException);
  return (error as ApiErrorException).getResponse() as {
    code: string;
    fieldErrors?: Record<string, string[]>;
  };
}

async function fieldErrorsOf(body: unknown): Promise<Record<string, string[]>> {
  const response = await responseOf(body);
  expect(response.code).toBe('validation_failed');
  expect(response.fieldErrors, 'fieldErrors of the 400 body').toBeDefined();
  return response.fieldErrors!;
}

/** Fails if a field is refused only because it is unknown to the DTO (an undecorated field). */
function expectRuleCodes(codes: string[] | undefined): void {
  expect(codes?.length).toBeGreaterThan(0);
  expect(codes).not.toContain('whitelist_validation');
}

describe('ConfirmPasswordResetRequestDto validation (US-01-10-api AC-5, ADR-004)', () => {
  describe('password', () => {
    it.each(passwordVectors.accept)(
      'accepts $note and never changes it (AC-5)',
      async ({ value }) => {
        const dto = (await validate({
          ...VALID,
          password: value,
          passwordConfirmation: value,
        })) as ConfirmPasswordResetRequestDto;

        expect(dto).toBeInstanceOf(ConfirmPasswordResetRequestDto);
        expect(dto.password).toBe(value);
        expect(dto.passwordConfirmation).toBe(value);
      },
    );

    it.each(passwordVectors.reject)(
      'rejects $note (AC-5)',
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
      'accepts $note (AC-5)',
      async ({ value }) => {
        const dto = (await validate(
          body(value),
        )) as ConfirmPasswordResetRequestDto;

        expect(dto.passwordConfirmation).toBe(value);
      },
    );

    it.each(passwordConfirmationVectors.reject)(
      'rejects $note with matches_password (AC-5)',
      async ({ value }) => {
        const fieldErrors = await fieldErrorsOf(body(value));

        expect(Object.keys(fieldErrors)).toEqual(['passwordConfirmation']);
        expect(fieldErrors.passwordConfirmation).toContain('matches_password');
      },
    );
  });

  describe('token', () => {
    it.each([
      ['1 character', 'a'],
      ['exactly 1024 ASCII characters', 'a'.repeat(1024)],
      ['512 emoji (1024 UTF-16 units)', '\u{1F600}'.repeat(512)],
      ['spaces kept untrimmed', ' a '],
    ])('accepts %s (AC-5)', async (_note, value) => {
      const dto = (await validate({
        ...VALID,
        token: value,
      })) as ConfirmPasswordResetRequestDto;

      expect(dto.token).toBe(value);
    });

    it('rejects an empty string with is_not_empty (AC-5)', async () => {
      const fieldErrors = await fieldErrorsOf({ ...VALID, token: '' });

      expect(Object.keys(fieldErrors)).toEqual(['token']);
      expect(fieldErrors.token).toContain('is_not_empty');
    });

    it('rejects 1025 UTF-16 units with max_length (AC-5)', async () => {
      const fieldErrors = await fieldErrorsOf({
        ...VALID,
        token: 'a'.repeat(1025),
      });

      expect(fieldErrors.token).toContain('max_length');
    });

    it.each([1, true, {}, null])(
      'refuses a non-string token %j with is_string (AC-5)',
      async (token) => {
        const fieldErrors = await fieldErrorsOf({ ...VALID, token });

        expect(fieldErrors.token).toContain('is_string');
      },
    );
  });

  it('reports every missing field with is_string (AC-5)', async () => {
    const fieldErrors = await fieldErrorsOf({});

    expect(Object.keys(fieldErrors).sort()).toEqual([
      'password',
      'passwordConfirmation',
      'token',
    ]);
    for (const codes of Object.values(fieldErrors)) {
      expect(codes).toContain('is_string');
    }
  });

  it('refuses an unknown property as whitelist_validation (AC-5)', async () => {
    expect(await fieldErrorsOf({ ...VALID, extra: 1 })).toEqual({
      extra: ['whitelist_validation'],
    });
  });
});
