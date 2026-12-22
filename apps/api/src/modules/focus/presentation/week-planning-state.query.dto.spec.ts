import { deadlineVectors } from '@archipelago/shared/validation-vectors';
import { ApiErrorException } from '../../../common/api-error.js';
import { createValidationPipe } from '../../../common/validation-pipe.js';
import { WeekPlanningStateQueryDto } from './week-planning-state.query.dto.js';

const metadata = {
  type: 'query',
  metatype: WeekPlanningStateQueryDto,
} as const;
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

describe('WeekPlanningStateQueryDto week (AC-2, ADR-004 reject vectors reused, D-06-06)', () => {
  it.each(['0001-01-01', '9999-12-20', '2026-03-16'])(
    'accepts the Monday %s (AC-2)',
    async (value) => {
      const dto = (await validate({
        week: value,
      })) as WeekPlanningStateQueryDto;

      expect(dto).toBeInstanceOf(WeekPlanningStateQueryDto);
      expect(dto.week).toBe(value);
    },
  );

  it.each(deadlineVectors.reject)(
    'rejects $note with calendar_date alone (AC-2)',
    async ({ value }) => {
      expect(await fieldErrorsOf({ week: value })).toEqual({
        week: ['calendar_date'],
      });
    },
  );

  it.each(['9999-12-27', '9999-12-21', '9999-12-31', '0000-01-01'])(
    'rejects %s, past the bound or below year 1, with calendar_date alone (AC-2)',
    async (value) => {
      expect(await fieldErrorsOf({ week: value })).toEqual({
        week: ['calendar_date'],
      });
    },
  );

  it.each([
    ['missing', {}],
    ['undefined', { week: undefined }],
    ['an array', { week: ['2026-03-16', '2026-03-23'] }],
    ['a number', { week: 20260316 }],
  ])('rejects %s with calendar_date alone (AC-2)', async (_name, query) => {
    expect(await fieldErrorsOf(query)).toEqual({ week: ['calendar_date'] });
  });

  it.each(['2026-03-17', '2026-03-22', '9999-12-19'])(
    'rejects the non-Monday %s with monday alone (AC-2)',
    async (value) => {
      expect(await fieldErrorsOf({ week: value })).toEqual({
        week: ['monday'],
      });
    },
  );

  it('rejects an unknown parameter beside a Monday as whitelist_validation alone (AC-2)', async () => {
    expect(
      await fieldErrorsOf({ week: '2026-03-16', workspaceId: 'ws-1' }),
    ).toEqual({ workspaceId: ['whitelist_validation'] });
  });
});
