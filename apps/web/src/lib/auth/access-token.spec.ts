// @vitest-environment node
import { subjectOf } from './access-token';

const b64url = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
const token = (payload: unknown) => `${b64url({ alg: 'none' })}.${b64url(payload)}.signature`;

describe('subjectOf', () => {
  it('returns the sub of a well-formed token without checking the signature (AC-2)', () => {
    expect(subjectOf(token({ sub: '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f' }))).toBe(
      '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f',
    );
  });

  it.each([
    ['no sub', token({})],
    ['a numeric sub', token({ sub: 42 })],
    ['an empty sub', token({ sub: '' })],
    ['two segments', `${b64url({})}.${b64url({ sub: 'x' })}`],
    ['a non-base64 payload', 'a.!!!.c'],
    ['a non-JSON payload', `a.${Buffer.from('not json').toString('base64url')}.c`],
    ['an empty token', ''],
  ])('returns null for %s (AC-2, AC-6)', (_name, value) => {
    expect(subjectOf(value)).toBeNull();
  });
});
