import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { IssuePasswordResetEmail } from '../src/modules/identity/application/issue-password-reset-email.js';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import {
  FakeGoogleIdentityProvider,
  GOOGLE_CODE,
  GOOGLE_CODE_VERIFIER,
  GOOGLE_NONCE,
  googleClaims,
} from './support/fake-google-identity-provider.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import {
  cleanIdentity,
  closeIdentityDb,
  createUser,
  externalIdentitiesOf,
  passwordResetEventRows,
  sessionRows,
  uniqueTestEmail,
  userRow,
} from './support/identity-fixtures.js';
import { findMessagesTo } from './support/mailpit.js';
import { userByEmailNormalized } from './support/registration-fixtures.js';
import { counterRow, uniqueClientIp } from './support/throttle-fixtures.js';

const GOOGLE_SIGN_IN = '/api/v1/auth/google/sign-in';
const SIGN_IN = '/api/v1/auth/sign-in';
const REFRESH = '/api/v1/auth/refresh';
const RESET = '/api/v1/auth/password-reset';
const CONFIRM = '/api/v1/auth/password-reset/confirm';
const PROTECTED = '/api/v1/test/protected';
const START = new Date('2026-01-01T00:00:00.000Z');
const PASSWORD = 'Old-Passw0rd!';
const NEW_PASSWORD = 'New-Passw0rd!';
const WEB_ORIGIN = new URL(process.env.WEB_BASE_URL ?? 'http://localhost:3000')
  .origin;
const RESET_LINK = new RegExp(
  `${WEB_ORIGIN.replaceAll('.', '\\.')}/en/reset-password\\?token=([A-Za-z0-9_-]{43})`,
);

describe('Google link of an existing account (e2e, US-01-17-api)', () => {
  let app: INestApplication;
  let clock: FakeClock;
  let google: FakeGoogleIdentityProvider;

  beforeAll(async () => {
    clock = new FakeClock(START);
    google = new FakeGoogleIdentityProvider();
    app = await createE2eApp({
      clock,
      google,
      hasher: new FakePasswordHasher(),
    });
  });

  afterAll(async () => {
    await cleanIdentity();
    await closeIdentityDb();
    await app?.close();
  });

  beforeEach(() => {
    clock.set(START);
    google.claims = null;
    google.failure = null;
    google.calls.length = 0;
  });

  afterEach(cleanIdentity);

  const googleSignIn = () =>
    request(app.getHttpServer())
      .post(GOOGLE_SIGN_IN)
      .set('X-Client-Ip', uniqueClientIp())
      .send({
        code: GOOGLE_CODE,
        codeVerifier: GOOGLE_CODE_VERIFIER,
        nonce: GOOGLE_NONCE,
      });
  const passwordSignIn = (email: string, password: string) =>
    request(app.getHttpServer())
      .post(SIGN_IN)
      .set('X-Client-Ip', uniqueClientIp())
      .send({ email, password });
  const protectedRoute = (accessToken: string) =>
    request(app.getHttpServer())
      .get(PROTECTED)
      .set('Authorization', `Bearer ${accessToken}`);
  const refresh = (refreshToken: string) =>
    request(app.getHttpServer()).post(REFRESH).send({ refreshToken });

  describe('AC-1 a Verified account is linked', () => {
    it('answers 200 with isNewAccount false for the email in another case, and the session belongs to the existing user (AC-1)', async () => {
      const user = await createUser({ passwordHash: `fake$${PASSWORD}` });
      google.claims = googleClaims({ email: user.email.toUpperCase() });

      const response = await googleSignIn();

      expect(response.status).toBe(200);
      expect(Object.keys(response.body).sort()).toEqual([
        'accessToken',
        'accessTokenExpiresAt',
        'isNewAccount',
        'refreshToken',
        'sessionExpiresAt',
      ]);
      expect(response.body.isNewAccount).toBe(false);
      const protectedResponse = await protectedRoute(response.body.accessToken);
      expect(protectedResponse.status).toBe(200);
      expect(protectedResponse.body).toEqual({ userId: user.id });
      const open = (await sessionRows(user.id)).filter(
        (row) => row.revoked_at === null,
      );
      expect(open).toHaveLength(1);
      expect(await externalIdentitiesOf(user.id)).toHaveLength(1);
    });
  });

  describe('AC-2 an Unverified account is linked', () => {
    it('revokes the old session, removes the password and verifies the email (AC-2)', async () => {
      const user = await createUser({
        passwordHash: `fake$${PASSWORD}`,
        verified: false,
      });
      const earlier = await passwordSignIn(user.email, PASSWORD);
      expect(earlier.status).toBe(200);
      expect((await protectedRoute(earlier.body.accessToken)).status).toBe(200);
      google.claims = googleClaims({ email: user.email });

      const linked = await googleSignIn();

      expect(linked.status).toBe(200);
      expect(linked.body.isNewAccount).toBe(false);
      const oldAccess = await protectedRoute(earlier.body.accessToken);
      expect(oldAccess.status).toBe(401);
      expect(oldAccess.body).toEqual({ code: 'session_invalid' });
      const oldRefresh = await refresh(earlier.body.refreshToken);
      expect(oldRefresh.status).toBe(401);
      expect(oldRefresh.body).toEqual({ code: 'session_invalid' });
      const password = await passwordSignIn(user.email, PASSWORD);
      expect(password.status).toBe(401);
      expect(password.body).toEqual({ code: 'invalid_credentials' });
      const stored = await userRow(user.id);
      expect(stored.password_hash).toBeNull();
      expect(stored.email_verified_at).toEqual(START);
      expect((await protectedRoute(linked.body.accessToken)).status).toBe(200);
    });

    it('keeps password sign-in working for a Verified account (AC-2)', async () => {
      const user = await createUser({ passwordHash: `fake$${PASSWORD}` });
      google.claims = googleClaims({ email: user.email });

      const linked = await googleSignIn();
      const password = await passwordSignIn(user.email, PASSWORD);

      expect(linked.status).toBe(200);
      expect(password.status).toBe(200);
    });
  });

  describe('AC-6 a Google-only account answers password sign-in like a wrong password', () => {
    async function wrongPasswordBody(): Promise<string> {
      const other = await createUser({ passwordHash: `fake$${PASSWORD}` });
      return (await passwordSignIn(other.email, 'Wrong-Passw0rd!')).text;
    }

    it('answers the same 401 and counts one account failure for an account created through Google (AC-6)', async () => {
      const email = uniqueTestEmail();
      google.claims = googleClaims({ email });
      expect((await googleSignIn()).status).toBe(200);
      await userByEmailNormalized(email);
      const expected = await wrongPasswordBody();

      const response = await passwordSignIn(email, 'Any-Passw0rd!');

      expect(response.status).toBe(401);
      expect(response.text).toBe(expected);
      expect(
        (await counterRow('account', email.toLowerCase()))?.failure_count,
      ).toBe(1);
    });

    it('answers the same 401 and counts one account failure for an account linked from Unverified (AC-6)', async () => {
      const user = await createUser({
        passwordHash: `fake$${PASSWORD}`,
        verified: false,
      });
      google.claims = googleClaims({ email: user.email });
      expect((await googleSignIn()).status).toBe(200);
      const expected = await wrongPasswordBody();

      const response = await passwordSignIn(user.email, PASSWORD);

      expect(response.status).toBe(401);
      expect(response.text).toBe(expected);
      expect(
        (await counterRow('account', user.email.toLowerCase()))?.failure_count,
      ).toBe(1);
    });
  });

  describe('AC-7 a Google-only account can set a password by the reset flow', () => {
    it('answers 204 with an event, mails a working link, sets the password and keeps the Google link (AC-7)', async () => {
      const email = uniqueTestEmail();
      const sub = `sub-${randomUUID()}`;
      google.claims = googleClaims({ sub, email });
      expect((await googleSignIn()).status).toBe(200);
      const user = (await userByEmailNormalized(email))!;
      const identitiesBefore = await externalIdentitiesOf(user.id);

      const requested = await request(app.getHttpServer())
        .post(RESET)
        .set('X-Client-Ip', uniqueClientIp())
        .send({ email });

      expect(requested.status).toBe(204);
      expect(requested.text).toBe('');
      expect(await passwordResetEventRows(user.id)).toHaveLength(1);
      const issue = app.get(IssuePasswordResetEmail, { strict: false });
      await expect(
        issue.execute({ userId: user.id, locale: 'en' }),
      ).resolves.toBe('sent');
      const messages = await findMessagesTo(email);
      expect(messages).toHaveLength(1);
      const link = RESET_LINK.exec(messages[0]!.Text);
      expect(link).not.toBeNull();

      const confirmed = await request(app.getHttpServer()).post(CONFIRM).send({
        token: link![1],
        password: NEW_PASSWORD,
        passwordConfirmation: NEW_PASSWORD,
      });

      expect(confirmed.status).toBe(204);
      expect(await externalIdentitiesOf(user.id)).toEqual(identitiesBefore);
      const password = await passwordSignIn(email, NEW_PASSWORD);
      expect(password.status).toBe(200);
      google.claims = googleClaims({ sub, email: uniqueTestEmail() });
      const again = await googleSignIn();
      expect(again.status).toBe(200);
      expect(again.body.isNewAccount).toBe(false);
    });
  });
});
