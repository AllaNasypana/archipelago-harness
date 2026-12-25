import { ApiErrorException } from '../../../common/api-error.js';
import { createValidationPipe } from '../../../common/validation-pipe.js';
import { ListPastWeeksQueryDto } from './list-past-weeks.query.dto.js';

const metadata = { type: 'query', metatype: ListPastWeeksQueryDto } as const;
const validate = (query: unknown) =>
  createValidationPipe().transform(query, metadata);
const encoded = (value: unknown) =>
  Buffer.from(JSON.stringify(value)).toString('base64url');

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

describe('ListPastWeeksQueryDto (US-08-01-api AC-6, ADR-013, D-04-25)', () => {
  it('accepts no query at all and applies no default in the DTO (AC-6)', async () => {
    await expect(validate({})).resolves.toEqual({});
  });

  it.each([
    ['1', 1],
    ['100', 100],
  ])('accepts limit %j as the number %i (AC-6)', async (limit, expected) => {
    await expect(validate({ limit })).resolves.toEqual({ limit: expected });
  });

  it.each([
    ['0', 'min'],
    ['101', 'max'],
  ])('refuses limit %j with %s (AC-6, E1)', async (limit, code) => {
    await expect(fieldErrorsOf({ limit })).resolves.toEqual({
      limit: [code],
    });
  });

  it.each([['abc'], ['1.5'], ['-1'], [''], [['1', '2']]])(
    'refuses limit %j with is_int (AC-6, E2)',
    async (limit) => {
      const fieldErrors = await fieldErrorsOf({ limit });

      expect(Object.keys(fieldErrors)).toEqual(['limit']);
      expect(fieldErrors.limit).toContain('is_int');
    },
  );

  it.each(['2026-03-16', '0001-01-01', '9999-12-27'])(
    'accepts the cursor of the Monday %s and keeps it as sent (AC-6, AC-7)',
    async (monday) => {
      const cursor = encoded([monday]);

      await expect(validate({ cursor })).resolves.toEqual({ cursor });
    },
  );

  it.each<[string, unknown]>([
    ['empty', ''],
    ['repeated', [encoded(['2026-03-16']), encoded(['2026-03-16'])]],
    ['undecodable', 'garbage!'],
    ['not an array', encoded('2026-03-16')],
    ['two values', encoded(['2026-03-16', '2026-03-09'])],
    ['a number', encoded([20260316])],
    ['no real date', encoded(['2026-02-30'])],
    ['a Tuesday', encoded(['2026-03-17'])],
  ])(
    'refuses a cursor that is %s with invalid_cursor (AC-6, E3)',
    async (_name, cursor) => {
      await expect(fieldErrorsOf({ cursor })).resolves.toEqual({
        cursor: ['invalid_cursor'],
      });
    },
  );

  it('refuses the unknown key workspaceId (AC-6, E4)', async () => {
    await expect(fieldErrorsOf({ workspaceId: '1' })).resolves.toEqual({
      workspaceId: ['whitelist_validation'],
    });
  });
});
