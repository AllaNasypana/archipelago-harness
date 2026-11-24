import { bffErrorCode } from './bff-error-code';

describe('bffErrorCode', () => {
  it('reads the code of an error body', () => {
    expect(bffErrorCode({ code: 'session_expired' })).toBe('session_expired');
  });

  it.each([null, undefined, 'text', 42, {}])('is undefined for %j', (body) => {
    expect(bffErrorCode(body)).toBeUndefined();
  });
});
