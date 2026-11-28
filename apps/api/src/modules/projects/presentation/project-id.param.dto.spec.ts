import { ApiErrorException } from '../../../common/api-error.js';
import { createValidationPipe } from '../../../common/validation-pipe.js';
import { ProjectIdParamDto } from './project-id.param.dto.js';

const metadata = { type: 'param', metatype: ProjectIdParamDto } as const;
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
const V7 = '018f3c1e-7b2a-7c3d-8e4f-5a6b7c8d9e0f';

describe('ProjectIdParamDto (AC-4)', () => {
  it.each([
    ['not-a-uuid', 'not-a-uuid'],
    ['a UUID missing one character', V4.slice(0, -1)],
    ['a UUID with a non-hex character', V4.replace('0b1d', '0g1d')],
    ['an empty string', ''],
  ])('rejects %s with exactly { id: [is_uuid] } (AC-4)', async (_name, id) => {
    const response = await responseOf({ id });

    expect(response.code).toBe('validation_failed');
    expect(response.fieldErrors).toEqual({ id: ['is_uuid'] });
  });

  it.each([
    ['v4', V4],
    ['v7', V7],
    ['nil', '00000000-0000-0000-0000-000000000000'],
    ['uppercase v7', V7.toUpperCase()],
  ])('accepts a %s UUID and keeps it unchanged (AC-4)', async (_name, id) => {
    const dto = (await validate({ id })) as ProjectIdParamDto;

    expect(dto).toBeInstanceOf(ProjectIdParamDto);
    expect(dto.id).toBe(id);
  });

  it('rejects an extra key with whitelist_validation (AC-4)', async () => {
    const response = await responseOf({ id: V4, extra: 'x' });

    expect(response.fieldErrors['extra']).toEqual(['whitelist_validation']);
  });
});
