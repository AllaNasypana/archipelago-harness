import { ApiErrorException } from '../../../common/api-error.js';
import { createValidationPipe } from '../../../common/validation-pipe.js';
import { GoalIdParamDto } from './goal-id.param.dto.js';

const metadata = { type: 'param', metatype: GoalIdParamDto } as const;
const validate = (params: unknown) =>
  createValidationPipe().transform(params, metadata);

async function responseOf(params: unknown) {
  const error: unknown = await validate(params).then(
    () => undefined,
    (caught: unknown) => caught,
  );
  expect(error).toBeInstanceOf(ApiErrorException);
  return (error as ApiErrorException).getResponse() as {
    code: string;
    fieldErrors: Record<string, string[]>;
  };
}

const V4 = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11';

describe('GoalIdParamDto (AC-4)', () => {
  it.each([
    ['not-a-uuid', 'abc'],
    ['a 35-character string', V4.slice(0, -1)],
    ['a non-hex character', V4.replace('0b1d', '0g1d')],
    ['an empty string', ''],
  ])('rejects %s with exactly { id: [is_uuid] } (AC-4)', async (_n, id) => {
    const response = await responseOf({ id });

    expect(response.code).toBe('validation_failed');
    expect(response.fieldErrors).toEqual({ id: ['is_uuid'] });
  });

  it.each([
    ['v4', V4],
    ['nil', '00000000-0000-0000-0000-000000000000'],
  ])('accepts a %s UUID and keeps it unchanged (AC-4)', async (_n, id) => {
    const dto = (await validate({ id })) as GoalIdParamDto;

    expect(dto).toBeInstanceOf(GoalIdParamDto);
    expect(dto.id).toBe(id);
  });
});
