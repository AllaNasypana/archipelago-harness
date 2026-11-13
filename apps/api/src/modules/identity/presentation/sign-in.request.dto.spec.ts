import {
  signInEmailVectors,
  signInPasswordVectors,
} from '@archipelago/shared/validation-vectors';
import { ApiErrorException } from '../../../common/api-error.js';
import { createValidationPipe } from '../../../common/validation-pipe.js';
import { SignInRequestDto } from './sign-in.request.dto.js';

const metadata = { type: 'body', metatype: SignInRequestDto } as const;
const validate = (body: unknown) =>
  createValidationPipe().transform(body, metadata);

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
  return response.fieldErrors;
}

describe('SignInRequestDto validation vectors (FR-002, PWD-02, ADR-004)', () => {
  describe('email', () => {
    it.each(signInEmailVectors.accept)(
      'accepts $note (AC-6)',
      async ({ value }) => {
        const dto = (await validate({
          email: value,
          password: 'x',
        })) as SignInRequestDto;

        expect(dto).toBeInstanceOf(SignInRequestDto);
        expect(dto.email).toBe(value.trim());
        expect(dto.password).toBe('x');
      },
    );

    it.each(signInEmailVectors.reject)(
      'rejects $note (AC-6)',
      async ({ value }) => {
        const fieldErrors = await fieldErrorsOf({
          email: value,
          password: 'x',
        });

        expect(Object.keys(fieldErrors)).toEqual(['email']);
      },
    );
  });

  describe('password', () => {
    it.each(signInPasswordVectors.accept)(
      'accepts $note (AC-5, AC-6)',
      async ({ value }) => {
        const dto = (await validate({
          email: 'a',
          password: value,
        })) as SignInRequestDto;

        expect(dto.password).toBe(value);
      },
    );

    it.each(signInPasswordVectors.reject)(
      'rejects $note (AC-6)',
      async ({ value }) => {
        const fieldErrors = await fieldErrorsOf({
          email: 'a',
          password: value,
        });

        expect(Object.keys(fieldErrors)).toEqual(['password']);
      },
    );
  });

  it.each([1, true, {}])(
    'refuses a non-string email %j with is_string (AC-6)',
    async (email) => {
      const fieldErrors = await fieldErrorsOf({ email, password: 'x' });

      expect(fieldErrors.email).toContain('is_string');
    },
  );

  it.each([1, true, {}])(
    'refuses a non-string password %j with is_string (AC-6)',
    async (password) => {
      const fieldErrors = await fieldErrorsOf({ email: 'a', password });

      expect(fieldErrors.password).toContain('is_string');
    },
  );

  it('refuses an unknown property as whitelist_validation (AC-6)', async () => {
    expect(
      await fieldErrorsOf({ email: 'a', password: 'x', extra: 1 }),
    ).toEqual({
      extra: ['whitelist_validation'],
    });
  });

  it('reports a missing email and password (AC-6)', async () => {
    const fieldErrors = await fieldErrorsOf({});

    expect(Object.keys(fieldErrors).sort()).toEqual(['email', 'password']);
  });
});
