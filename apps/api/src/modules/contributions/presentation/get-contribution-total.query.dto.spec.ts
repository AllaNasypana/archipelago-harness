import {
  dateRangeVectors,
  deadlineVectors,
} from '@archipelago/shared/validation-vectors';
import { ApiErrorException } from '../../../common/api-error.js';
import { createValidationPipe } from '../../../common/validation-pipe.js';
import { GetContributionTotalQueryDto } from './get-contribution-total.query.dto.js';

const metadata = {
  type: 'query',
  metatype: GetContributionTotalQueryDto,
} as const;
const validate = (query: unknown) =>
  createValidationPipe().transform(query, metadata);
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

const sameCodes = (actual: string[] | undefined, expected: string[]) => {
  expect(actual).toEqual(expect.arrayContaining(expected));
  expect(actual).toHaveLength(expected.length);
};

const queryOf = (pair: { from: string | null; to: string | null }) => ({
  ...(pair.from === null ? {} : { from: pair.from }),
  ...(pair.to === null ? {} : { to: pair.to }),
});

describe('GetContributionTotalQueryDto (US-04-06-api AC-2, AC-5)', () => {
  it('accepts no query and every parameter at once, values as sent (AC-5)', async () => {
    const empty = await validate({});
    expect(empty).toBeInstanceOf(GetContributionTotalQueryDto);
    expect(empty).toEqual({});

    const query = {
      from: '2026-03-01',
      to: '2026-03-31',
      projectId: ID,
      goalId: ID,
      excludeId: ID,
    };

    expect(await validate(query)).toEqual(query);
  });

  describe('the range pair, shared dateRangeVectors (AC-5, ADR-004)', () => {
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

  describe.each(['from', 'to'] as const)('%s format (AC-5)', (key) => {
    it.each(deadlineVectors.reject)(
      'rejects $note with calendar_date only',
      async ({ value }) => {
        const fieldErrors = await fieldErrorsOf({ [key]: value });

        expect(Object.keys(fieldErrors)).toEqual([key]);
        sameCodes(fieldErrors[key], ['calendar_date']);
      },
    );
  });

  describe.each(['projectId', 'goalId', 'excludeId'] as const)(
    '%s (AC-2, AC-5)',
    (key) => {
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
    },
  );

  describe('unknown keys (AC-5)', () => {
    it.each(['limit', 'cursor', 'workspaceId', 'offset'])(
      'rejects %s with whitelist_validation',
      async (key) => {
        const fieldErrors = await fieldErrorsOf({ [key]: '1' });

        sameCodes(fieldErrors[key], ['whitelist_validation']);
      },
    );
  });
});
