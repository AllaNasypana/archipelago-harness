import { emailVectors } from '@archipelago/shared/validation-vectors';
import { ApiErrorException } from '../../../common/api-error.js';
import { createValidationPipe } from '../../../common/validation-pipe.js';
import { RequestPasswordResetDto } from './request-password-reset.request.dto.js';

const metadata = {
  type: 'body',
  metatype: RequestPasswordResetDto,
} as const;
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
  expect(response.fieldErrors, 'fieldErrors of the 400 body').toBeDefined();
  return response.fieldErrors;
}

/** Fails if a field is refused only because it is unknown to the DTO (an undecorated field). */
function expectRuleCodes(codes: string[] | undefined): void {
  expect(codes?.length).toBeGreaterThan(0);
  expect(codes).not.toContain('whitelist_validation');
}

describe('RequestPasswordResetDto validation (US-01-09-api AC-7, ADR-004)', () => {
  describe('email vectors', () => {
    it.each(emailVectors.accept)('accepts $note (AC-7)', async ({ value }) => {
      const dto = (await validate({
        email: value,
      })) as RequestPasswordResetDto;

      expect(dto).toBeInstanceOf(RequestPasswordResetDto);
      expect(dto.email).toBe(value.trim());
    });

    it.each(emailVectors.reject)('rejects $note (AC-7)', async ({ value }) => {
      const fieldErrors = await fieldErrorsOf({ email: value });

      expect(Object.keys(fieldErrors)).toEqual(['email']);
      expectRuleCodes(fieldErrors.email);
    });
  });

  it.each([
    ['a missing email', {}],
    ['a numeric email', { email: 42 }],
    ['a null email', { email: null }],
  ])('rejects %s with a field error on email (AC-7)', async (_name, body) => {
    const fieldErrors = await fieldErrorsOf(body);

    expect(Object.keys(fieldErrors)).toEqual(['email']);
    expectRuleCodes(fieldErrors.email);
  });

  it('refuses an extra property as a whitelist field error (AC-7)', async () => {
    expect(await fieldErrorsOf({ email: 'ada@example.com', foo: 1 })).toEqual({
      foo: ['whitelist_validation'],
    });
  });

  it.each([
    ['uk', 'uk'],
    ['fr', 'fr'],
    [42, 42],
    [{}, {}],
  ])(
    'allows a locale of any type, here %j, and keeps it as sent (AC-2, AC-7)',
    async (locale, expected) => {
      const dto = (await validate({
        email: 'ada@example.com',
        locale,
      })) as RequestPasswordResetDto;

      expect(dto.locale).toEqual(expected);
    },
  );

  it.each([
    ['a string', 'x'],
    ['an array', []],
  ])(
    'refuses %s as a body with 400 validation_failed (AC-7)',
    async (_name, body) => {
      const error: unknown = await validate(body).then(
        () => undefined,
        (caught: unknown) => caught,
      );

      expect(error).toBeInstanceOf(ApiErrorException);
      expect((error as ApiErrorException).getStatus()).toBe(400);
      expect(
        ((error as ApiErrorException).getResponse() as { code: string }).code,
      ).toBe('validation_failed');
    },
  );
});
