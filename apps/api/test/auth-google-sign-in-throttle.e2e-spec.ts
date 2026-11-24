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
  uniqueTestEmail,
} from './support/identity-fixtures.js';
import { userByEmailNormalized } from './support/registration-fixtures.js';
import { uniqueClientIp } from './support/throttle-fixtures.js';

const GOOGLE_SIGN_IN = '/api/v1/auth/google/sign-in';
const START = new Date('2026-01-01T00:00:00.000Z');

describe('google sign-in throttle (e2e, US-01-16-api AC-5)', () => {
  let app: INestApplication;
  let clock: FakeClock;
  let google: FakeGoogleIdentityProvider;

  beforeAll(async () => {
    clock = new FakeClock(START);
    google = new FakeGoogleIdentityProvider();
    app = await createE2eApp({ clock, google });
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

  const signIn = (ip: string) =>
    request(app.getHttpServer())
      .post(GOOGLE_SIGN_IN)
      .set('X-Client-Ip', ip)
      .send({
        code: GOOGLE_CODE,
        codeVerifier: GOOGLE_CODE_VERIFIER,
        nonce: GOOGLE_NONCE,
      });

  /** Each call is a counted failure: Google refuses the code (401). */
  async function failures(ip: string, n: number) {
    google.failure = new GoogleSignInFailedError('exchange_failed');
    for (let i = 0; i < n; i += 1) {
      const response = await signIn(ip);
      expect(response.status).toBe(401);
    }
    google.failure = null;
  }

  it('answers 429 rate_limited after eleven counted failures, with an integer Retry-After, and never calls Google for it (AC-5)', async () => {
    const ip = uniqueClientIp();
    await failures(ip, 11);
    expect(google.calls).toHaveLength(11);

    const refused = await signIn(ip);

    expect(refused.status).toBe(429);
    expect(refused.body).toEqual({ code: 'rate_limited' });
    expect(refused.headers['retry-after']).toMatch(/^[1-9]\d*$/);
    expect(google.calls).toHaveLength(11);
  });

  it('admits the client again once Retry-After has passed (AC-5)', async () => {
    const ip = uniqueClientIp();
    await failures(ip, 11);
    const refused = await signIn(ip);
    expect(refused.status).toBe(429);
    clock.advance(Number(refused.headers['retry-after']) * 1000);
    const email = uniqueTestEmail();
    google.claims = googleClaims({ email });

    const admitted = await signIn(ip);
    await userByEmailNormalized(email);

    expect(admitted.status).toBe(200);
  });

  it('does not throttle another client while the first waits (AC-5)', async () => {
    const ip = uniqueClientIp();
    await failures(ip, 11);
    const email = uniqueTestEmail();
    google.claims = googleClaims({ email });

    const blocked = await signIn(ip);
    const other = await signIn(uniqueClientIp());
    await userByEmailNormalized(email);

    expect(blocked.status).toBe(429);
    expect(other.status).toBe(200);
  });

  it('does not count a success against the client (AC-5)', async () => {
    const ip = uniqueClientIp();
    await failures(ip, 10);
    const email = uniqueTestEmail();
    google.claims = googleClaims({ email });

    const success = await signIn(ip);
    await userByEmailNormalized(email);
    google.claims = null;
    google.failure = new GoogleSignInFailedError('exchange_failed');
    const next = await signIn(ip);

    expect(success.status).toBe(200);
    expect(success.body.isNewAccount).toBe(true);
    expect(next.status).toBe(401);

    google.failure = null;
    const callsBefore = google.calls.length;
    const refused = await signIn(ip);

    expect(refused.status).toBe(429);
    expect(google.calls).toHaveLength(callsBefore);
  });

  it('counts the same number of failures before 429 with a success in between (AC-5)', async () => {
    const ip = uniqueClientIp();
    await failures(ip, 5);
    const email = uniqueTestEmail();
    google.claims = googleClaims({ email });

    const success = await signIn(ip);
    await userByEmailNormalized(email);
    google.claims = null;
    await failures(ip, 6);
    const callsBefore = google.calls.length;
    const refused = await signIn(ip);

    expect(success.status).toBe(200);
    expect(refused.status).toBe(429);
    expect(refused.body).toEqual({ code: 'rate_limited' });
    expect(refused.headers['retry-after']).toMatch(/^[1-9]\d*$/);
    expect(google.calls).toHaveLength(callsBefore);
  });

  it('does not count a 400 body: it never reaches Google or the counter (AC-5, AC-7)', async () => {
    const ip = uniqueClientIp();
    for (let i = 0; i < 12; i += 1) {
      const response = await request(app.getHttpServer())
        .post(GOOGLE_SIGN_IN)
        .set('X-Client-Ip', ip)
        .send({ code: '' });
      expect(response.status).toBe(400);
    }
    const email = uniqueTestEmail();
    google.claims = googleClaims({ email });

    const admitted = await signIn(ip);
    await userByEmailNormalized(email);

    expect(admitted.status).toBe(200);
  });

  it('keeps the sign-in and registration counters of the same client apart (AC-5)', async () => {
    const ip = uniqueClientIp();
    await failures(ip, 11);
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/sign-in')
      .set('X-Client-Ip', ip)
      .send({ email: 'nobody@test.archipelago.local', password: 'x' });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ code: 'invalid_credentials' });
  });
});
