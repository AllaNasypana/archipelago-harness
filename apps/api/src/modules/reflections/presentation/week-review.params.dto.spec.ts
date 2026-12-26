import { ApiErrorException } from '../../../common/api-error.js';
import { createValidationPipe } from '../../../common/validation-pipe.js';
import { WeekReviewParamsDto } from './week-review.params.dto.js';

const metadata = { type: 'param', metatype: WeekReviewParamsDto } as const;
const validate = (week: string) =>
  createValidationPipe().transform({ week }, metadata);

async function refusalOf(week: string): Promise<unknown> {
  const error: unknown = await validate(week).then(
    () => undefined,
    (caught: unknown) => caught,
  );
  expect(error).toBeInstanceOf(ApiErrorException);
  return (error as ApiErrorException).getResponse();
}

describe('WeekReviewParamsDto (US-08-02-api AC-4)', () => {
  it.each(['2026-03-16', '0001-01-01', '9999-12-20'])(
    'accepts the Monday %s and keeps it as sent (AC-4)',
    async (week) => {
      await expect(validate(week)).resolves.toEqual({ week });
    },
  );

  it.each(['2026-02-30', '2026-3-16', 'tomorrow', '9999-12-27'])(
    'refuses %j with calendar_date alone (AC-4, E1)',
    async (week) => {
      await expect(refusalOf(week)).resolves.toEqual({
        code: 'validation_failed',
        fieldErrors: { week: ['calendar_date'] },
      });
    },
  );

  it.each([
    ['a Tuesday', '2026-03-17'],
    ['a Sunday', '2026-03-22'],
  ])('refuses %s with monday alone (AC-4, E2)', async (_name, week) => {
    await expect(refusalOf(week)).resolves.toEqual({
      code: 'validation_failed',
      fieldErrors: { week: ['monday'] },
    });
  });
});
