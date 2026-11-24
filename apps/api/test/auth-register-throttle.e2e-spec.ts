import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import {
  cleanIdentity,
  closeIdentityDb,
  createUser,
  uniqueTestEmail,
} from './support/identity-fixtures.js';
import { captureLogs, type LogCapture } from './support/log-capture.js';
import {
  REGISTRATION_POLICY,
  rowCounts,
  userByEmailNormalized,
  validRegistration,
} from './support/registration-fixtures.js';
import {
  counterRow,
  insertCounter,
  throttleKeyHash,
  uniqueClientIp,
} from './support/throttle-fixtures.js';

const REGISTER = '/api/v1/auth/register';
const START = new Date('2026-01-01T00:00:00.000Z');
const at = (ms: number): Date => new Date(START.getTime() + ms);

describe('registration throttle (e2e, US-01-03-api AC-4)', () => {
  let app: INestApplication;
  let clock: FakeClock;
  let hasher: FakePasswordHasher;
  let logs: LogCapture;

  beforeAll(async () => {
    clock = new FakeClock(START);
    hasher = new FakePasswordHasher();
    app = await createE2eApp({ clock, hasher });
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
    hasher.hashCalls.length = 0;
    logs.clear();
  });

  afterEach(cleanIdentity);

  const register = (body: unknown, ip?: string) => {
    const call = request(app.getHttpServer()).post(REGISTER);
    if (ip !== undefined) call.set('X-Client-Ip', ip);
    return call.send(body as object);
  };

  const throttledLines = () =>
    logs
      .entries()
      .filter((entry) => entry.message === 'registration throttled');

  /** Answers 409 each time: the email belongs to an existing account. */
  async function duplicates(email: string, ip: string, n: number) {
    for (let i = 0; i < n; i += 1) {
      const response = await register(validRegistration({ email }), ip);
      expect(response.status).toBe(409);
    }
  }

  const clientCounter = (ip: string) =>
    counterRow('client', ip, REGISTRATION_POLICY);

  it('answers 429 rate_limited after eleven counted 409s, with an integer Retry-After, nothing computed or written, the counter untouched and one warn line', async () => {
    const existing = await createUser({ passwordHash: 'fake$pw' });
    const ip = uniqueClientIp();
    await duplicates(existing.email, ip, 11);
    const hashesBefore = hasher.hashCalls.length;
    const counterBefore = await clientCounter(ip);
    const countsBefore = await rowCounts();
    const email = uniqueTestEmail();
    logs.clear();

    const refused = await register(validRegistration({ email }), ip);

    expect(refused.status).toBe(429);
    expect(refused.body).toEqual({ code: 'rate_limited' });
    expect(refused.headers['retry-after']).toMatch(/^[1-9]\d*$/);
    expect(hasher.hashCalls).toHaveLength(hashesBefore);
    expect(await rowCounts()).toEqual(countsBefore);
    expect(await clientCounter(ip)).toEqual(counterBefore);
    const lines = throttledLines();
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({
      level: 'warn',
      message: 'registration throttled',
      scope: 'client',
      failureCount: 11,
      retryAfterSeconds: Number(refused.headers['retry-after']),
    });
    const raw = logs.raw();
    for (const secret of [email, ip, throttleKeyHash(ip)]) {
      expect(raw).not.toContain(secret);
    }
  });

  it('admits the client again once Retry-After has passed', async () => {
    const existing = await createUser({ passwordHash: 'fake$pw' });
    const ip = uniqueClientIp();
    await duplicates(existing.email, ip, 11);
    const refused = await register(validRegistration(), ip);
    expect(refused.status).toBe(429);

    clock.advance(Number(refused.headers['retry-after']) * 1000);
    const email = uniqueTestEmail();
    const admitted = await register(validRegistration({ email }), ip);
    await userByEmailNormalized(email);

    expect(admitted.status).toBe(201);
  });

  it('never counts a 400 and leaves the counter absent', async () => {
    const ip = uniqueClientIp();

    const response = await register(validRegistration({ fullName: 'A' }), ip);

    expect(response.status).toBe(400);
    expect(await clientCounter(ip)).toBeUndefined();
  });

  it('never counts a 201 and keeps the failures made earlier', async () => {
    const existing = await createUser({ passwordHash: 'fake$pw' });
    const ip = uniqueClientIp();
    await duplicates(existing.email, ip, 3);
    const email = uniqueTestEmail();

    const created = await register(validRegistration({ email }), ip);
    await userByEmailNormalized(email);

    expect(created.status).toBe(201);
    expect((await clientCounter(ip))?.failure_count).toBe(3);
  });

  it('does not throttle a second client while the first waits', async () => {
    const ip = uniqueClientIp();
    await insertCounter({
      policy: REGISTRATION_POLICY,
      scope: 'client',
      value: ip,
      failureCount: 11,
      lastFailureAt: START,
      waitUntil: at(60_000),
      expiresAt: at(900_000),
    });
    const email = uniqueTestEmail();

    const blocked = await register(validRegistration(), ip);
    const other = await register(
      validRegistration({ email }),
      uniqueClientIp(),
    );
    await userByEmailNormalized(email);

    expect(blocked.status).toBe(429);
    expect(blocked.headers['retry-after']).toBe('60');
    expect(other.status).toBe(201);
  });

  it('shares one unknown bucket when the header is missing', async () => {
    await insertCounter({
      policy: REGISTRATION_POLICY,
      scope: 'client',
      value: 'unknown',
      failureCount: 11,
      lastFailureAt: START,
      waitUntil: at(60_000),
      expiresAt: at(900_000),
    });

    const response = await register(validRegistration());

    expect(response.status).toBe(429);
    expect(response.body).toEqual({ code: 'rate_limited' });
    expect(response.headers['retry-after']).toBe('60');
  });

  it('keeps the sign-in counters of the same client apart from the registration counters', async () => {
    const existing = await createUser({ passwordHash: 'fake$pw' });
    const ip = uniqueClientIp();

    await duplicates(existing.email, ip, 1);

    expect(await counterRow('client', ip)).toBeUndefined();
    expect((await clientCounter(ip))?.failure_count).toBe(1);
  });
});
