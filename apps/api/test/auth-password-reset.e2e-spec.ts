import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import {
  cleanIdentity,
  closeIdentityDb,
  createUser,
  passwordResetEventCount,
  passwordResetEventRows,
  uniqueTestEmail,
} from './support/identity-fixtures.js';
import { captureLogs, type LogCapture } from './support/log-capture.js';
import {
  counterRowCount,
  insertCounter,
  PASSWORD_RESET_POLICY,
  uniqueClientIp,
} from './support/throttle-fixtures.js';

const RESET = '/api/v1/auth/password-reset';
const START = new Date('2026-01-01T00:00:00.000Z');
const at = (ms: number): Date => new Date(START.getTime() + ms);
const STANDARD_LOG_FIELDS = ['level', 'message', 'context', 'timestamp'];

describe('POST /api/v1/auth/password-reset (e2e, US-01-09-api)', () => {
  let app: INestApplication;
  let clock: FakeClock;
  let logs: LogCapture;

  beforeAll(async () => {
    clock = new FakeClock(START);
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

  const reset = (body: unknown, ip: string = uniqueClientIp()) =>
    request(app.getHttpServer())
      .post(RESET)
      .set('X-Client-Ip', ip)
      .send(body as object);
  const withoutDate = (headers: Record<string, unknown>) => {
    const { date: _date, ...rest } = headers;
    return rest;
  };

  describe('the answer is the same for every account state (AC-1)', () => {
    it('answers 204 with an empty body and equal headers for a Verified, an Unverified and an unknown account (AC-1)', async () => {
      const verified = await createUser({ passwordHash: 'x' });
      const unverified = await createUser({
        passwordHash: 'x',
        verified: false,
      });
      const unknown = uniqueTestEmail();

      const responses = [
        await reset({ email: verified.email }),
        await reset({ email: unverified.email }),
        await reset({ email: unknown }),
      ];

      for (const response of responses) {
        expect(response.status).toBe(204);
        expect(response.text).toBe('');
      }
      const [first, ...others] = responses.map((r) => withoutDate(r.headers));
      for (const headers of others) expect(headers).toEqual(first);
      expect(Object.keys(first!)).not.toContain('retry-after');
    });

    it('carries no account data in the body or the headers (AC-1)', async () => {
      const user = await createUser({ passwordHash: 'x' });

      const response = await reset({ email: user.email });

      expect(response.status).toBe(204);
      const everything = JSON.stringify([response.body, response.headers]);
      expect(everything).not.toContain(user.email);
      expect(everything).not.toContain(user.id);
    });

    it('writes one event for the known account, none for the unknown one, and no log line (AC-1, AC-2)', async () => {
      const user = await createUser({ passwordHash: 'x' });
      const before = await passwordResetEventCount();

      await reset({ email: user.email, locale: 'uk' });
      await reset({ email: uniqueTestEmail() });

      expect(await passwordResetEventRows(user.id)).toHaveLength(1);
      expect(await passwordResetEventCount()).toBe(before + 1);
      expect(logs.entries()).toEqual([]);
    });
  });

  describe('the 60 s cooldown (AC-5)', () => {
    it('answers 429 rate_limited with Retry-After 50 for the same email upper-cased and padded from another client, and writes no log line (AC-5)', async () => {
      const user = await createUser({ passwordHash: 'x' });
      expect((await reset({ email: user.email })).status).toBe(204);
      clock.advance(10_000);
      logs.clear();

      const response = await reset({ email: `  ${user.email.toUpperCase()} ` });

      expect(response.status).toBe(429);
      expect(response.body).toEqual({ code: 'rate_limited' });
      expect(response.headers['retry-after']).toBe('50');
      expect(logs.entries()).toEqual([]);
      expect(await passwordResetEventRows(user.id)).toHaveLength(1);
    });

    it('answers an unknown email with the identical status, body and Retry-After (AC-5, D-01-33)', async () => {
      const email = uniqueTestEmail();
      expect((await reset({ email })).status).toBe(204);
      clock.advance(10_000);

      const response = await reset({ email: `  ${email.toUpperCase()} ` });

      expect(response.status).toBe(429);
      expect(response.body).toEqual({ code: 'rate_limited' });
      expect(response.headers['retry-after']).toBe('50');
    });

    it('accepts the request again 60 s later (AC-5)', async () => {
      const user = await createUser({ passwordHash: 'x' });
      await reset({ email: user.email });
      clock.advance(60_000);

      const response = await reset({ email: user.email });

      expect(response.status).toBe(204);
      expect(await passwordResetEventRows(user.id)).toHaveLength(2);
    });
  });

  describe('the password_reset throttle (AC-6)', () => {
    const seedWait = (email: string) =>
      insertCounter({
        scope: 'account',
        value: email.trim().toLowerCase(),
        failureCount: 6,
        lastFailureAt: at(-300_000),
        waitUntil: at(600_000),
        expiresAt: at(3_000_000),
        policy: PASSWORD_RESET_POLICY,
      });

    it('answers 429 with the remaining wait, identical for a known and an unknown email (AC-6, D-01-33)', async () => {
      const user = await createUser({ passwordHash: 'x' });
      const unknown = uniqueTestEmail();
      await seedWait(user.email);
      await seedWait(unknown);

      const knownResponse = await reset({ email: user.email });
      const unknownResponse = await reset({ email: unknown });

      for (const response of [knownResponse, unknownResponse]) {
        expect(response.status).toBe(429);
        expect(response.body).toEqual({ code: 'rate_limited' });
        expect(response.headers['retry-after']).toBe('600');
      }
    });

    it('writes exactly one warn line with scope, failureCount and retryAfterSeconds only, and no user id or email (AC-6, ADR-007, NFR-004)', async () => {
      const user = await createUser({ passwordHash: 'x' });
      await seedWait(user.email);

      await reset({ email: user.email });

      const warnings = logs
        .entries()
        .filter((entry) => entry.message === 'password reset throttled');
      expect(warnings).toHaveLength(1);
      expect(warnings[0]).toMatchObject({
        level: 'warn',
        scope: 'account',
        failureCount: 6,
        retryAfterSeconds: 600,
      });
      expect(
        Object.keys(warnings[0]!).filter(
          (key) => !STANDARD_LOG_FIELDS.includes(key),
        ),
      ).toEqual(['scope', 'failureCount', 'retryAfterSeconds']);
      expect(logs.raw()).not.toContain(user.id);
      expect(logs.raw()).not.toContain(user.email);
    });

    it('enqueues no event and changes no counter on a throttle refusal (AC-6)', async () => {
      const user = await createUser({ passwordHash: 'x' });
      await seedWait(user.email);
      const rowsBefore = await counterRowCount();

      const response = await reset({ email: user.email });

      expect(response.status).toBe(429);
      expect(await passwordResetEventRows(user.id)).toEqual([]);
      expect(await counterRowCount()).toBe(rowsBefore);
    });
  });

  describe('validation (AC-7)', () => {
    it.each([
      ['a malformed email', { email: 'not-an-email' }],
      ['an extra property', { email: 'a@b.co', extra: 1 }],
      ['a missing email', {}],
    ])(
      'answers 400 validation_failed with fieldErrors for %s and touches no counter or event (AC-7)',
      async (_name, body) => {
        const rowsBefore = await counterRowCount();
        const eventsBefore = await passwordResetEventCount();

        const response = await reset(body);

        expect(response.status).toBe(400);
        expect(response.body.code).toBe('validation_failed');
        expect(response.body.fieldErrors).toBeDefined();
        expect(response.headers['retry-after']).toBeUndefined();
        expect(await counterRowCount()).toBe(rowsBefore);
        expect(await passwordResetEventCount()).toBe(eventsBefore);
      },
    );
  });
});
