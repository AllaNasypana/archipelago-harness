import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createE2eApp } from './support/e2e-app.js';
import {
  FakeGoogleIdentityProvider,
  GOOGLE_CODE,
  GOOGLE_CODE_VERIFIER,
  GOOGLE_NONCE,
} from './support/fake-google-identity-provider.js';
import { cleanIdentity, closeIdentityDb } from './support/identity-fixtures.js';
import { rowCounts } from './support/registration-fixtures.js';

const GOOGLE_SIGN_IN = '/api/v1/auth/google/sign-in';
const VALID = {
  code: GOOGLE_CODE,
  codeVerifier: GOOGLE_CODE_VERIFIER,
  nonce: GOOGLE_NONCE,
};

describe('POST /api/v1/auth/google/sign-in validation (e2e, US-01-16-api AC-7)', () => {
  let app: INestApplication;
  let google: FakeGoogleIdentityProvider;

  beforeAll(async () => {
    google = new FakeGoogleIdentityProvider();
    app = await createE2eApp({ google });
  });

  afterAll(async () => {
    await cleanIdentity();
    await closeIdentityDb();
    await app?.close();
  });

  beforeEach(() => {
    google.calls.length = 0;
  });

  afterEach(() => {
    expect(google.calls, 'Google is never called for a bad body').toEqual([]);
  });

  const post = (body: string | object) => {
    const call = request(app.getHttpServer())
      .post(GOOGLE_SIGN_IN)
      .set('Content-Type', 'application/json');
    return call.send(typeof body === 'string' ? body : JSON.stringify(body));
  };

  it.each([
    ['invalid JSON', '{'],
    ['a JSON array', '[]'],
    ['JSON null', 'null'],
    ['a JSON string', '"x"'],
    ['a JSON number', '1'],
  ])(
    'answers 400 validation_failed without fieldErrors for %s (AC-7)',
    async (_name, raw) => {
      // The body parser answers some of these before routing, so first prove the route is mounted.
      const probe = await post({});
      expect(probe.status).toBe(400);
      expect(probe.body.fieldErrors).toBeDefined();

      const response = await post(raw);

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ code: 'validation_failed' });
    },
  );

  it.each([
    ['an empty object', {}, ['code', 'codeVerifier', 'nonce']],
    ['a missing code', { ...VALID, code: undefined }, ['code']],
    [
      'a missing verifier',
      { ...VALID, codeVerifier: undefined },
      ['codeVerifier'],
    ],
    ['a missing nonce', { ...VALID, nonce: undefined }, ['nonce']],
    ['a numeric code', { ...VALID, code: 123 }, ['code']],
    ['a null verifier', { ...VALID, codeVerifier: null }, ['codeVerifier']],
    ['an array nonce', { ...VALID, nonce: [GOOGLE_NONCE] }, ['nonce']],
    ['an empty code', { ...VALID, code: '' }, ['code']],
    ['a 2049-unit code', { ...VALID, code: 'a'.repeat(2049) }, ['code']],
    ['a code with a space', { ...VALID, code: 'abc def' }, ['code']],
    ['a non-ASCII code', { ...VALID, code: 'abcé' }, ['code']],
    [
      'a 42-character verifier',
      { ...VALID, codeVerifier: 'v'.repeat(42) },
      ['codeVerifier'],
    ],
    [
      'a 129-character verifier',
      { ...VALID, codeVerifier: 'v'.repeat(129) },
      ['codeVerifier'],
    ],
    [
      'a verifier with a plus sign',
      { ...VALID, codeVerifier: `${'v'.repeat(42)}+` },
      ['codeVerifier'],
    ],
    ['a 21-character nonce', { ...VALID, nonce: 'n'.repeat(21) }, ['nonce']],
    ['a 129-character nonce', { ...VALID, nonce: 'n'.repeat(129) }, ['nonce']],
    [
      'a nonce with a slash',
      { ...VALID, nonce: `${'n'.repeat(21)}/` },
      ['nonce'],
    ],
    ['two bad fields', { ...VALID, code: '', nonce: 'x' }, ['code', 'nonce']],
  ])(
    'answers 400 validation_failed with the failing fields for %s (AC-7)',
    async (_name, body, fields) => {
      const response = await post(body);

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('validation_failed');
      expect(Object.keys(response.body.fieldErrors).sort()).toEqual(fields);
      for (const codes of Object.values<string[]>(response.body.fieldErrors)) {
        expect(codes.length).toBeGreaterThan(0);
        expect(codes).not.toContain('whitelist_validation');
      }
      expect(Object.keys(response.body).sort()).toEqual([
        'code',
        'fieldErrors',
      ]);
    },
  );

  it.each([
    ['redirectUri', 'https://app.example.com/api/auth/google/callback'],
    ['state', 'abc'],
  ])(
    'answers 400 with whitelist_validation on the extra %s only (AC-7)',
    async (name, value) => {
      const response = await post({ ...VALID, [name]: value });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        code: 'validation_failed',
        fieldErrors: { [name]: ['whitelist_validation'] },
      });
    },
  );

  it('writes nothing for a bad body (AC-7)', async () => {
    const before = await rowCounts();

    const response = await post({ ...VALID, code: '' });

    expect(response.status).toBe(400);
    expect(await rowCounts()).toEqual(before);
  });
});
