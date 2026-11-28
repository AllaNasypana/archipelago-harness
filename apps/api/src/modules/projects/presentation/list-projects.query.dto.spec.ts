import { ApiErrorException } from '../../../common/api-error.js';
import { createValidationPipe } from '../../../common/validation-pipe.js';
import { ListProjectsQueryDto } from './list-projects.query.dto.js';

const metadata = { type: 'query', metatype: ListProjectsQueryDto } as const;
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

/** Codes are compared as a set (plan F6). */
const sameCodes = (actual: string[] | undefined, expected: string[]) => {
  expect(actual).toEqual(expect.arrayContaining(expected));
  expect(actual).toHaveLength(expected.length);
};

describe('ListProjectsQueryDto (AC-2, AC-6)', () => {
  it('accepts no query at all (AC-1)', async () => {
    const dto = (await validate({})) as ListProjectsQueryDto;

    expect(dto).toBeInstanceOf(ListProjectsQueryDto);
    expect(dto.status).toBeUndefined();
    expect(dto.limit).toBeUndefined();
    expect(dto.cursor).toBeUndefined();
  });

  describe('status (AC-2)', () => {
    it.each(['active', 'archived', 'all'])('accepts %s', async (status) => {
      const dto = (await validate({ status })) as ListProjectsQueryDto;

      expect(dto.status).toBe(status);
    });

    it.each([
      ['foo'],
      ['Active'],
      ['ALL'],
      [' active'],
      [''],
      [['active', 'all']],
    ])('rejects %j with is_in', async (status) => {
      const fieldErrors = await fieldErrorsOf({ status });

      expect(Object.keys(fieldErrors)).toEqual(['status']);
      sameCodes(fieldErrors.status, ['is_in']);
    });
  });

  describe('limit (AC-6)', () => {
    it.each([
      ['1', 1],
      ['100', 100],
      ['007', 7],
    ])('accepts %j as the number %i', async (limit, expected) => {
      const dto = (await validate({ limit })) as ListProjectsQueryDto;

      expect(dto.limit).toBe(expected);
    });

    it('rejects 0 with min', async () => {
      const fieldErrors = await fieldErrorsOf({ limit: '0' });

      expect(Object.keys(fieldErrors)).toEqual(['limit']);
      sameCodes(fieldErrors.limit, ['min']);
    });

    it('rejects 101 with max', async () => {
      const fieldErrors = await fieldErrorsOf({ limit: '101' });

      sameCodes(fieldErrors.limit, ['max']);
    });

    it.each([['2.5'], ['abc'], ['0x10'], ['1e1'], [''], ['-1'], [' 5']])(
      'rejects %j with is_int (and min/max)',
      async (limit) => {
        const fieldErrors = await fieldErrorsOf({ limit });

        expect(Object.keys(fieldErrors)).toEqual(['limit']);
        expect(fieldErrors.limit).toContain('is_int');
      },
    );

    it.each(['2.5', 'abc', '0x10', '1e1', ''])(
      'reports exactly is_int, min and max for %j',
      async (limit) => {
        const fieldErrors = await fieldErrorsOf({ limit });

        sameCodes(fieldErrors.limit, ['is_int', 'min', 'max']);
      },
    );
  });

  describe('cursor (AC-6)', () => {
    it('accepts a valid cursor and keeps it as a string', async () => {
      const cursor = encodeCursor([2, "Здоров'я", ID]);

      const dto = (await validate({ cursor })) as ListProjectsQueryDto;

      expect(dto.cursor).toBe(cursor);
    });

    it.each([
      [''],
      ['garbage!'],
      [Buffer.from('{').toString('base64url')],
      [encodeCursor([1, 'a'])],
      [encodeCursor([4, 'a', ID])],
      [encodeCursor([1, 'a\u0000', ID])],
      [encodeCursor([1, 'a', 'not-a-uuid'])],
      [['a', 'b']],
    ])('rejects %j with invalid_cursor', async (cursor) => {
      const fieldErrors = await fieldErrorsOf({ cursor });

      expect(Object.keys(fieldErrors)).toEqual(['cursor']);
      sameCodes(fieldErrors.cursor, ['invalid_cursor']);
    });
  });

  describe('unknown keys (AC-6)', () => {
    it.each(['workspaceId', 'offset', 'page', 'q'])(
      'rejects %s with whitelist_validation',
      async (key) => {
        const fieldErrors = await fieldErrorsOf({ [key]: '1' });

        sameCodes(fieldErrors[key], ['whitelist_validation']);
      },
    );
  });
});
