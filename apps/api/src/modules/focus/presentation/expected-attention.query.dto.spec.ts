import { ApiErrorException } from '../../../common/api-error.js';
import { createValidationPipe } from '../../../common/validation-pipe.js';
import { ExpectedAttentionQueryDto } from './expected-attention.query.dto.js';

const metadata = {
  type: 'query',
  metatype: ExpectedAttentionQueryDto,
} as const;
const validate = (query: unknown) =>
  createValidationPipe().transform(query, metadata);
const ID = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11';
const ids = (count: number) =>
  Array.from(
    { length: count },
    (_, index) => `0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a${String(1000 + index)}`,
  );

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

describe('ExpectedAttentionQueryDto (US-06-05-api AC-4)', () => {
  it('reads one UUID, which a query sends as a lone string, as a one-item array (AC-4)', async () => {
    const dto = (await validate({ goalId: ID })) as ExpectedAttentionQueryDto;

    expect(dto).toBeInstanceOf(ExpectedAttentionQueryDto);
    expect(dto.goalId).toEqual([ID]);
  });

  it('lower-cases a lone upper-case UUID (AC-4)', async () => {
    const dto = (await validate({
      goalId: ID.toUpperCase(),
    })) as ExpectedAttentionQueryDto;

    expect(dto.goalId).toEqual([ID]);
  });

  it.each([2, 5, 100])(
    'accepts %i distinct UUIDs and keeps their order (AC-4)',
    async (count) => {
      const goalId = ids(count).reverse();

      const dto = (await validate({ goalId })) as ExpectedAttentionQueryDto;

      expect(dto.goalId).toEqual(goalId);
    },
  );

  it('lower-cases the UUIDs of an array (AC-4)', async () => {
    const dto = (await validate({
      goalId: ids(2).map((id) => id.toUpperCase()),
    })) as ExpectedAttentionQueryDto;

    expect(dto.goalId).toEqual(ids(2));
  });

  it('refuses a repeated UUID in another letter case with array_unique (AC-4)', async () => {
    const fieldErrors = await fieldErrorsOf({
      goalId: [ID, ID.toUpperCase()],
    });

    expect(Object.keys(fieldErrors)).toEqual(['goalId']);
    expect(fieldErrors['goalId']).toContain('array_unique');
  });

  it.each([
    ['no goalId key', {}, 'is_array'],
    ['an empty list', { goalId: [] }, 'array_min_size'],
    ['101 UUIDs', { goalId: ids(101) }, 'array_max_size'],
    ['a repeated UUID', { goalId: [ID, ID] }, 'array_unique'],
    ['a malformed UUID', { goalId: 'not-a-uuid' }, 'is_uuid'],
    ['a malformed UUID among valid ones', { goalId: [ID, 'x'] }, 'is_uuid'],
    ['a non-string item', { goalId: [ID, 7] }, 'is_uuid'],
    ['an object value', { goalId: { a: ID } }, 'is_array'],
  ])('refuses %s on `goalId` with %s (AC-4)', async (_name, query, code) => {
    const fieldErrors = await fieldErrorsOf(query);

    expect(Object.keys(fieldErrors)).toEqual(['goalId']);
    expect(fieldErrors['goalId']).toContain(code);
  });

  it('refuses a key that is not `goalId` (AC-4)', async () => {
    const fieldErrors = await fieldErrorsOf({ goalId: ID, week: '2026-03-16' });

    expect(Object.keys(fieldErrors)).toEqual(['week']);
  });
});
