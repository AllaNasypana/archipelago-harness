import { deadlineVectors } from '@archipelago/shared/validation-vectors';
import { ApiErrorException } from '../../../common/api-error.js';
import { createValidationPipe } from '../../../common/validation-pipe.js';
import { WeekOfQueryDto } from './week-of.query.dto.js';

const MAX = '9999-12-26';
const metadata = { type: 'query', metatype: WeekOfQueryDto } as const;
const validate = (query: unknown) =>
  createValidationPipe().transform(query, metadata);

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

describe('WeekOfQueryDto date (AC-2, AC-3, ADR-004 vectors reused, no mirror, C3)', () => {
  const inRange = deadlineVectors.accept.filter(({ value }) => value <= MAX);
  const aboveMax = deadlineVectors.accept.filter(({ value }) => value > MAX);

  it.each(inRange)('accepts $note (AC-3)', async ({ value }) => {
    const dto = (await validate({ date: value })) as WeekOfQueryDto;

    expect(dto).toBeInstanceOf(WeekOfQueryDto);
    expect(dto.date).toBe(value);
  });

  it.each(aboveMax)(
    'rejects $value of the Deadline vectors, past the last week that fits (AC-3)',
    async ({ value }) => {
      expect(await fieldErrorsOf({ date: value })).toEqual({
        date: ['calendar_date'],
      });
    },
  );

  it.each(deadlineVectors.reject)(
    'rejects $note with calendar_date (AC-3)',
    async ({ value }) => {
      expect(await fieldErrorsOf({ date: value })).toEqual({
        date: ['calendar_date'],
      });
    },
  );

  it.each(['9999-12-26', '0001-01-01'])(
    'accepts the edge %s (AC-2, AC-3)',
    async (value) => {
      await expect(validate({ date: value })).resolves.toMatchObject({
        date: value,
      });
    },
  );

  it.each(['9999-12-27', '9999-12-31', '0000-01-01'])(
    'rejects the edge %s with calendar_date (AC-3)',
    async (value) => {
      expect(await fieldErrorsOf({ date: value })).toEqual({
        date: ['calendar_date'],
      });
    },
  );

  it.each([
    ['missing', {}],
    ['undefined', { date: undefined }],
    ['an array', { date: ['2026-03-16', '2026-03-17'] }],
    ['a number', { date: 20260316 }],
  ])('rejects %s with calendar_date (AC-3)', async (_name, query) => {
    expect(await fieldErrorsOf(query)).toEqual({ date: ['calendar_date'] });
  });

  it('rejects an unknown parameter as whitelist_validation (AC-3, F2)', async () => {
    expect(
      await fieldErrorsOf({ date: '2026-03-16', timeZone: 'UTC' }),
    ).toEqual({ timeZone: ['whitelist_validation'] });
  });
});
