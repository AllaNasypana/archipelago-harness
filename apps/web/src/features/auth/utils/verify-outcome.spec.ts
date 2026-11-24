import { verifyOutcome } from './verify-outcome';

describe('verifyOutcome', () => {
  it('maps 204 to verified (AC-4)', () => {
    expect(verifyOutcome(204, null)).toBe('verified');
  });

  it.each([
    ['verification_link_expired', 'expired'],
    ['verification_link_invalid', 'invalid'],
  ])('maps 422 %s to %s (AC-5)', (code, outcome) => {
    expect(verifyOutcome(422, { code })).toBe(outcome);
  });

  it.each([
    ['422 with an unknown code', 422, { code: 'something_else' }],
    ['422 with no body', 422, null],
    ['422 with a non-string code', 422, { code: 42 }],
    ['422 with an array body', 422, []],
    ['400 validation_failed', 400, { code: 'validation_failed' }],
    ['403 origin_not_allowed', 403, { code: 'origin_not_allowed' }],
    ['500 unexpected', 500, { code: 'unexpected' }],
    ['200', 200, {}],
    ['401 session_expired', 401, { code: 'session_expired' }],
    ['a non-422 status carrying an expired code', 500, { code: 'verification_link_expired' }],
    ['a non-422 status carrying an invalid code', 400, { code: 'verification_link_invalid' }],
  ])('maps %s to server_error (AC-6)', (_name, status, body) => {
    expect(verifyOutcome(status, body)).toBe('server_error');
  });
});
