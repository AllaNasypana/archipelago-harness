import {
  dateRangeVectors,
  deadlineVectors,
} from '@archipelago/shared/validation-vectors';
import { ApiErrorException } from '../../../common/api-error.js';
import { createValidationPipe } from '../../../common/validation-pipe.js';
import { ListContributionsQueryDto } from './list-contributions.query.dto.js';

const metadata = {
  type: 'query',
  metatype: ListContributionsQueryDto,
} as const;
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

/** A pair as the query carries it: an absent side is not sent. */
const queryOf = (pair: { from: string | null; to: string | null }) => ({
  ...(pair.from === null ? {} : { from: pair.from }),
  ...(pair.to === null ? {} : { to: pair.to }),
});

describe('ListContributionsQueryDto (US-04-05-api AC-3, AC-4)', () => {
  it('accepts no query at all and applies no default in the DTO (AC-3)', async () => {
    const dto = (await validate({})) as ListContributionsQueryDto;

    expect(dto).toBeInstanceOf(ListContributionsQueryDto);
    expect(dto).toEqual({});
  });

  it('accepts every parameter at once and keeps the values as sent (AC-3)', async () => {
    const query = {
      from: '2026-03-01',
      to: '2026-03-31',
      projectId: ID,
      goalId: ID,
      limit: '25',
      cursor: encodeCursor(['2026-03-10', ID]),
    };

    const dto = (await validate(query)) as Record<string, unknown>;

    expect(dto).toEqual({ ...query, limit: 25 });
  });

  describe('the range pair, shared dateRangeVectors (AC-4, ADR-004)', () => {
    it.each(dateRangeVectors.accept)('accepts $note', async ({ value }) => {
      const dto = (await validate(queryOf(value))) as {
        from?: string;
        to?: string;
      };

      expect(dto.from).toBe(value.from ?? undefined);
      expect(dto.to).toBe(value.to ?? undefined);
    });

    it.each(dateRangeVectors.reject)(
      'rejects $note with date_range_order under from and to',
      async ({ value }) => {
        const fieldErrors = await fieldErrorsOf(queryOf(value));

        expect(Object.keys(fieldErrors).sort()).toEqual(['from', 'to']);
        sameCodes(fieldErrors.from, ['date_range_order']);
        sameCodes(fieldErrors.to, ['date_range_order']);
      },
    );
  });

  describe.each(['from', 'to'] as const)('%s format (AC-4)', (key) => {
    it.each(deadlineVectors.accept)('accepts $note', async ({ value }) => {
      const dto = (await validate({ [key]: value })) as Record<string, string>;

      expect(dto[key]).toBe(value);
    });

    it.each(deadlineVectors.reject)(
      'rejects $note with calendar_date only, no pair code',
      async ({ value }) => {
        const fieldErrors = await fieldErrorsOf({ [key]: value });

        expect(Object.keys(fieldErrors)).toEqual([key]);
        sameCodes(fieldErrors[key], ['calendar_date']);
      },
    );

    it('accepts a date after today (AC-3)', async () => {
      const dto = (await validate({ [key]: '9999-12-31' })) as Record<
        string,
        string
      >;

      expect(dto[key]).toBe('9999-12-31');
    });
  });

  it('reports the format code, not the pair code, when the other side is a valid date (AC-4)', async () => {
    const fieldErrors = await fieldErrorsOf({
      from: '2026-02-30',
      to: '2026-01-01',
    });

    expect(Object.keys(fieldErrors)).toEqual(['from']);
    sameCodes(fieldErrors.from, ['calendar_date']);
  });

  it('reports the format code of each malformed side and no pair code (AC-4)', async () => {
    const fieldErrors = await fieldErrorsOf({ from: 'x', to: '٢٠٢٦-01-01' });

    sameCodes(fieldErrors.from, ['calendar_date']);
    sameCodes(fieldErrors.to, ['calendar_date']);
  });

  it.each([['from'], ['to']])('rejects a repeated %s (AC-4)', async (key) => {
    const fieldErrors = await fieldErrorsOf({
      [key]: ['2026-03-01', '2026-03-02'],
    });

    expect(Object.keys(fieldErrors)).toEqual([key]);
  });

  describe.each(['projectId', 'goalId'] as const)('%s (AC-3, AC-4)', (key) => {
    it.each([ID, ID.toUpperCase()])('accepts %s unchanged', async (id) => {
      const dto = (await validate({ [key]: id })) as Record<string, string>;

      expect(dto[key]).toBe(id);
    });

    it.each([['abc'], [ID.slice(0, -1)], [''], [[ID, ID]]])(
      'rejects %j with is_uuid',
      async (value) => {
        const fieldErrors = await fieldErrorsOf({ [key]: value });

        expect(Object.keys(fieldErrors)).toEqual([key]);
        sameCodes(fieldErrors[key], ['is_uuid']);
      },
    );
  });

  describe('limit (AC-1, AC-4)', () => {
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

  describe('cursor (AC-4)', () => {
    it('accepts a valid cursor and keeps it as a string', async () => {
      const cursor = encodeCursor(['2026-03-10', ID]);

      const dto = (await validate({ cursor })) as { cursor: string };

      expect(dto.cursor).toBe(cursor);
    });

    it.each([
      [''],
      ['garbage!'],
      [Buffer.from('{').toString('base64url')],
      [encodeCursor(['2026-03-10'])],
      [encodeCursor(['2026-02-30', ID])],
      [encodeCursor(['2026-03-10', 'not-a-uuid'])],
      [encodeCursor([1, 'a', ID])],
      [['a', 'b']],
    ])('rejects %j with invalid_cursor', async (cursor) => {
      const fieldErrors = await fieldErrorsOf({ cursor });

      expect(Object.keys(fieldErrors)).toEqual(['cursor']);
      sameCodes(fieldErrors.cursor, ['invalid_cursor']);
    });
  });

  describe('unknown keys (AC-4)', () => {
    it.each(['workspaceId', 'offset', 'q', 'view', 'requestId'])(
      'rejects %s with whitelist_validation',
      async (key) => {
        const fieldErrors = await fieldErrorsOf({ [key]: '1' });

        sameCodes(fieldErrors[key], ['whitelist_validation']);
      },
    );
  });
});
