import { ApiErrorException } from '../../../common/api-error.js';
import { createValidationPipe } from '../../../common/validation-pipe.js';
import { RefreshSessionRequestDto } from './refresh-session.request.dto.js';

const metadata = { type: 'body', metatype: RefreshSessionRequestDto } as const;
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

describe('RefreshSessionRequestDto validation (AC-6)', () => {
  it.each([
    ['1 character', 'a'],
    ['exactly 1024 ASCII characters', 'a'.repeat(1024)],
    ['512 emoji (1024 UTF-16 units)', '\u{1F600}'.repeat(512)],
    ['spaces kept untrimmed', ' a b '],
  ])('accepts %s (AC-6)', async (_note, value) => {
    const dto = (await validate({
      refreshToken: value,
    })) as RefreshSessionRequestDto;

    expect(dto).toBeInstanceOf(RefreshSessionRequestDto);
    expect(dto.refreshToken).toBe(value);
  });

  it.each([
    ['an empty string', ''],
    ['1025 ASCII characters', 'a'.repeat(1025)],
    [
      '512 emoji and one more unit (1025 UTF-16 units)',
      '\u{1F600}'.repeat(512) + 'a',
    ],
  ])('rejects %s on refreshToken (AC-6)', async (_note, value) => {
    const fieldErrors = await fieldErrorsOf({ refreshToken: value });

    expect(Object.keys(fieldErrors)).toEqual(['refreshToken']);
  });

  it.each([1, true, {}, null])(
    'refuses a non-string refreshToken %j with is_string (AC-6)',
    async (refreshToken) => {
      const fieldErrors = await fieldErrorsOf({ refreshToken });

      expect(fieldErrors.refreshToken).toContain('is_string');
    },
  );

  it('reports a missing refreshToken (AC-6)', async () => {
    const fieldErrors = await fieldErrorsOf({});

    expect(Object.keys(fieldErrors)).toEqual(['refreshToken']);
  });

  it('refuses an unknown property as whitelist_validation (AC-6)', async () => {
    expect(await fieldErrorsOf({ refreshToken: 'a', extra: 1 })).toEqual({
      extra: ['whitelist_validation'],
    });
  });
});
