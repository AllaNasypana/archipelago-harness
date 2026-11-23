import { createHash, randomBytes, randomUUID } from 'node:crypto';
import {
  passwordConfirmationPassword,
  passwordConfirmationVectors,
  passwordVectors,
} from '@archipelago/shared/validation-vectors';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { Argon2PasswordHasher } from '../src/modules/identity/infrastructure/argon2-password-hasher.js';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import {
  cleanIdentity,
  closeIdentityDb,
  createUser,
  insertPasswordResetToken,
  passwordResetTokenRows,
  sessionRows,
  userRow,
} from './support/identity-fixtures.js';
import { captureLogs, type LogCapture } from './support/log-capture.js';
import {
  counterRow,
  insertCounter,
  PASSWORD_RESET_POLICY,
  uniqueClientIp,
  VERIFICATION_RESEND_POLICY,
} from './support/throttle-fixtures.js';

const CONFIRM = '/api/v1/auth/password-reset/confirm';
const SIGN_IN = '/api/v1/auth/sign-in';
const REFRESH = '/api/v1/auth/refresh';
const PROTECTED = '/api/v1/test/protected';
const START = new Date('2026-01-01T00:00:00.000Z');
const HALF_HOUR = 1_800_000;
const OLD_PASSWORD = 'Old-Passw0rd!';
const NEW_PASSWORD = 'New-Passw0rd!';
const STANDARD_LOG_FIELDS = ['level', 'message', 'context', 'timestamp'];
const sha256 = (value: string) =>
  createHash('sha256').update(value).digest('hex');
const newToken = () => randomBytes(32).toString('base64url');

describe('POST /api/v1/auth/password-reset/confirm (e2e, US-01-10-api)', () => {
  let app: INestApplication;
  let clock: FakeClock;
  let hasher: Argon2PasswordHasher;
  let logs: LogCapture;

  beforeAll(async () => {
    clock = new FakeClock(START);
    hasher = await Argon2PasswordHasher.create({
      memoryKib: 19456,
      timeCost: 2,
      parallelism: 1,
    });
    // No `hasher` override: the real Argon2id adapter runs (plan E1).
    app = await createE2eApp({ clock });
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

  const confirm = (body: unknown) =>
    request(app.getHttpServer())
      .post(CONFIRM)
      .send(body as object);
  const body = (token: string, password = NEW_PASSWORD) => ({
    token,
    password,
    passwordConfirmation: password,
  });
  const signIn = (email: string, password: string, ip = uniqueClientIp()) =>
    request(app.getHttpServer())
      .post(SIGN_IN)
      .set('X-Client-Ip', ip)
      .send({ email, password });

  async function seeded(
    options: {
      email?: string;
      verified?: boolean;
      expiresAt?: Date;
      consumedAt?: Date | null;
      invalidatedAt?: Date | null;
    } = {},
  ) {
    const user = await createUser({
      email: options.email,
      verified: options.verified ?? true,
      passwordHash: await hasher.hash(OLD_PASSWORD),
    });
    const token = newToken();
    await insertPasswordResetToken({
      userId: user.id,
      tokenHash: sha256(token),
      expiresAt: options.expiresAt ?? new Date(START.getTime() + HALF_HOUR),
      consumedAt: options.consumedAt,
      invalidatedAt: options.invalidatedAt,
    });
    return { user, token };
  }

  const snapshot = async (userId: string) => ({
    user: await userRow(userId),
    tokens: await passwordResetTokenRows(userId),
    sessions: await sessionRows(userId),
  });

  describe('a valid token (AC-1)', () => {
    it('answers 204 with an empty body and no credential, consumes the token and stores an Argon2id hash that signs in (AC-1, E1)', async () => {
      const { user, token } = await seeded();

      const response = await confirm(body(token));

      expect(response.status).toBe(204);
      expect(response.text).toBe('');
      expect(response.headers['set-cookie']).toBeUndefined();
      expect(JSON.stringify(response.body)).not.toMatch(/token/i);
      expect((await passwordResetTokenRows(user.id))[0]!.consumed_at).toEqual(
        clock.now(),
      );
      expect((await userRow(user.id)).password_hash).toMatch(/^\$argon2id\$/);
      const fresh = await signIn(user.email, NEW_PASSWORD);
      expect(fresh.status).toBe(200);
      const stale = await signIn(user.email, OLD_PASSWORD);
      expect(stale.status).toBe(401);
      expect(stale.body).toEqual({ code: 'invalid_credentials' });
    });

    it('answers 204 when the new password equals the current one (AC-1, E2)', async () => {
      const { user, token } = await seeded();

      const response = await confirm(body(token, OLD_PASSWORD));

      expect(response.status).toBe(204);
      expect((await signIn(user.email, OLD_PASSWORD)).status).toBe(200);
    });
  });

  describe('sessions (AC-2)', () => {
    it('refuses the access and the refresh token issued before the reset with 401 session_invalid (AC-2, E3)', async () => {
      const { user, token } = await seeded();
      const before = await signIn(user.email, OLD_PASSWORD);
      expect(before.status).toBe(200);
      const generation = (await userRow(user.id)).session_generation;

      const response = await confirm(body(token));

      expect(response.status).toBe(204);
      expect(response.text).toBe('');
      expect((await userRow(user.id)).session_generation).toBe(generation + 1);
      const protectedGet = await request(app.getHttpServer())
        .get(PROTECTED)
        .set('Authorization', `Bearer ${before.body.accessToken}`);
      expect(protectedGet.status).toBe(401);
      expect(protectedGet.body).toEqual({ code: 'session_invalid' });
      const refreshed = await request(app.getHttpServer())
        .post(REFRESH)
        .send({ refreshToken: before.body.refreshToken });
      expect(refreshed.status).toBe(401);
      expect(refreshed.body).toEqual({ code: 'session_invalid' });
      expect(
        (await sessionRows(user.id)).every((row) => row.revoked_at !== null),
      ).toBe(true);
    });
  });

  describe('Login throttle (AC-3)', () => {
    it('clears the sign_in account counter of the email a real failed sign-in counted, and nothing else (AC-3, E4)', async () => {
      const { user, token } = await seeded({
        email: `Ada.${randomUUID()}@Test.Archipelago.Local`,
      });
      const normalized = (await userRow(user.id)).email_normalized;
      const ip = uniqueClientIp();
      const failed = await signIn(
        `  ${user.email.toUpperCase()}  `,
        'Wrong-Passw0rd!',
        ip,
      );
      expect(failed.status).toBe(401);
      expect(await counterRow('account', normalized)).toBeDefined();
      const soon = new Date(START.getTime() + 60_000);
      for (const policy of [
        PASSWORD_RESET_POLICY,
        VERIFICATION_RESEND_POLICY,
      ]) {
        await insertCounter({
          scope: 'account',
          value: normalized,
          policy,
          failureCount: 2,
          lastFailureAt: START,
          waitUntil: START,
          expiresAt: soon,
        });
      }
      const clientBefore = await counterRow('client', ip);
      const otherBefore = [
        await counterRow('account', normalized, PASSWORD_RESET_POLICY),
        await counterRow('account', normalized, VERIFICATION_RESEND_POLICY),
      ];

      expect((await confirm(body(token))).status).toBe(204);

      expect(await counterRow('account', normalized)).toBeUndefined();
      expect(await counterRow('client', ip)).toEqual(clientBefore);
      expect([
        await counterRow('account', normalized, PASSWORD_RESET_POLICY),
        await counterRow('account', normalized, VERIFICATION_RESEND_POLICY),
      ]).toEqual(otherBefore);
    });

    it('verifies an Unverified email and keeps a Verified one (AC-3)', async () => {
      const unverified = await seeded({ verified: false });
      const verified = await seeded({ verified: true });
      const original = (await userRow(verified.user.id)).email_verified_at;

      expect((await confirm(body(unverified.token))).status).toBe(204);
      expect((await confirm(body(verified.token))).status).toBe(204);

      expect((await userRow(unverified.user.id)).email_verified_at).toEqual(
        clock.now(),
      );
      expect((await userRow(verified.user.id)).email_verified_at).toEqual(
        original,
      );
    });
  });

  describe('refused tokens (AC-4)', () => {
    it('answers 422 password_reset_link_expired at exactly the expiry instant, with a body of { code } only (AC-4, E5)', async () => {
      const { user, token } = await seeded({ expiresAt: START });
      const before = await snapshot(user.id);

      const response = await confirm(body(token));

      expect(response.status).toBe(422);
      expect(response.body).toEqual({ code: 'password_reset_link_expired' });
      expect(await snapshot(user.id)).toEqual(before);
    });

    it('still accepts the token 1 ms before its expiry (AC-4)', async () => {
      const { token } = await seeded({
        expiresAt: new Date(START.getTime() + 1),
      });

      expect((await confirm(body(token))).status).toBe(204);
    });

    it('answers a byte-identical 422 password_reset_link_invalid for unknown, consumed and superseded tokens of Verified and Unverified owners (AC-4, E5)', async () => {
      const past = new Date(START.getTime() - 1);
      const consumed = await seeded({ consumedAt: past, verified: true });
      const superseded = await seeded({
        invalidatedAt: past,
        expiresAt: past,
        verified: false,
      });
      const before = [
        await snapshot(consumed.user.id),
        await snapshot(superseded.user.id),
      ];

      const responses = [
        await confirm(body('a'.repeat(1024))),
        await confirm(body(consumed.token)),
        await confirm(body(superseded.token)),
      ];

      for (const response of responses) {
        expect(response.status).toBe(422);
        expect(response.body).toEqual({ code: 'password_reset_link_invalid' });
      }
      expect(new Set(responses.map((response) => response.text)).size).toBe(1);
      expect([
        await snapshot(consumed.user.id),
        await snapshot(superseded.user.id),
      ]).toEqual(before);
    });

    it('refuses the same token the second time (AC-1, AC-4)', async () => {
      const { token } = await seeded();
      expect((await confirm(body(token))).status).toBe(204);

      const response = await confirm(body(token, 'Other-Passw0rd!'));

      expect(response.status).toBe(422);
      expect(response.body).toEqual({ code: 'password_reset_link_invalid' });
    });

    it('is a POST-only route: a GET answers 404 route_not_found and consumes nothing (AC-4, E5)', async () => {
      const { token } = await seeded();

      const response = await request(app.getHttpServer()).get(
        `${CONFIRM}?token=${token}`,
      );

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ code: 'route_not_found' });
      expect((await confirm(body(token))).status).toBe(204);
    });
  });

  describe('request validation (AC-5)', () => {
    const rejectedPassword = passwordVectors.reject[0]!.value;
    const rejectedConfirmation = passwordConfirmationVectors.reject[0]!.value;

    it.each([
      [
        'a rejected password',
        (token: string) => ({
          token,
          password: rejectedPassword,
          passwordConfirmation: rejectedPassword,
        }),
        'password',
      ],
      [
        'a rejected confirmation',
        (token: string) => ({
          token,
          password: passwordConfirmationPassword,
          passwordConfirmation: rejectedConfirmation,
        }),
        'passwordConfirmation',
      ],
    ])(
      'answers 400 validation_failed on the field for %s, changes nothing, and the same token then succeeds (AC-5, E6)',
      async (_name, make, field) => {
        const { user, token } = await seeded();
        const before = await snapshot(user.id);

        const response = await confirm(make(token));

        expect(response.status).toBe(400);
        expect(response.body.code).toBe('validation_failed');
        expect(Object.keys(response.body.fieldErrors)).toEqual([field]);
        expect(response.body.fieldErrors[field].length).toBeGreaterThan(0);
        expect(await snapshot(user.id)).toEqual(before);
        expect((await confirm(body(token))).status).toBe(204);
      },
    );

    it('answers 400 for an extra property and for a JSON array body, leaving the token usable (AC-5, E6)', async () => {
      const { user, token } = await seeded();
      const before = await snapshot(user.id);

      const extra = await confirm({ ...body(token), extra: 1 });
      const array = await request(app.getHttpServer())
        .post(CONFIRM)
        .set('content-type', 'application/json')
        .send('[]');

      expect(extra.status).toBe(400);
      expect(extra.body.code).toBe('validation_failed');
      expect(array.status).toBe(400);
      expect(array.body.code).toBe('validation_failed');
      expect(await snapshot(user.id)).toEqual(before);
      expect((await confirm(body(token))).status).toBe(204);
    });

    it('answers 400 on token for an empty and a 1025-character token (AC-5)', async () => {
      for (const token of ['', 'a'.repeat(1025)]) {
        const response = await confirm(body(token));

        expect(response.status).toBe(400);
        expect(Object.keys(response.body.fieldErrors)).toEqual(['token']);
      }
    });
  });

  describe('concurrency (AC-6)', () => {
    it('lets exactly one of 2 simultaneous requests answer 204 and the other 422 password_reset_link_invalid (AC-6, E7)', async () => {
      const { user, token } = await seeded();
      const generation = (await userRow(user.id)).session_generation;

      const responses = await Promise.all([
        confirm(body(token, 'First-Passw0rd!')),
        confirm(body(token, 'Second-Passw0rd!')),
      ]);

      expect(
        responses.map((response) => response.status).sort((a, b) => a - b),
      ).toEqual([204, 422]);
      const loser = responses.find((response) => response.status === 422)!;
      expect(loser.body).toEqual({ code: 'password_reset_link_invalid' });
      expect((await userRow(user.id)).session_generation).toBe(generation + 1);
    });
  });

  describe('logging (AC-7)', () => {
    it('writes one line with exactly { userId } on success and none of the request values (AC-7, E8)', async () => {
      const { user, token } = await seeded({
        email: `Ada.${randomUUID()}@Test.Archipelago.Local`,
      });
      const normalized = (await userRow(user.id)).email_normalized;
      logs.clear();

      const response = await confirm(body(token));

      expect(response.status).toBe(204);
      const lines = logs
        .entries()
        .filter((entry) => entry.message === 'password reset completed');
      expect(lines).toHaveLength(1);
      expect(lines[0]).toMatchObject({ level: 'log', userId: user.id });
      expect(
        Object.keys(lines[0]!).filter(
          (key) => !STANDARD_LOG_FIELDS.includes(key),
        ),
      ).toEqual(['userId']);
      for (const secret of [
        token,
        sha256(token),
        NEW_PASSWORD,
        user.email,
        normalized,
      ]) {
        expect(logs.raw()).not.toContain(secret);
      }
    });

    it('writes no line for an expired, an invalid or a malformed request (AC-7, E9)', async () => {
      const expired = await seeded({ expiresAt: START });
      const consumed = await seeded({ consumedAt: START });
      logs.clear();

      const responses = [
        await confirm(body(expired.token)),
        await confirm(body(consumed.token)),
        await confirm(body(newToken())),
        await confirm({ token: newToken() }),
      ];

      expect(responses.map((response) => response.status)).toEqual([
        422, 422, 422, 400,
      ]);
      expect(logs.entries()).toEqual([]);
      for (const secret of [
        expired.token,
        sha256(expired.token),
        consumed.token,
        sha256(consumed.token),
        NEW_PASSWORD,
      ]) {
        expect(logs.raw()).not.toContain(secret);
      }
    });
  });
});
