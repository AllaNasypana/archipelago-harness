import { ApiErrorException } from '../../../common/api-error.js';
import { createValidationPipe } from '../../../common/validation-pipe.js';
import { ListGoalsQueryDto } from './list-goals.query.dto.js';

const metadata = { type: 'query', metatype: ListGoalsQueryDto } as const;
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

describe('ListGoalsQueryDto (AC-1, AC-2, AC-6)', () => {
  it('accepts no query at all and applies no default in the DTO (AC-1)', async () => {
    const dto = (await validate({})) as ListGoalsQueryDto;

    expect(dto).toBeInstanceOf(ListGoalsQueryDto);
    expect(dto).toEqual({});
  });

  describe.each([
    ['view', ['active', 'archived', 'all'], ['deleted', 'Active', ' all', '']],
    ['status', ['active', 'completed'], ['archived', 'Completed', '']],
    ['priority', ['P1', 'P2', 'P3'], ['1', 'P4', 'p1', 'P0', '']],
  ] as const)('%s (AC-1, AC-2, AC-6)', (key, valid, invalid) => {
    it.each(valid)('accepts %s', async (value) => {
      const dto = (await validate({ [key]: value })) as Record<string, unknown>;

      expect(dto[key]).toBe(value);
    });

    it.each(invalid)('rejects %j with is_in', async (value) => {
      const fieldErrors = await fieldErrorsOf({ [key]: value });

      expect(Object.keys(fieldErrors)).toEqual([key]);
      sameCodes(fieldErrors[key], ['is_in']);
    });

    it('rejects a repeated key with is_in', async () => {
      const fieldErrors = await fieldErrorsOf({ [key]: [valid[0], valid[1]] });

      expect(Object.keys(fieldErrors)).toEqual([key]);
      sameCodes(fieldErrors[key], ['is_in']);
    });
  });

  describe('projectId (AC-2, AC-6)', () => {
    it.each([ID, ID.toUpperCase()])('accepts %s unchanged', async (id) => {
      const dto = (await validate({ projectId: id })) as ListGoalsQueryDto;

      expect((dto as unknown as { projectId: string }).projectId).toBe(id);
    });

    it.each([['abc'], [ID.slice(0, -1)], [''], [[ID, ID]]])(
      'rejects %j with is_uuid',
      async (projectId) => {
        const fieldErrors = await fieldErrorsOf({ projectId });

        expect(Object.keys(fieldErrors)).toEqual(['projectId']);
        sameCodes(fieldErrors.projectId, ['is_uuid']);
      },
    );
  });

  describe('limit (AC-3, AC-6)', () => {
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

    it.each(['1.5', '1e2', '0x10', 'abc', '', '-1', ' 5'])(
      'rejects %j with is_int',
      async (limit) => {
        const fieldErrors = await fieldErrorsOf({ limit });

        expect(Object.keys(fieldErrors)).toEqual(['limit']);
        expect(fieldErrors.limit).toContain('is_int');
      },
    );
  });

  describe('cursor (AC-3, AC-6)', () => {
    it('accepts a valid cursor and keeps it as a string', async () => {
      const cursor = encodeCursor([2, "Здоров'я", ID]);

      const dto = (await validate({ cursor })) as { cursor: string };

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
    it.each(['workspaceId', 'offset', 'q', 'name_key'])(
      'rejects %s with whitelist_validation',
      async (key) => {
        const fieldErrors = await fieldErrorsOf({ [key]: '1' });

        sameCodes(fieldErrors[key], ['whitelist_validation']);
      },
    );
  });
});
