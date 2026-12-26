import { reflectionAnswerVectors } from '@archipelago/shared/validation-vectors';
import { ApiErrorException, type ApiError } from '../../../common/api-error.js';
import { createValidationPipe } from '../../../common/validation-pipe.js';
import { SaveWeekAnswersRequestDto } from './save-week-answers.request.dto.js';

const FIELDS = ['wentWell', 'didNotGoAsPlanned', 'willChangeNextWeek'] as const;
const valid = {
  wentWell: 'a',
  didNotGoAsPlanned: 'b',
  willChangeNextWeek: 'c',
  version: 1,
};
const validate = (body: object) =>
  createValidationPipe().transform(body, {
    type: 'body',
    metatype: SaveWeekAnswersRequestDto,
  });

async function fieldErrorsOf(body: object): Promise<ApiError['fieldErrors']> {
  const error: unknown = await validate(body).then(
    () => undefined,
    (caught: unknown) => caught,
  );
  expect(error).toBeInstanceOf(ApiErrorException);
  const response = (error as ApiErrorException).getResponse() as ApiError;
  expect(response.code).toBe('validation_failed');
  return response.fieldErrors;
}

describe.each(FIELDS)('SaveWeekAnswersRequestDto, %s (AC-4)', (field) => {
  it.each(reflectionAnswerVectors.accept)(
    'accepts and keeps as sent: $note (AC-4)',
    async ({ value, stored }) => {
      await expect(
        validate({ ...valid, [field]: value }),
      ).resolves.toMatchObject({ [field]: stored });
    },
  );

  it.each(reflectionAnswerVectors.reject)(
    'refuses: $note (AC-4, E1, E2)',
    async ({ value }) => {
      const code = value.length > 2000 ? 'max_length' : 'control_characters';

      await expect(
        fieldErrorsOf({ ...valid, [field]: value }),
      ).resolves.toEqual({ [field]: [code] });
    },
  );

  it.each([
    ['missing', undefined],
    ['null', null],
    ['a number', 5],
  ])('refuses an answer that is %s (E3)', async (_name, value) => {
    const errors = await fieldErrorsOf({ ...valid, [field]: value });

    expect(Object.keys(errors ?? {})).toEqual([field]);
    expect(errors?.[field]).toContain('is_string');
  });
});

describe('SaveWeekAnswersRequestDto, version and unknown keys', () => {
  it.each([0, 2147483647])('accepts version %d', async (version) => {
    await expect(validate({ ...valid, version })).resolves.toMatchObject({
      version,
    });
  });

  it.each([
    [-1, 'min'],
    [2147483648, 'max'],
  ])('refuses version %d with %s (E4)', async (version, code) => {
    await expect(fieldErrorsOf({ ...valid, version })).resolves.toEqual({
      version: [code],
    });
  });

  it.each([
    ['missing', undefined],
    ['a fraction', 1.5],
    ['a string', '1'],
  ])('refuses a version that is %s (E5)', async (_name, version) => {
    const errors = await fieldErrorsOf({ ...valid, version });

    expect(Object.keys(errors ?? {})).toEqual(['version']);
    expect(errors?.['version']).toContain('is_int');
  });

  it('refuses an unknown key such as workspaceId (E6)', async () => {
    await expect(
      fieldErrorsOf({ ...valid, workspaceId: 'ws-1' }),
    ).resolves.toEqual({ workspaceId: ['whitelist_validation'] });
  });
});
