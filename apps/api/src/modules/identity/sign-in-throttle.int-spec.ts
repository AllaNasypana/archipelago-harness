import { setTimeout as sleep } from 'node:timers/promises';
import {
  compileIdentityTestModule,
  type IdentityTestApp,
} from '../../../test/support/identity-test-module.js';
import {
  cleanIdentity,
  closeIdentityDb,
  createUser,
  db,
  setPasswordHash,
  uniqueTestEmail,
} from '../../../test/support/identity-fixtures.js';
import {
  counterRow,
  counterRowCount,
  insertCounter,
  insertExpiredCounters,
  uniqueClientIp,
} from '../../../test/support/throttle-fixtures.js';
import { InvalidCredentialsError, ThrottledError } from './domain/errors.js';

const START = new Date('2026-01-01T00:00:00.000Z');
const at = (ms: number): Date => new Date(START.getTime() + ms);

describe('sign-in throttle against the database (US-01-12-api, A5)', () => {
  let app: IdentityTestApp;

  beforeEach(async () => {
    app = await compileIdentityTestModule();
    app.clock.set(START);
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.close();
  });

  afterAll(closeIdentityDb);

  async function account(password = 'pw') {
    const user = await createUser({
      passwordHash: await app.hasher.hash(password),
    });
    return { ...user, password };
  }

  const attempt = (email: string, password: string, clientKey: string) =>
    app.signIn.execute({ email, password, clientKey });

  const outcomes = (results: PromiseSettledResult<unknown>[]) => ({
    invalid: results.filter(
      (r) =>
        r.status === 'rejected' && r.reason instanceof InvalidCredentialsError,
    ).length,
    throttled: results.filter(
      (r) => r.status === 'rejected' && r.reason instanceof ThrottledError,
    ).length,
    other: results.filter(
      (r) =>
        r.status === 'rejected' &&
        !(r.reason instanceof InvalidCredentialsError) &&
        !(r.reason instanceof ThrottledError),
    ),
  });

  describe('AC-6 (a): ten concurrent wrong passwords', () => {
    it('verifies exactly freeFailures + 1, refuses the rest without a lookup, and counts 6 in both scopes', async () => {
      const { email } = await account();
      const ip = uniqueClientIp();
      app.hasher.beforeVerifyResolves = () => sleep(50);
      const lookups = vi.spyOn(app.accounts, 'findCredentials');

      const results = await Promise.allSettled(
        Array.from({ length: 10 }, () => attempt(email, 'wrong', ip)),
      );

      const { invalid, throttled, other } = outcomes(results);
      expect(other).toEqual([]);
      expect({ invalid, throttled }).toEqual({ invalid: 6, throttled: 4 });
      expect(app.hasher.verifyCalls).toHaveLength(6);
      expect(lookups).toHaveBeenCalledTimes(6);
      expect(
        (await counterRow('account', email.toLowerCase()))?.failure_count,
      ).toBe(6);
      expect((await counterRow('client', ip))?.failure_count).toBe(6);
    });
  });

  describe('AC-6 (b): up to the free failures', () => {
    it.each([5, 3])(
      'verifies all %i concurrent attempts and raises each counter by exactly that many',
      async (n) => {
        const { email } = await account();
        const ip = uniqueClientIp();
        app.hasher.beforeVerifyResolves = () => sleep(50);

        const results = await Promise.allSettled(
          Array.from({ length: n }, () => attempt(email, 'wrong', ip)),
        );

        expect(outcomes(results)).toMatchObject({
          invalid: n,
          throttled: 0,
          other: [],
        });
        expect(app.hasher.verifyCalls).toHaveLength(n);
        expect(
          (await counterRow('account', email.toLowerCase()))?.failure_count,
        ).toBe(n);
        expect((await counterRow('client', ip))?.failure_count).toBe(n);
      },
    );
  });

  describe('AC-6 (c): different keys while expired rows exist', () => {
    it('counts every failure, ends in no 5xx, and removes the expired rows', async () => {
      await insertExpiredCounters(150, app.clock.now());
      const keys = Array.from({ length: 10 }, () => ({
        email: uniqueTestEmail(),
        ip: uniqueClientIp(),
      }));
      app.hasher.beforeVerifyResolves = () => sleep(20);

      const results = await Promise.allSettled(
        keys.map(({ email, ip }) => attempt(email, 'wrong', ip)),
      );

      expect(outcomes(results)).toMatchObject({
        invalid: 10,
        throttled: 0,
        other: [],
      });
      for (const { email, ip } of keys) {
        expect(
          (await counterRow('account', email.toLowerCase()))?.failure_count,
        ).toBe(1);
        expect((await counterRow('client', ip))?.failure_count).toBe(1);
      }
      expect(await counterRowCount()).toBe(20);
    });
  });

  describe('AC-3: success clears the account and releases the client reservation', () => {
    it('deletes the account row and leaves the client count, wait and expiry as before the attempt', async () => {
      const { email, password } = await account();
      const ip = uniqueClientIp();
      for (let i = 0; i < 3; i += 1) {
        await expect(
          attempt(uniqueTestEmail(), 'x', ip),
        ).rejects.toBeInstanceOf(InvalidCredentialsError);
      }
      for (let i = 0; i < 2; i += 1) {
        await expect(attempt(email, 'wrong', ip)).rejects.toBeInstanceOf(
          InvalidCredentialsError,
        );
      }
      const before = (await counterRow('client', ip))!;
      expect(before.failure_count).toBe(5);
      app.clock.advance(10_000);

      await expect(attempt(email, password, ip)).resolves.toMatchObject({
        accessToken: expect.any(String),
      });

      expect(await counterRow('account', email.toLowerCase())).toBeUndefined();
      const after = (await counterRow('client', ip))!;
      expect(after).toEqual(before);
    });

    it('keeps both reservations as failures when the password changed after the verify (F11)', async () => {
      const { id, email, password } = await account();
      const ip = uniqueClientIp();
      app.hasher.beforeVerifyResolves = () =>
        setPasswordHash(id, 'fake$changed-elsewhere');

      await expect(attempt(email, password, ip)).rejects.toBeInstanceOf(
        InvalidCredentialsError,
      );

      expect(
        (await counterRow('account', email.toLowerCase()))?.failure_count,
      ).toBe(1);
      expect((await counterRow('client', ip))?.failure_count).toBe(1);
    });
  });

  describe('release after an unexpected error (A2)', () => {
    it('rethrows the error and puts fresh rows back at count 0 with their original times', async () => {
      const { email } = await account();
      const ip = uniqueClientIp();
      app.hasher.beforeVerifyResolves = () => Promise.reject(new Error('boom'));

      await expect(attempt(email, 'wrong', ip)).rejects.toThrow('boom');

      for (const [scope, value] of [
        ['account', email.toLowerCase()],
        ['client', ip],
      ] as const) {
        expect(await counterRow(scope, value)).toMatchObject({
          failure_count: 0,
          last_failure_at: START,
          wait_until: START,
          expires_at: at(900_000),
        });
      }
    });

    it('puts existing rows back exactly as they were', async () => {
      const { email } = await account();
      const ip = uniqueClientIp();
      const base = {
        lastFailureAt: at(-60_000),
        waitUntil: at(-60_000),
        expiresAt: at(840_000),
      };
      await insertCounter({
        scope: 'account',
        value: email.toLowerCase(),
        failureCount: 2,
        ...base,
      });
      await insertCounter({
        scope: 'client',
        value: ip,
        failureCount: 3,
        ...base,
      });
      app.hasher.beforeVerifyResolves = () => Promise.reject(new Error('boom'));

      await expect(attempt(email, 'wrong', ip)).rejects.toThrow('boom');

      for (const [scope, value, count] of [
        ['account', email.toLowerCase(), 2],
        ['client', ip, 3],
      ] as const) {
        expect(await counterRow(scope, value)).toMatchObject({
          failure_count: count,
          last_failure_at: base.lastFailureAt,
          wait_until: base.waitUntil,
          expires_at: base.expiresAt,
        });
      }
    });

    it('does nothing, and does not throw, when the account row was deleted during the verify (F11)', async () => {
      const { email } = await account();
      const ip = uniqueClientIp();
      app.hasher.beforeVerifyResolves = async () => {
        await db().query('DELETE FROM app.throttle_counters');
        throw new Error('boom');
      };

      await expect(attempt(email, 'wrong', ip)).rejects.toThrow('boom');

      expect(await counterRowCount()).toBe(0);
    });

    it('leaves a recreated row alone when the account row was deleted and recreated during the verify (F11)', async () => {
      const { email } = await account();
      const ip = uniqueClientIp();
      app.hasher.beforeVerifyResolves = async () => {
        await db().query(
          `DELETE FROM app.throttle_counters WHERE scope = 'account'`,
        );
        await insertCounter({
          scope: 'account',
          value: email.toLowerCase(),
          failureCount: 1,
          lastFailureAt: START,
          waitUntil: START,
          expiresAt: at(900_000),
        });
        throw new Error('boom');
      };

      await expect(attempt(email, 'wrong', ip)).rejects.toThrow('boom');

      expect(
        (await counterRow('account', email.toLowerCase()))?.failure_count,
      ).toBe(1);
    });
  });

  describe('lock order (F2)', () => {
    it('never deadlocks when successes and failures run together for one email and IP', async () => {
      const { email, password } = await account();
      const ip = uniqueClientIp();

      for (let round = 0; round < 10; round += 1) {
        const results = await Promise.allSettled([
          attempt(email, password, ip),
          attempt(email, 'wrong', ip),
          attempt(email, 'wrong', ip),
          attempt(email, password, ip),
        ]);

        const failed = results.filter(
          (r) =>
            r.status === 'rejected' &&
            !(r.reason instanceof InvalidCredentialsError) &&
            !(r.reason instanceof ThrottledError),
        );
        expect(failed).toEqual([]);
      }
      // Every admitted attempt leaves the client row behind (a success only releases it).
      expect(await counterRow('client', ip)).toBeDefined();
    });
  });
});
