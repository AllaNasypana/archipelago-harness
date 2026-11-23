import { ApiErrorException } from '../../../common/api-error.js';
import { createValidationPipe } from '../../../common/validation-pipe.js';
import { RequestVerificationEmailDto } from './request-verification-email.request.dto.js';

const metadata = {
  type: 'body',
  metatype: RequestVerificationEmailDto,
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
  return response.fieldErrors;
}

describe('RequestVerificationEmailDto validation (AC-4, AC-1)', () => {
  it.each([
    ['an empty object', {}],
    ['locale uk', { locale: 'uk' }],
    ['an unsupported locale', { locale: 'fr' }],
    ['a non-string locale', { locale: 42 }],
    ['a null locale', { locale: null }],
  ])('accepts %s and never rejects locale (AC-1)', async (_name, body) => {
    const dto = await validate(body);

    expect(dto).toBeInstanceOf(RequestVerificationEmailDto);
    expect((dto as RequestVerificationEmailDto).locale).toBe(
      (body as { locale?: unknown }).locale,
    );
  });

  it.each([
    ['token', { token: 'abc' }],
    ['email', { email: 'a@example.com' }],
    ['userId', { userId: 'user-1' }],
  ])(
    'refuses the extra property %s as 400 validation_failed with a field error (AC-4)',
    async (name, body) => {
      const fieldErrors = await fieldErrorsOf(body);

      expect(fieldErrors[name]).toContain('whitelist_validation');
    },
  );

  it('refuses an extra property next to a valid locale (AC-4)', async () => {
    expect(await fieldErrorsOf({ locale: 'uk', token: 'x' })).toEqual({
      token: ['whitelist_validation'],
    });
  });
});
