import { createHash } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { Argon2PasswordHasher } from '../src/modules/identity/infrastructure/argon2-password-hasher.js';
import { captureLogs } from './support/log-capture.js';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { CountingPasswordHasher } from './support/fake-password-hasher.js';
import {
  cleanIdentity,
  closeIdentityDb,
  createUser,
  sessionRows,
  uniqueTestEmail,
  userRow,
} from './support/identity-fixtures.js';
import { BOOM_EMAIL, BOOM_SECRET } from './support/protected-test.module.js';

const SIGN_IN = '/api/v1/auth/sign-in';
const PROTECTED = '/api/v1/test/protected';
const START = new Date('2026-01-01T00:00:00.000Z');
const ISO_Z = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

describe('POST /api/v1/auth/sign-in (e2e)', () => {
  let app: INestApplication;
  let clock: FakeClock;
  let hasher: CountingPasswordHasher;

  beforeAll(async () => {
    clock = new FakeClock(START);
    hasher = new CountingPasswordHasher(
      await Argon2PasswordHasher.create({
        memoryKib: 19456,
        timeCost: 2,
        parallelism: 1,
      }),
    );
    app = await createE2eApp({ clock, hasher });
  });

  afterAll(async () => {
    await cleanIdentity();
    await closeIdentityDb();
    await app?.close();
  });

  beforeEach(() => {
    clock.set(START);
    hasher.verifyCalls = 0;
  });

  const signIn = (email: string, password: string) =>
    request(app.getHttpServer()).post(SIGN_IN).send({ email, password });

  async function account(
    password: string,
    options: { verified?: boolean } = {},
  ) {
    const user = await createUser({
      passwordHash: await hasher.hash(password),
      verified: options.verified,
    });
    return { ...user, password };
  }

  describe('success', () => {
    it('answers 200 with tokens and expiries for any letter case and padding (AC-1)', async () => {
      const { id, email, password } = await account('Correct Horse 1!');
      const padded = `  ${email.toUpperCase()}  `;

      const response = await signIn(padded, password);

      expect(response.status).toBe(200);
      expect(Object.keys(response.body).sort()).toEqual([
        'accessToken',
        'accessTokenExpiresAt',
        'refreshToken',
        'sessionExpiresAt',
      ]);
      expect(response.body.accessTokenExpiresAt).toMatch(ISO_Z);
      expect(response.body.sessionExpiresAt).toMatch(ISO_Z);
      expect(response.body.accessTokenExpiresAt).toBe(
        new Date(START.getTime() + 900_000).toISOString(),
      );
      expect(response.body.sessionExpiresAt).toBe(
        new Date(START.getTime() + 30 * 86_400_000).toISOString(),
      );
      const rows = await sessionRows(id);
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({
        generation: (await userRow(id)).session_generation,
        refresh_token_hash: createHash('sha256')
          .update(response.body.refreshToken)
          .digest('hex'),
      });
      expect((await userRow(id)).session_generation).toBe(1);
    });

    it('lets the access token through a protected route (AC-1)', async () => {
      const { id, email, password } = await account('pw-1');
      const { body } = await signIn(email, password);

      const response = await request(app.getHttpServer())
        .get(PROTECTED)
        .set('Authorization', `Bearer ${body.accessToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ userId: id });
    });

    it('signs an Unverified account in exactly like a verified one (AC-4, LOGIN-03)', async () => {
      const { id, email, password } = await account('pw-2', {
        verified: false,
      });
      expect((await userRow(id)).email_verified_at).toBeNull();

      const response = await signIn(email, password);

      expect(response.status).toBe(200);
      expect(Object.keys(response.body).sort()).toEqual([
        'accessToken',
        'accessTokenExpiresAt',
        'refreshToken',
        'sessionExpiresAt',
      ]);
      const protectedResponse = await request(app.getHttpServer())
        .get(PROTECTED)
        .set('Authorization', `Bearer ${response.body.accessToken}`);
      expect(protectedResponse.status).toBe(200);
    });
  });

  describe('failure is one indistinguishable answer (AC-2, BR-005)', () => {
    it('answers the same 401 body for an unknown email, a wrong password and an account without a password', async () => {
      const known = await account('right-password');
      const noPassword = await createUser({ passwordHash: null });
      const attempts = [
        { email: uniqueTestEmail(), password: 'whatever' },
        { email: known.email, password: 'wrong-password' },
        { email: noPassword.email, password: 'whatever' },
      ];

      const responses = [];
      for (const attempt of attempts) {
        hasher.verifyCalls = 0;
        const response = await signIn(attempt.email, attempt.password);
        responses.push(response);
        expect(response.status).toBe(401);
        expect(response.body).toEqual({ code: 'invalid_credentials' });
        expect(hasher.verifyCalls).toBe(1);
      }

      expect(
        new Set(responses.map((r) => r.headers['content-type'])).size,
      ).toBe(1);
      expect(new Set(responses.map((r) => r.text)).size).toBe(1);
      for (const user of [known, noPassword]) {
        expect(await sessionRows(user.id)).toEqual([]);
        expect((await userRow(user.id)).session_generation).toBe(0);
      }
    });
  });

  describe('a new sign-in ends the earlier session (AC-3, SES-01)', () => {
    it('refuses the first access token and accepts the second', async () => {
      const { id, email, password } = await account('pw-3');
      const s1 = await signIn(email, password);
      const s2 = await signIn(email, password);
      expect(s1.status).toBe(200);
      expect(s2.status).toBe(200);

      const withToken = (token: string) =>
        request(app.getHttpServer())
          .get(PROTECTED)
          .set('Authorization', `Bearer ${token}`);
      const refused = await withToken(s1.body.accessToken);
      const accepted = await withToken(s2.body.accessToken);

      expect(refused.status).toBe(401);
      expect(refused.body).toEqual({ code: 'session_invalid' });
      expect(accepted.status).toBe(200);
      const [first, second] = await sessionRows(id);
      expect(first!.revoked_at).not.toBeNull();
      expect(first!.generation).toBeLessThan(second!.generation);
      expect(second!.revoked_at).toBeNull();
    });
  });

  describe('the password is used as typed (AC-5, PWD-02)', () => {
    it.each(['x', '   '])(
      'signs in with the password %j that breaks BR-002',
      async (password) => {
        const { email } = await account(password);

        const response = await signIn(email, password);

        expect(response.status).toBe(200);
      },
    );

    it('does not trim the password', async () => {
      const { email } = await account('x');

      const response = await signIn(email, ' x');

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ code: 'invalid_credentials' });
    });
  });

  describe('logs never contain secrets (AC-5, NFR-004, ADR-007)', () => {
    it('keeps passwords, email, hash, tokens and session id out of the output', async () => {
      const password = 'Sup3r-S3cret pass';
      const { id, email } = await account(password);
      const rawEmail = `  ${email.toUpperCase()}  `;
      const logs = captureLogs();
      try {
        const ok = await signIn(rawEmail, password);
        expect(ok.status).toBe(200);
        const wrong = await signIn(email, 'Wr0ng-S3cret pass');
        expect(wrong.status).toBe(401);
        const invalid = await request(app.getHttpServer())
          .post(SIGN_IN)
          .send({ email, password: 'Inv4lid-S3cret', extra: 1 });
        expect(invalid.status).toBe(400);
        const refused = await request(app.getHttpServer())
          .get(PROTECTED)
          .set('Authorization', 'Bearer forged-token-value');
        expect(refused.status).toBe(401);
        const boom = await request(app.getHttpServer()).get(
          '/api/v1/test/boom',
        );
        expect(boom.status).toBe(500);
        expect(boom.body).toEqual({ code: 'internal_error' });

        const errors = logs
          .entries()
          .filter((entry) => entry.level === 'error');
        expect(errors).toHaveLength(1);
        expect(typeof errors[0]!.errorClass).toBe('string');

        const [session] = await sessionRows(id);
        const hash = (await userRow(id)).password_hash!;
        const output = logs.raw();
        const forbidden = [
          password,
          'Wr0ng-S3cret pass',
          'Inv4lid-S3cret',
          BOOM_SECRET,
          BOOM_EMAIL,
          email,
          email.toUpperCase(),
          hash,
          ok.body.accessToken,
          ok.body.refreshToken,
          session!.id,
          'forged-token-value',
        ];
        for (const value of forbidden) expect(output).not.toContain(value);
      } finally {
        logs.restore();
      }
    });
  });
});
