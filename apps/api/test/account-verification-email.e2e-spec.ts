import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AccessTokenIssuer } from '../src/modules/identity/application/access-token-issuer.js';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import {
  cleanIdentity,
  closeIdentityDb,
  createUser,
  db,
  insertSession,
  sessionRows,
  setVerificationEmailRequestedAt,
  trackUser,
  verificationEmailRequestedAt,
  verificationEventRows,
} from './support/identity-fixtures.js';
import { captureLogs, type LogCapture } from './support/log-capture.js';
import {
  userByEmailNormalized,
  validRegistration,
} from './support/registration-fixtures.js';
import {
  counterRow,
  counterRowCount,
  insertCounter,
  uniqueClientIp,
  VERIFICATION_RESEND_POLICY,
} from './support/throttle-fixtures.js';

const RESEND = '/api/v1/account/verification-email';
const START = new Date('2026-01-01T00:00:00.000Z');
const at = (ms: number): Date => new Date(START.getTime() + ms);

describe('POST /api/v1/account/verification-email (e2e, US-01-14-api)', () => {
  let app: INestApplication;
  let clock: FakeClock;
  let logs: LogCapture;

  beforeAll(async () => {
    clock = new FakeClock(START);
    app = await createE2eApp({
      clock,
      hasher: new FakePasswordHasher(),
      extraImports: [],
    });
    logs = captureLogs();
  });

  afterAll(async () => {
    logs?.restore();
    await cleanIdentity();
    await closeIdentityDb();
    await app?.close();
  });

  beforeEach(() => {
    clock.set(START);
    logs.clear();
  });

  afterEach(cleanIdentity);

  async function signedIn(options: { verified?: boolean } = {}) {
    const user = await createUser({
      passwordHash: 'fake$pw',
      verified: options.verified ?? false,
    });
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/sign-in')
      .set('X-Client-Ip', uniqueClientIp())
      .send({ email: user.email, password: 'pw' });
    expect(response.status).toBe(200);
    logs.clear();
    return { user, token: response.body.accessToken as string };
  }

  function resend(
    token: string | undefined,
    options: { body?: unknown; ip?: string } = {},
  ) {
    const call = request(app.getHttpServer())
      .post(RESEND)
      .set('X-Client-Ip', options.ip ?? uniqueClientIp());
    if (token) call.set('Authorization', `Bearer ${token}`);
    return options.body === undefined
      ? call
      : call.send(options.body as object);
  }

  const linesWith = (message: string) =>
    logs.entries().filter((entry) => entry.message === message);
  const accountCounter = (userId: string) =>
    counterRow('account', userId, VERIFICATION_RESEND_POLICY);

  async function snapshot(userId: string) {
    return {
      events: await verificationEventRows(userId),
      requestedAt: await verificationEmailRequestedAt(userId),
      account: await accountCounter(userId),
      counters: await counterRowCount(),
    };
  }

  describe('an accepted resend (AC-1)', () => {
    it('answers 204 with an empty body, stores the clock time, writes one uk event and logs only { userId } (AC-1)', async () => {
      const { user, token } = await signedIn();

      const response = await resend(token, { body: { locale: 'uk' } });

      expect(response.status).toBe(204);
      expect(response.text).toBe('');
      expect(await verificationEmailRequestedAt(user.id)).toEqual(START);
      const events = await verificationEventRows(user.id);
      expect(events).toHaveLength(1);
      expect(events[0]).toMatchObject({
        type: 'identity.verification_email_requested',
        ids: { userId: user.id },
        locale: 'uk',
      });
      const lines = linesWith('verification email requested');
      expect(lines).toHaveLength(1);
      expect(lines[0]).toMatchObject({ level: 'log', userId: user.id });
      expect(
        Object.keys(lines[0]!).filter(
          (key) => !['level', 'message', 'context', 'timestamp'].includes(key),
        ),
      ).toEqual(['userId']);
      expect(logs.raw()).not.toContain(user.email);
      expect(logs.raw()).not.toContain(token);
    });

    it.each([
      ['an empty object', { body: {} }],
      ['no body at all (P7)', {}],
      ['an unsupported locale', { body: { locale: 'fr' } }],
      ['a non-string locale', { body: { locale: 42 } }],
      ['a null locale', { body: { locale: null } }],
    ])(
      'answers 204 with locale en for %s (AC-1, C6)',
      async (_name, options) => {
        const { user, token } = await signedIn();

        const response = await resend(token, options);

        expect(response.status).toBe(204);
        expect((await verificationEventRows(user.id))[0]!.locale).toBe('en');
      },
    );

    it('accepts exactly 60 000 ms after the last accepted request (AC-1)', async () => {
      const { user, token } = await signedIn();
      await setVerificationEmailRequestedAt(user.id, at(-60_000));

      const response = await resend(token);

      expect(response.status).toBe(204);
      expect(await verificationEmailRequestedAt(user.id)).toEqual(START);
    });
  });

  describe('the cooldown (AC-2)', () => {
    it.each([
      ['1 ms ago', -1, '60'],
      ['59 999 ms ago', -59_999, '1'],
      ['30 500 ms ago', -30_500, '30'],
    ])(
      'answers 429 rate_limited with Retry-After for a request accepted %s, changes nothing and writes no warn line (AC-2)',
      async (_name, offset, retryAfter) => {
        const { user, token } = await signedIn();
        await setVerificationEmailRequestedAt(user.id, at(offset));
        const before = await snapshot(user.id);

        const response = await resend(token);

        expect(response.status).toBe(429);
        expect(response.body).toEqual({ code: 'rate_limited' });
        expect(response.headers['retry-after']).toBe(retryAfter);
        expect(await snapshot(user.id)).toEqual(before);
        expect(
          logs.entries().filter((entry) => entry.level === 'warn'),
        ).toEqual([]);
      },
    );

    it('also refuses a resend within 60 s of registration, with the remaining 30 s (AC-2, D-01-32)', async () => {
      const email = `Resend-${Date.now()}@test.archipelago.local`;
      const registered = await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .set('X-Client-Ip', uniqueClientIp())
        .send(validRegistration({ email }));
      expect(registered.status).toBe(201);
      const user = (await userByEmailNormalized(email))!;
      trackUser(user.id);
      clock.advance(30_000);

      const response = await resend(registered.body.accessToken as string);

      expect(response.status).toBe(429);
      expect(response.headers['retry-after']).toBe('30');
      expect(await verificationEventRows(user.id)).toEqual([]);
    });
  });

  describe('the throttle (AC-3)', () => {
    it('answers 429 with the throttle wait although the 60 s cooldown has passed, changes nothing and writes one warn line without email or IP (AC-3)', async () => {
      const { user, token } = await signedIn();
      const ip = uniqueClientIp();
      await insertCounter({
        scope: 'account',
        value: user.id,
        failureCount: 6,
        lastFailureAt: at(-300_000),
        waitUntil: at(600_000),
        expiresAt: at(3_000_000),
        policy: VERIFICATION_RESEND_POLICY,
      });
      const before = await snapshot(user.id);

      const response = await resend(token, { ip });

      expect(response.status).toBe(429);
      expect(response.body).toEqual({ code: 'rate_limited' });
      expect(response.headers['retry-after']).toBe('600');
      expect(await snapshot(user.id)).toEqual(before);
      const warnings = linesWith('verification resend throttled');
      expect(warnings).toHaveLength(1);
      expect(warnings[0]).toMatchObject({
        level: 'warn',
        userId: user.id,
        scope: 'account',
        failureCount: 6,
        retryAfterSeconds: 600,
      });
      expect(logs.raw()).not.toContain(user.email);
      expect(logs.raw()).not.toContain(ip);
    });

    it('answers the larger of the throttle wait and the cooldown (AC-3, C4)', async () => {
      const { user, token } = await signedIn();
      await setVerificationEmailRequestedAt(user.id, at(-10_000));
      await insertCounter({
        scope: 'account',
        value: user.id,
        failureCount: 6,
        lastFailureAt: at(-10_000),
        waitUntil: at(20_000),
        expiresAt: at(3_000_000),
        policy: VERIFICATION_RESEND_POLICY,
      });

      const response = await resend(token);

      expect(response.status).toBe(429);
      expect(response.headers['retry-after']).toBe('50');
    });
  });

  describe('authentication and the body (AC-4)', () => {
    it('answers 401 session_invalid without a token, whatever the body holds, before validation (AC-4)', async () => {
      for (const body of [undefined, {}, { token: 'x', email: 'a@b.c' }]) {
        const response = await resend(undefined, { body });

        expect(response.status).toBe(401);
        expect(response.body).toEqual({ code: 'session_invalid' });
      }
    });

    it('answers 401 session_expired for a session past its absolute limit and writes nothing (AC-4, D-01-24)', async () => {
      const user = await createUser({ verified: false });
      const sessionId = await insertSession({
        userId: user.id,
        generation: 0,
        createdAt: START,
        absoluteExpiresAt: at(600_000),
        lastActivityAt: START,
      });
      const token = (
        await app
          .get(AccessTokenIssuer, { strict: false })
          .issue({ userId: user.id, sessionId, generation: 0 }, START)
      ).token;
      clock.set(at(600_000));
      expect(await sessionRows(user.id)).toHaveLength(1);

      const response = await resend(token, { body: { token: 'x' } });

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ code: 'session_expired' });
      expect(await verificationEventRows(user.id)).toEqual([]);
      expect(await verificationEmailRequestedAt(user.id)).toBeNull();
    });

    it.each([
      ['a token property', { token: 'x' }],
      ['an email property', { email: 'a@example.com' }],
      ['an unknown property next to a locale', { locale: 'uk', foo: 1 }],
    ])(
      'answers 400 validation_failed for %s and writes nothing (AC-4)',
      async (_name, body) => {
        const { user, token } = await signedIn();
        const before = await snapshot(user.id);

        const response = await resend(token, { body });

        expect(response.status).toBe(400);
        expect(response.body.code).toBe('validation_failed');
        expect(await snapshot(user.id)).toEqual(before);
      },
    );

    it('answers 400 validation_failed without fieldErrors for an array body (AC-4)', async () => {
      const { user, token } = await signedIn();
      const before = await snapshot(user.id);

      const response = await resend(token, { body: [] });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ code: 'validation_failed' });
      expect(await snapshot(user.id)).toEqual(before);
    });

    it('answers 401 session_invalid for a valid token whose user row is gone (AC-4)', async () => {
      const { user, token } = await signedIn();
      await db().query('DELETE FROM app.auth_sessions WHERE user_id = $1', [
        user.id,
      ]);
      await db().query('DELETE FROM app.users WHERE id = $1', [user.id]);

      const response = await resend(token);

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ code: 'session_invalid' });
    });
  });

  describe('a Verified user (AC-5)', () => {
    it('answers 409 email_already_verified even in a cooldown and a throttle wait, creates and changes nothing and logs nothing (AC-5)', async () => {
      const { user, token } = await signedIn({ verified: true });
      await setVerificationEmailRequestedAt(user.id, at(-10_000));
      await insertCounter({
        scope: 'account',
        value: user.id,
        failureCount: 6,
        lastFailureAt: at(-10_000),
        waitUntil: at(600_000),
        expiresAt: at(3_000_000),
        policy: VERIFICATION_RESEND_POLICY,
      });
      const ip = uniqueClientIp();
      const before = await snapshot(user.id);
      logs.clear();

      const response = await resend(token, { ip });

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: 'email_already_verified' });
      expect(await snapshot(user.id)).toEqual(before);
      expect(
        await counterRow('client', ip, VERIFICATION_RESEND_POLICY),
      ).toBeUndefined();
      expect(logs.entries()).toEqual([]);
    });
  });
});
