import { parseExpectedAttentionQuery } from './parse-expected-attention-query';

const A = '0f8fad5b-d9cb-469f-a165-70867728950e';
const B = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
const paramsOf = (...goalIds: string[]) => {
  const params = new URLSearchParams();
  for (const id of goalIds) params.append('goalId', id);
  return params;
};
const invalid = { ok: false, error: { code: 'validation_failed' } };

describe('parseExpectedAttentionQuery (US-06-05-web AC-7)', () => {
  it('accepts one goalId, kept as an array (AC-7)', () => {
    expect(parseExpectedAttentionQuery(paramsOf(A))).toEqual({ ok: true, goalIds: [A] });
  });

  it('accepts five goalIds in the order they were sent (AC-7)', () => {
    const ids = ['g-5', 'g-4', 'g-3', 'g-2', 'g-1'];

    expect(parseExpectedAttentionQuery(paramsOf(...ids))).toEqual({ ok: true, goalIds: ids });
  });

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

  it.each([
    ['no goalId', new URLSearchParams()],
    ['only other keys', new URLSearchParams('week=2026-11-23')],
    ['six goalIds', paramsOf('1', '2', '3', '4', '5', '6')],
  ])('refuses %s with validation_failed and no field errors (AC-7)', (_name, params) => {
    const result = parseExpectedAttentionQuery(params);

    expect(result).toEqual(invalid);
    expect(result).not.toHaveProperty('error.fieldErrors');
  });
});
