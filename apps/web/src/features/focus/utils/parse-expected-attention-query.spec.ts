import { weeklyPlanVectors } from '@archipelago/shared/validation-vectors';
import { parseExpectedAttentionQuery } from './parse-expected-attention-query';

const A = '0f8fad5b-d9cb-469f-a165-70867728950e';
const B = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
const paramsOf = (...goalIds: string[]) => {
  const params = new URLSearchParams();
  for (const id of goalIds) params.append('goalId', id);
  return params;
};
const invalid = { ok: false, error: { code: 'validation_failed' } };
// The count entries of the shared vectors: the repeated-Goal entries are the api's to refuse.
const distinct = ({ value }: { value: string[] }) => new Set(value).size === value.length;
const idsOf = (count: number) => Array.from({ length: count }, (_, index) => `g-${index}`);

describe('parseExpectedAttentionQuery (US-06-05-web AC-7)', () => {
  it('accepts one goalId, kept as an array (AC-7)', () => {
    expect(parseExpectedAttentionQuery(paramsOf(A))).toEqual({ ok: true, goalIds: [A] });
  });

  it.each(weeklyPlanVectors.goals.accept.filter(distinct).map(({ value }) => value.length))(
    'accepts %i goalIds in the order they were sent (AC-3)',
    (count) => {
      const ids = idsOf(count).reverse();

      expect(parseExpectedAttentionQuery(paramsOf(...ids))).toEqual({ ok: true, goalIds: ids });
    },
  );

  it('keeps a repeated value and an ID of any shape: the api decides (AC-7)', () => {
    expect(parseExpectedAttentionQuery(paramsOf(A, A, 'not-a-uuid'))).toEqual({
      ok: true,
      goalIds: [A, A, 'not-a-uuid'],
    });
  });

  it('ignores every other key (AC-7)', () => {
    const params = paramsOf(A, B);
    params.set('limit', '3');
    params.set('week', '2026-11-23');

    expect(parseExpectedAttentionQuery(params)).toEqual({ ok: true, goalIds: [A, B] });
  });

  it.each<[string, URLSearchParams]>([
    ['no goalId', new URLSearchParams()],
    ['only other keys', new URLSearchParams('week=2026-11-23')],
    ...weeklyPlanVectors.goals.reject
      .filter(distinct)
      .filter(({ value }) => value.length > 0)
      .map(({ value }): [string, URLSearchParams] => [
        `${value.length} goalIds`,
        paramsOf(...idsOf(value.length)),
      ]),
  ])('refuses %s with validation_failed and no field errors (AC-3)', (_name, params) => {
    const result = parseExpectedAttentionQuery(params);

    expect(result).toEqual(invalid);
    expect(result).not.toHaveProperty('error.fieldErrors');
  });
});
