import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { GoogleSignInFailedError } from '../src/modules/identity/contracts/index.js';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import {
  FakeGoogleIdentityProvider,
  GOOGLE_CODE,
  GOOGLE_CODE_VERIFIER,
  GOOGLE_NONCE,
  googleClaims,
} from './support/fake-google-identity-provider.js';
import {
  cleanIdentity,
  closeIdentityDb,
  createUser,
  insertExternalIdentity,
  sessionRows,
  uniqueTestEmail,
  userRow,
} from './support/identity-fixtures.js';
import { captureLogs, type LogCapture } from './support/log-capture.js';
import {
  rowCounts,
  userByEmailNormalized,
} from './support/registration-fixtures.js';
import { insertCounter, uniqueClientIp } from './support/throttle-fixtures.js';

const GOOGLE_SIGN_IN = '/api/v1/auth/google/sign-in';
const PROTECTED = '/api/v1/test/protected';
const START = new Date('2026-01-01T00:00:00.000Z');
const ISO_Z = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const GENERIC_BODY = '{"code":"google_sign_in_failed"}';

describe('POST /api/v1/auth/google/sign-in (e2e, US-01-16-api)', () => {
  let app: INestApplication;
  let clock: FakeClock;
  let google: FakeGoogleIdentityProvider;
  let logs: LogCapture;

  beforeAll(async () => {
    clock = new FakeClock(START);
    google = new FakeGoogleIdentityProvider();
    app = await createE2eApp({ clock, google });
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
    google.claims = null;
    google.failure = null;
    google.calls.length = 0;
    logs.clear();
  });

  afterEach(cleanIdentity);

  const signIn = (
    body: Record<string, unknown> = {},
    ip: string = uniqueClientIp(),
  ) =>
    request(app.getHttpServer())
      .post(GOOGLE_SIGN_IN)
      .set('X-Client-Ip', ip)
      .send({
        code: GOOGLE_CODE,
        codeVerifier: GOOGLE_CODE_VERIFIER,
        nonce: GOOGLE_NONCE,
        ...body,
      });

  const protectedRoute = (accessToken: string) =>
    request(app.getHttpServer())
      .get(PROTECTED)
      .set('Authorization', `Bearer ${accessToken}`);

  describe('success (AC-1, AC-2)', () => {
    it('creates the account and answers 200 with the five fields and isNewAccount true (AC-2)', async () => {
      const email = uniqueTestEmail();
      google.claims = googleClaims({ email });

      const response = await signIn({ timeZone: 'Europe/Kyiv', locale: 'uk' });
      const user = (await userByEmailNormalized(email))!;

      expect(response.status).toBe(200);
      expect(Object.keys(response.body).sort()).toEqual([
        'accessToken',
        'accessTokenExpiresAt',
        'isNewAccount',
        'refreshToken',
        'sessionExpiresAt',
      ]);
      expect(response.body.isNewAccount).toBe(true);
      expect(response.body.accessTokenExpiresAt).toMatch(ISO_Z);
      expect(response.body.sessionExpiresAt).toMatch(ISO_Z);
      expect(response.body.accessTokenExpiresAt).toBe(
        new Date(START.getTime() + 900_000).toISOString(),
      );
      expect(response.body.sessionExpiresAt).toBe(
        new Date(START.getTime() + 30 * 86_400_000).toISOString(),
      );
      expect(user).toMatchObject({
        password_hash: null,
        session_generation: 0,
      });
      expect(user.email_verified_at).toEqual(START);
      const protectedResponse = await protectedRoute(response.body.accessToken);
      expect(protectedResponse.status).toBe(200);
      expect(protectedResponse.body).toEqual({ userId: user.id });
    });

    it('signs a linked account in: isNewAccount false, a token of the new generation, the previous token refused (AC-1)', async () => {
      const email = uniqueTestEmail();
      google.claims = googleClaims({ sub: 'fixed-sub-1', email });
      const created = await signIn();
      const user = (await userByEmailNormalized(email))!;
      expect(created.status).toBe(200);
      expect((await protectedRoute(created.body.accessToken)).status).toBe(200);

      const again = await signIn();

      expect(again.status).toBe(200);
      expect(Object.keys(again.body).sort()).toEqual([
        'accessToken',
        'accessTokenExpiresAt',
        'isNewAccount',
        'refreshToken',
        'sessionExpiresAt',
      ]);
      expect(again.body.isNewAccount).toBe(false);
      expect((await userRow(user.id)).session_generation).toBe(1);
      const accepted = await protectedRoute(again.body.accessToken);
      expect(accepted.status).toBe(200);
      expect(accepted.body).toEqual({ userId: user.id });
      const refused = await protectedRoute(created.body.accessToken);
      expect(refused.status).toBe(401);
      expect(refused.body).toEqual({ code: 'session_invalid' });
      const sessions = await sessionRows(user.id);
      expect(sessions.filter((row) => row.revoked_at === null)).toHaveLength(1);
    });

    it('signs an account created elsewhere in whatever the claims say (AC-1)', async () => {
      const user = await createUser({ passwordHash: 'fake$pw' });
      await insertExternalIdentity({ userId: user.id, subject: 'linked-sub' });
      google.claims = googleClaims({
        sub: 'linked-sub',
        email_verified: false,
        email: undefined,
      });

      const response = await signIn();

      expect(response.status).toBe(200);
      expect(response.body.isNewAccount).toBe(false);
      expect((await protectedRoute(response.body.accessToken)).body).toEqual({
        userId: user.id,
      });
    });
  });

  describe('every refusal is the same 401 (AC-3)', () => {
    async function existingEmail(): Promise<string> {
      const existing = await createUser({ passwordHash: 'fake$pw' });
      return existing.email.toUpperCase();
    }

    const refusals: [string, () => Promise<void> | void][] = [
      [
        'the code exchange fails',
        () => {
          google.failure = new GoogleSignInFailedError('exchange_failed');
        },
      ],
      [
        'the ID token is invalid',
        () => {
          google.failure = new GoogleSignInFailedError('id_token_invalid');
        },
      ],
      [
        'the nonce differs',
        () => {
          google.claims = googleClaims({ nonce: 'another-nonce-0123456789' });
        },
      ],
      [
        'email_verified is false',
        () => {
          google.claims = googleClaims({ email_verified: false });
        },
      ],
      [
        'the email is missing',
        () => {
          google.claims = googleClaims({ email: undefined });
        },
      ],
      [
        'the sub is missing',
        () => {
          google.claims = googleClaims({ sub: undefined });
        },
      ],
      [
        'email_verified is false and the email matches an account',
        async () => {
          google.claims = googleClaims({
            email: await existingEmail(),
            email_verified: false,
          });
        },
      ],
      [
        'the matching account is already linked to another sub',
        async () => {
          const existing = await createUser({ passwordHash: 'fake$pw' });
          await insertExternalIdentity({
            userId: existing.id,
            subject: `sub-${randomUUID()}`,
          });
          google.claims = googleClaims({ email: existing.email.toUpperCase() });
        },
      ],
    ];

    it.each(refusals)(
      'answers the byte-identical 401 when %s',
      async (_name, arrange) => {
        await arrange();
        const before = await rowCounts();

        const response = await signIn();

        expect(response.status).toBe(401);
        expect(response.text).toBe(GENERIC_BODY);
        expect(response.body).toEqual({ code: 'google_sign_in_failed' });
        const after = await rowCounts();
        expect({ ...after, throttle_counters: 0 }).toEqual({
          ...before,
          throttle_counters: 0,
        });
      },
    );
  });

  describe('logs and secrets (AC-6)', () => {
    it('writes only the four constant messages with allowlisted fields and none of the secrets', async () => {
      const email = uniqueTestEmail();
      const secrets = [
        GOOGLE_CODE,
        GOOGLE_CODE_VERIFIER,
        GOOGLE_NONCE,
        email,
        'Grace Hopper-Murray',
      ];
      google.claims = googleClaims({
        sub: 'log-sub-1',
        email,
        name: 'Grace Hopper-Murray',
      });
      const created = await signIn();
      const user = (await userByEmailNormalized(email))!;
      const signedIn = await signIn();
      google.claims = googleClaims({ email_verified: false });
      const refused = await signIn();
      const throttledIp = uniqueClientIp();
      await insertCounter({
        policy: 'google_sign_in',
        scope: 'client',
        value: throttledIp,
        failureCount: 11,
        lastFailureAt: START,
        waitUntil: new Date(START.getTime() + 60_000),
        expiresAt: new Date(START.getTime() + 900_000),
      });
      const throttled = await signIn({}, throttledIp);

      expect([
        created.status,
        signedIn.status,
        refused.status,
        throttled.status,
      ]).toEqual([200, 200, 401, 429]);
      const entries = logs.entries();
      const byMessage = (message: string) =>
        entries.filter((entry) => entry.message === message);
      expect(byMessage('user registered with google')).toHaveLength(1);
      expect(byMessage('user signed in with google')).toHaveLength(1);
      expect(byMessage('google sign-in refused')).toHaveLength(1);
      expect(byMessage('google sign-in throttled')).toHaveLength(1);
      expect(
        entries
          .map((entry) => entry.message as string)
          .sort((a, b) => a.localeCompare(b)),
      ).toEqual([
        'google sign-in refused',
        'google sign-in throttled',
        'user registered with google',
        'user signed in with google',
      ]);
      const fields = (message: string) =>
        Object.keys(byMessage(message)[0]!)
          .filter(
            (key) =>
              !['level', 'message', 'context', 'timestamp'].includes(key),
          )
          .sort();
      expect(fields('user registered with google')).toEqual(['userId']);
      expect(byMessage('user registered with google')[0]).toMatchObject({
        level: 'log',
        userId: user.id,
      });
      expect(fields('user signed in with google')).toEqual(['userId']);
      expect(byMessage('google sign-in refused')[0]).toMatchObject({
        level: 'warn',
        reason: 'email_unverified',
      });
      expect(fields('google sign-in refused')).toEqual(['reason']);
      expect(fields('google sign-in throttled')).toEqual([
        'failureCount',
        'retryAfterSeconds',
        'scope',
      ]);
      const raw = logs.raw();
      for (const secret of [
        ...secrets,
        created.body.accessToken,
        created.body.refreshToken,
        signedIn.body.accessToken,
        signedIn.body.refreshToken,
      ]) {
        expect(raw).not.toContain(secret);
      }
    });
  });
});
