import { ApiErrorException } from '../../../common/api-error.js';
import { createValidationPipe } from '../../../common/validation-pipe.js';
import { WeeklyPlanParamsDto } from './weekly-plan.params.dto.js';

const metadata = { type: 'param', metatype: WeeklyPlanParamsDto } as const;
const validate = (params: unknown) =>
  createValidationPipe().transform(params, metadata);

async function fieldErrorsOf(
  params: unknown,
): Promise<Record<string, string[]>> {
  const error: unknown = await validate(params).then(
    () => undefined,
    (caught: unknown) => caught,
  );
  expect(error).toBeInstanceOf(ApiErrorException);
  const response = (error as ApiErrorException).getResponse() as {
    code: string;
    fieldErrors?: Record<string, string[]>;
  };
  expect(response.code).toBe('validation_failed');
  return response.fieldErrors ?? {};
}

describe('WeeklyPlanParamsDto week (US-06-02-api AC-6)', () => {
  it.each(['2026-03-16', '0001-01-01', '9999-12-20'])(
    'accepts the Monday %s (AC-6)',
    async (value) => {
      const dto = (await validate({ week: value })) as WeeklyPlanParamsDto;

      expect(dto).toBeInstanceOf(WeeklyPlanParamsDto);
      expect(dto.week).toBe(value);
    },
  );

  it('rejects a date that is not a Monday with monday alone (AC-6)', async () => {
    expect(await fieldErrorsOf({ week: '2026-03-17' })).toEqual({
      week: ['monday'],
    });
  });

  it.each(['2026-3-16', '9999-12-27', '2026-02-30', 'tomorrow'])(
    'rejects %s with calendar_date alone (AC-6)',
    async (value) => {
      expect(await fieldErrorsOf({ week: value })).toEqual({
        week: ['calendar_date'],
      });
    },
  );
});
