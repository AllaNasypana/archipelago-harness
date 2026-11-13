import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createE2eApp } from './support/e2e-app.js';
import {
  CountingPasswordHasher,
  FakePasswordHasher,
} from './support/fake-password-hasher.js';

const SIGN_IN = '/api/v1/auth/sign-in';
const long = 'a'.repeat(1025);

describe('POST /api/v1/auth/sign-in validation (e2e)', () => {
  let app: INestApplication;
  let hasher: CountingPasswordHasher;

  beforeAll(async () => {
    hasher = new CountingPasswordHasher(new FakePasswordHasher());
    app = await createE2eApp({ hasher });
  });

  afterAll(async () => {
    await app?.close();
  });

  beforeEach(() => {
    hasher.verifyCalls = 0;
  });

  afterEach(() => {
    expect(hasher.verifyCalls).toBe(0);
  });

  it.each([
    ['an empty object', {}, ['email', 'password']],
    ['an empty email', { email: '', password: 'x' }, ['email']],
    ['a blank email', { email: '   ', password: 'x' }, ['email']],
    ['an empty password', { email: 'a', password: '' }, ['password']],
    ['a numeric email', { email: 1, password: 'x' }, ['email']],
    ['a boolean password', { email: 'a', password: true }, ['password']],
    ['an over-length email', { email: long, password: 'x' }, ['email']],
    ['an over-length password', { email: 'a', password: long }, ['password']],
    [
      'both fields over length',
      { email: long, password: long },
      ['email', 'password'],
    ],
    [
      'a padded over-length email',
      { email: ` ${long} `, password: 'x' },
      ['email'],
    ],
    ['an unknown property', { email: 'a', password: 'x', extra: 1 }, ['extra']],
  ])(
    'answers 400 validation_failed with the failing fields for %s (AC-6)',
    async (_name, body, fields) => {
      const response = await request(app.getHttpServer())
        .post(SIGN_IN)
        .send(body);

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('validation_failed');
      expect(Object.keys(response.body.fieldErrors).sort()).toEqual(fields);
      for (const codes of Object.values<string[]>(response.body.fieldErrors)) {
        expect(codes.length).toBeGreaterThan(0);
      }
      expect(Object.keys(response.body).sort()).toEqual([
        'code',
        'fieldErrors',
      ]);
    },
  );

  it.each([
    ['invalid JSON', '{'],
    ['a JSON array (F13)', '[]'],
    ['JSON null (F13)', 'null'],
    ['a JSON string (F13)', '"x"'],
    ['a JSON number (F13)', '1'],
  ])(
    'answers 400 validation_failed without fieldErrors for %s (AC-6)',
    async (_name, raw) => {
      const response = await request(app.getHttpServer())
        .post(SIGN_IN)
        .set('content-type', 'application/json')
        .send(raw);

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ code: 'validation_failed' });
    },
  );

  it('answers 404 route_not_found for an unknown route (AC-6)', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/nope');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ code: 'route_not_found' });
  });

  it('answers 413 payload_too_large for a 200 KB body (AC-6)', async () => {
    const response = await request(app.getHttpServer())
      .post(SIGN_IN)
      .set('content-type', 'application/json')
      .send(`{"email":"${'a'.repeat(200 * 1024)}","password":"x"}`);

    expect(response.status).toBe(413);
    expect(response.body).toEqual({ code: 'payload_too_large' });
  });

  it('answers 415 unsupported_media_type for an unsupported charset (AC-6)', async () => {
    const response = await request(app.getHttpServer())
      .post(SIGN_IN)
      .set('content-type', 'application/json; charset=latin1')
      .send('{"email":"a","password":"x"}');

    expect(response.status).toBe(415);
    expect(response.body).toEqual({ code: 'unsupported_media_type' });
  });
});
