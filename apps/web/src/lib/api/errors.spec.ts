// @vitest-environment node
import {
  apiFailure,
  bffErrorResponse,
  sessionExpiredFailure,
  sessionMissingFailure,
  unexpectedFailure,
} from './errors';

const options = {
  expected: [
    [401, 'invalid_credentials'],
    [429, 'rate_limited'],
  ] as [number, string][],
  fields: ['email', 'password'],
};
const json = (body: unknown, status: number, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers });

describe('apiFailure', () => {
  it('passes a 400 validation_failed with known fields through (AC-6)', async () => {
    const response = json(
      { code: 'validation_failed', fieldErrors: { email: ['max_length'] } },
      400,
    );

    expect(await apiFailure(response, options)).toEqual({
      ok: false,
      status: 400,
      error: { code: 'validation_failed', fieldErrors: { email: ['max_length'] } },
    });
  });

  it.each([
    ['a 400 without fieldErrors', json({ code: 'validation_failed' }, 400)],
    [
      'a 400 with an unknown field key',
      json({ code: 'validation_failed', fieldErrors: { foo: ['x'] } }, 400),
    ],
    [
      'a 400 with non-array values',
      json({ code: 'validation_failed', fieldErrors: { email: 'x' } }, 400),
    ],
    ['a 401 with another code', json({ code: 'session_invalid' }, 401)],
    ['a 403', json({ code: 'forbidden' }, 403)],
    ['a 500', json({ code: 'internal' }, 500)],
    ['a 503', json({}, 503)],
    ['a non-JSON body', new Response('<html>', { status: 502 })],
  ])('maps %s to the unexpected 500 (AC-6)', async (_name, response) => {
    expect(await apiFailure(response, options)).toEqual(unexpectedFailure);
  });

  it('maps 401 invalid_credentials (AC-3)', async () => {
    expect(await apiFailure(json({ code: 'invalid_credentials' }, 401), options)).toEqual({
      ok: false,
      status: 401,
      error: { code: 'invalid_credentials' },
    });
  });

  it('copies Retry-After verbatim for a 429 (AC-4)', async () => {
    const response = json({ code: 'rate_limited' }, 429, { 'Retry-After': '30' });

    expect(await apiFailure(response, options)).toEqual({
      ok: false,
      status: 429,
      error: { code: 'rate_limited' },
      retryAfter: '30',
    });
  });

  it('has no retryAfter for a 429 without the header (AC-4)', async () => {
    const failure = await apiFailure(json({ code: 'rate_limited' }, 429), options);

    expect(failure).toEqual({ ok: false, status: 429, error: { code: 'rate_limited' } });
    expect('retryAfter' in failure).toBe(false);
  });
});

describe('bffErrorResponse', () => {
  it('answers with the status and the BffError body, and no Retry-After by default (AC-3)', async () => {
    const response = bffErrorResponse({
      ok: false,
      status: 401,
      error: { code: 'invalid_credentials' },
    });

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'invalid_credentials' });
    expect(response.headers.get('retry-after')).toBeNull();
  });

  it('sets Retry-After only when the failure carries one (AC-4)', () => {
    const response = bffErrorResponse({
      ok: false,
      status: 429,
      error: { code: 'rate_limited' },
      retryAfter: '30',
    });

    expect(response.headers.get('retry-after')).toBe('30');
  });
});

describe('session failures (AC-6)', () => {
  it('maps a missing session cookie to 401 session_missing', () => {
    expect(sessionMissingFailure).toEqual({
      ok: false,
      status: 401,
      error: { code: 'session_missing' },
    });
  });

  it('maps a lapsed or deleted session row to 401 session_expired', () => {
    expect(sessionExpiredFailure).toEqual({
      ok: false,
      status: 401,
      error: { code: 'session_expired' },
    });
  });
});
