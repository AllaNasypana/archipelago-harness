import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import { cleanIdentity, closeIdentityDb } from './support/identity-fixtures.js';
import { captureLogs, type LogCapture } from './support/log-capture.js';
import {
  rowCounts,
  validRegistration,
} from './support/registration-fixtures.js';
import { uniqueClientIp } from './support/throttle-fixtures.js';

const REGISTER = '/api/v1/auth/register';

describe('POST /api/v1/auth/register validation (e2e, US-01-03-api AC-2)', () => {
  let app: INestApplication;
  let hasher: FakePasswordHasher;
  let logs: LogCapture;

  beforeAll(async () => {
    hasher = new FakePasswordHasher();
    app = await createE2eApp({ clock: new FakeClock(), hasher });
    logs = captureLogs();
  });

  afterAll(async () => {
    logs?.restore();
    await cleanIdentity();
    await closeIdentityDb();
    await app?.close();
  });

  beforeEach(() => {
    hasher.hashCalls.length = 0;
    logs.clear();
  });

  afterEach(cleanIdentity);

  const register = (body: unknown) =>
    request(app.getHttpServer())
      .post(REGISTER)
      .set('X-Client-Ip', uniqueClientIp())
      .send(body as object);

  async function expectNothingWritten(
    attempt: () => Promise<request.Response>,
  ): Promise<request.Response> {
    const before = await rowCounts();

    const response = await attempt();

    expect(await rowCounts()).toEqual(before);
    expect(hasher.hashCalls).toEqual([]);
    expect(
      logs
        .entries()
        .filter(
          (entry) =>
            entry.message === 'user registered' ||
            entry.message === 'registration throttled',
        ),
    ).toEqual([]);
    return response;
  }

  it('answers 400 validation_failed naming every failing field with its codes', async () => {
    const response = await expectNothingWritten(() =>
      register({
        fullName: 'A',
        email: 'plainaddress',
        password: 'abcdefg',
        passwordConfirmation: 'other',
        acceptTerms: false,
      }),
    );

    expect(response.status).toBe(400);
    expect(response.body.code).toBe('validation_failed');
    expect(response.body.fieldErrors.fullName).toContain('min_length');
    expect(response.body.fieldErrors.email).toContain('is_email');
    expect(response.body.fieldErrors.password).toEqual(
      expect.arrayContaining(['min_length', 'password_policy']),
    );
    expect(response.body.fieldErrors.passwordConfirmation).toContain(
      'matches_password',
    );
    expect(response.body.fieldErrors.acceptTerms).toContain('equals');
    expect(Object.keys(response.body.fieldErrors).sort()).toEqual([
      'acceptTerms',
      'email',
      'fullName',
      'password',
      'passwordConfirmation',
    ]);
  });

  it.each([
    ['fullName', { fullName: 'Al\nB' }, 'control_characters'],
    ['email', { email: 'a@-b.com' }, 'is_email'],
    [
      'password',
      { password: 'abcdef1!', passwordConfirmation: 'abcdef1!' },
      'password_policy',
    ],
    ['acceptTerms', { acceptTerms: 'true' }, 'equals'],
  ])(
    'answers 400 with one field error for a bad %s',
    async (field, override, code) => {
      const response = await expectNothingWritten(() =>
        register(validRegistration(override)),
      );

      expect(response.status).toBe(400);
      expect(Object.keys(response.body.fieldErrors)).toEqual([field]);
      expect(response.body.fieldErrors[field]).toContain(code);
    },
  );

  it('refuses an unknown property as whitelist_validation', async () => {
    const response = await expectNothingWritten(() =>
      register({ ...validRegistration(), extra: 1 }),
    );

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      code: 'validation_failed',
      fieldErrors: { extra: ['whitelist_validation'] },
    });
  });

  // Malformed JSON and the JSON scalars are refused by the body parser before any route (covered by
  // the sign-in suite); only a JSON array reaches the validation pipe.
  it.each([['[]']])(
    'answers 400 validation_failed without fieldErrors for the raw body %s',
    async (raw) => {
      const response = await expectNothingWritten(() =>
        request(app.getHttpServer())
          .post(REGISTER)
          .set('X-Client-Ip', uniqueClientIp())
          .set('content-type', 'application/json')
          .send(raw),
      );

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ code: 'validation_failed' });
    },
  );
});
