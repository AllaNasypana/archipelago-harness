import { ApiErrorException } from '../../../common/api-error.js';
import { createValidationPipe } from '../../../common/validation-pipe.js';
import { ListGoalProgressEventsQueryDto } from './list-goal-progress-events.query.dto.js';

const metadata = {
  type: 'query',
  metatype: ListGoalProgressEventsQueryDto,
} as const;
const validate = (query: unknown) =>
  createValidationPipe().transform(query, metadata);
const encodeCursor = (values: unknown[]) =>
  Buffer.from(JSON.stringify(values)).toString('base64url');
const ID = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11';
const GOOD_CURSOR = encodeCursor(['2026-03-10T08:09:10.123Z', ID]);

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

/** Codes are compared as a set (plan F6). */
const sameCodes = (actual: string[] | undefined, expected: string[]) => {
  expect(actual).toEqual(expect.arrayContaining(expected));
  expect(actual).toHaveLength(expected.length);
};

describe('ListGoalProgressEventsQueryDto (US-05-04-api AC-1, AC-4)', () => {
  it('accepts no query at all and applies no default in the DTO (AC-1)', async () => {
    const dto = (await validate({})) as ListGoalProgressEventsQueryDto;

    expect(dto).toBeInstanceOf(ListGoalProgressEventsQueryDto);
    expect(dto).toEqual({});
  });

  describe('limit (AC-4)', () => {
    it.each([
      ['1', 1],
      ['100', 100],
      ['007', 7],
    ])('accepts %j as the number %i', async (limit, expected) => {
      const dto = (await validate({ limit })) as { limit: number };

      expect(dto.limit).toBe(expected);
    });

    it('rejects 0 with min', async () => {
      const fieldErrors = await fieldErrorsOf({ limit: '0' });

      expect(Object.keys(fieldErrors)).toEqual(['limit']);
      sameCodes(fieldErrors.limit, ['min']);
    });

    it('rejects 101 with max', async () => {
      sameCodes((await fieldErrorsOf({ limit: '101' })).limit, ['max']);
    });

    it.each(['1.5', 'x', '', '-1', '1e2'])(
      'rejects %j with is_int',
      async (limit) => {
        const fieldErrors = await fieldErrorsOf({ limit });

        expect(Object.keys(fieldErrors)).toEqual(['limit']);
        expect(fieldErrors.limit).toContain('is_int');
      },
    );
  });

  describe('cursor (AC-4)', () => {
    it('accepts a valid cursor and keeps it as a string', async () => {
      const dto = (await validate({ cursor: GOOD_CURSOR })) as {
        cursor: string;
      };

      expect(dto.cursor).toBe(GOOD_CURSOR);
    });

    it.each([
      ['!'],
      [''],
      [Buffer.from('{').toString('base64url')],
      [encodeCursor(['2026-03-10T08:09:10.123Z'])],
      [encodeCursor(['2026-03-10', ID])],
      [encodeCursor(['2026-03-10T08:09:10.123Z', 'not-a-uuid'])],
    ])('rejects %j with invalid_cursor', async (cursor) => {
      const fieldErrors = await fieldErrorsOf({ cursor });

      expect(Object.keys(fieldErrors)).toEqual(['cursor']);
      sameCodes(fieldErrors.cursor, ['invalid_cursor']);
    });
  });

  it.each(['workspaceId', 'offset', 'order'])(
    'rejects the unknown parameter %s with whitelist_validation (AC-4)',
    async (key) => {
      const fieldErrors = await fieldErrorsOf({ [key]: '1' });

      sameCodes(fieldErrors[key], ['whitelist_validation']);
    },
  );
});
