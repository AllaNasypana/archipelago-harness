import { ApiErrorException } from '../../../common/api-error.js';
import { createValidationPipe } from '../../../common/validation-pipe.js';
import { VerifyEmailRequestDto } from './verify-email.request.dto.js';

const metadata = { type: 'body', metatype: VerifyEmailRequestDto } as const;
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

describe('VerifyEmailRequestDto validation (AC-5)', () => {
  it.each([
    ['1 character', 'a'],
    ['exactly 1024 ASCII characters', 'a'.repeat(1024)],
    ['512 emoji (1024 UTF-16 units)', '\u{1F600}'.repeat(512)],
    ['spaces kept untrimmed', ' a b '],
  ])('accepts %s (AC-5)', async (_note, value) => {
    const dto = (await validate({ token: value })) as VerifyEmailRequestDto;

    expect(dto).toBeInstanceOf(VerifyEmailRequestDto);
    expect(dto.token).toBe(value);
  });

  it('rejects an empty string with is_not_empty (AC-5)', async () => {
    const fieldErrors = await fieldErrorsOf({ token: '' });

    expect(fieldErrors.token).toContain('is_not_empty');
  });

  it.each([
    ['1025 ASCII characters', 'a'.repeat(1025)],
    [
      '512 emoji and one more unit (1025 UTF-16 units)',
      '\u{1F600}'.repeat(512) + 'a',
    ],
  ])('rejects %s with max_length (AC-5)', async (_note, value) => {
    const fieldErrors = await fieldErrorsOf({ token: value });

    expect(fieldErrors.token).toContain('max_length');
  });

  it.each([1, true, {}, null])(
    'refuses a non-string token %j with is_string (AC-5)',
    async (token) => {
      const fieldErrors = await fieldErrorsOf({ token });

      expect(fieldErrors.token).toContain('is_string');
    },
  );

  it('reports a missing token (AC-5)', async () => {
    const fieldErrors = await fieldErrorsOf({});

    expect(Object.keys(fieldErrors)).toEqual(['token']);
    expect(fieldErrors.token).toContain('is_string');
  });

  it('refuses an unknown property as whitelist_validation (AC-5)', async () => {
    expect(await fieldErrorsOf({ token: 'a', extra: 1 })).toEqual({
      extra: ['whitelist_validation'],
    });
  });
});
