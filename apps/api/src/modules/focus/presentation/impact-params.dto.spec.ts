import { ApiErrorException } from '../../../common/api-error.js';
import { createValidationPipe } from '../../../common/validation-pipe.js';
import {
  ImpactGoalParamsDto,
  ImpactProjectParamsDto,
} from './impact-params.dto.js';

const V4 = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11';
const validate = (
  metatype: typeof ImpactProjectParamsDto | typeof ImpactGoalParamsDto,
  params: unknown,
) => createValidationPipe().transform(params, { type: 'param', metatype });

async function responseOf(
  metatype: typeof ImpactProjectParamsDto | typeof ImpactGoalParamsDto,
  params: unknown,
) {
  const error: unknown = await validate(metatype, params).then(
    () => undefined,
    (caught: unknown) => caught,
  );
  expect(error).toBeInstanceOf(ApiErrorException);
  return (error as ApiErrorException).getResponse() as {
    code: string;
    fieldErrors: Record<string, string[]>;
  };
}

describe.each([
  ['projectId', ImpactProjectParamsDto],
  ['goalId', ImpactGoalParamsDto],
] as const)('%s of the impact params DTO (US-06-21-api AC-5)', (field, DTO) => {
  it.each([
    ['not a UUID', 'abc'],
    ['35 characters', V4.slice(0, -1)],
    ['a non-hex character', V4.replace('0b1d', '0g1d')],
    ['empty', ''],
  ])('rejects %s with exactly one is_uuid error (AC-5)', async (_name, id) => {
    const response = await responseOf(DTO, { [field]: id });

    expect(response.code).toBe('validation_failed');
    expect(response.fieldErrors).toEqual({ [field]: ['is_uuid'] });
  });

  it('rejects a missing ID (AC-5)', async () => {
    const response = await responseOf(DTO, {});

    expect(response.fieldErrors).toEqual({ [field]: ['is_uuid'] });
  });

  it.each([
    ['v4', V4],
    ['nil', '00000000-0000-0000-0000-000000000000'],
  ])(
    'accepts a %s UUID unchanged and still rejects a malformed one (AC-5)',
    async (_name, id) => {
      const dto = (await validate(DTO, { [field]: id })) as Record<
        string,
        unknown
      >;

      expect(dto).toBeInstanceOf(DTO);
      expect(dto[field]).toBe(id);
      await expect(validate(DTO, { [field]: 'abc' })).rejects.toBeInstanceOf(
        ApiErrorException,
      );
    },
  );
});
