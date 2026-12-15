import { ApiErrorException } from '../../../common/api-error.js';
import { createValidationPipe } from '../../../common/validation-pipe.js';
import { EligibleGoalsQueryDto } from './eligible-goals.query.dto.js';

const metadata = { type: 'query', metatype: EligibleGoalsQueryDto } as const;
const validate = (query: unknown) =>
  createValidationPipe().transform(query, metadata);
const encodeCursor = (values: unknown[]) =>
  Buffer.from(JSON.stringify(values)).toString('base64url');
const ID = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11';

async function fieldErrorsOf(
  query: unknown,
): Promise<Record<string, string[]>> {
  const error: unknown = await validate(query).then(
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

describe('EligibleGoalsQueryDto (US-06-03-api AC-4, AC-6)', () => {
  it.each(['1', '100', '50'])(
    'accepts limit %s as a number (AC-4)',
    async (limit) => {
      const dto = (await validate({ limit })) as EligibleGoalsQueryDto;

      expect(dto).toBeInstanceOf(EligibleGoalsQueryDto);
      expect(dto.limit).toBe(Number(limit));
    },
  );

  it.each([
    ['0', 'min'],
    ['101', 'max'],
    ['-1', 'is_int'],
    ['1.5', 'is_int'],
    ['abc', 'is_int'],
    ['', 'is_int'],
  ])('rejects limit %j on `limit` with %s (AC-6)', async (limit, code) => {
    const fieldErrors = await fieldErrorsOf({ limit });

    expect(Object.keys(fieldErrors)).toEqual(['limit']);
    expect(fieldErrors['limit']).toContain(code);
  });

  it('accepts a well-formed cursor (AC-4)', async () => {
    const cursor = encodeCursor([2, 'Run', ID]);

    const dto = (await validate({ cursor })) as EligibleGoalsQueryDto;

    expect(dto.cursor).toBe(cursor);
  });

  it.each([
    ['not base64url', '!!!'],
    ['a priority of 4', encodeCursor([4, 'Run', ID])],
    ['a non-UUID id', encodeCursor([1, 'Run', 'goal-1'])],
    ['an empty cursor', ''],
  ])(
    'rejects a cursor with %s as invalid_cursor (AC-6)',
    async (_name, cursor) => {
      const fieldErrors = await fieldErrorsOf({ cursor });

      expect(fieldErrors).toEqual({ cursor: ['invalid_cursor'] });
    },
  );
});
