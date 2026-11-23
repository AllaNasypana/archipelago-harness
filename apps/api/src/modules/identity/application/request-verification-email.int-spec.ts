import {
  compileIdentityTestModule,
  type IdentityTestApp,
} from '../../../../test/support/identity-test-module.js';
import {
  cleanIdentity,
  closeIdentityDb,
  createUser,
  setVerificationEmailRequestedAt,
  verificationEmailRequestedAt,
  verificationEventRows,
} from '../../../../test/support/identity-fixtures.js';
import {
  counterRow,
  counterRowCount,
  insertCounter,
  uniqueClientIp,
  VERIFICATION_RESEND_POLICY,
} from '../../../../test/support/throttle-fixtures.js';
import {
  ThrottledError,
  VerificationEmailCooldownError,
} from '../domain/errors.js';

const START = new Date('2026-03-10T12:00:00.000Z');
const at = (ms: number): Date => new Date(START.getTime() + ms);

describe('RequestVerificationEmail (integration)', () => {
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

  const unverified = () => createUser({ verified: false });
  const resend = (userId: string, clientKey: string, locale?: unknown) =>
    app.requestVerificationEmail.execute({ userId, clientKey, locale });
  const accountCounter = (userId: string) =>
    counterRow('account', userId, VERIFICATION_RESEND_POLICY);
  const clientCounter = (clientKey: string) =>
    counterRow('client', clientKey, VERIFICATION_RESEND_POLICY);

  describe('an accepted resend (AC-1)', () => {
    it('commits the request time and one outbox event with the user id and locale together (AC-1)', async () => {
      const user = await unverified();

      await resend(user.id, uniqueClientIp(), 'uk');

      expect(await verificationEmailRequestedAt(user.id)).toEqual(START);
      const rows = await verificationEventRows(user.id);
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({
        type: 'identity.verification_email_requested',
        ids: { userId: user.id },
        locale: 'uk',
        status: 'PENDING',
      });
    });

    it.each([42, 'fr', null, undefined])(
      'stores the locale en for %j (AC-1, C6)',
      async (locale) => {
        const user = await unverified();

        await resend(user.id, uniqueClientIp(), locale);

        expect((await verificationEventRows(user.id))[0]!.locale).toBe('en');
      },
    );

    it('counts the accepted resend in both scopes and never clears it (AC-3)', async () => {
      const user = await unverified();
      const client = uniqueClientIp();

      await resend(user.id, client);

      expect((await accountCounter(user.id))?.failure_count).toBe(1);
      expect((await clientCounter(client))?.failure_count).toBe(1);
    });
  });

  describe('a refusal changes nothing (AC-2)', () => {
    it('rolls the reservation back with the cooldown refusal: no counter row, no event, no new time (AC-2)', async () => {
      const user = await unverified();
      const client = uniqueClientIp();
      await setVerificationEmailRequestedAt(user.id, at(-10_000));
      const rowsBefore = await counterRowCount();

      const error: unknown = await resend(user.id, client).catch(
        (caught: unknown) => caught,
      );

      expect(error).toBeInstanceOf(VerificationEmailCooldownError);
      expect((error as VerificationEmailCooldownError).retryAfterSeconds).toBe(
        50,
      );
      expect(await accountCounter(user.id)).toBeUndefined();
      expect(await clientCounter(client)).toBeUndefined();
      expect(await counterRowCount()).toBe(rowsBefore);
      expect(await verificationEventRows(user.id)).toEqual([]);
      expect(await verificationEmailRequestedAt(user.id)).toEqual(at(-10_000));
    });

    it('leaves existing counters of both scopes as they were (AC-2)', async () => {
      const user = await unverified();
      const client = uniqueClientIp();
      await setVerificationEmailRequestedAt(user.id, at(-10_000));
      const seeded = {
        failureCount: 2,
        lastFailureAt: at(-100_000),
        waitUntil: at(-100_000),
        expiresAt: at(3_000_000),
        policy: VERIFICATION_RESEND_POLICY,
      };
      await insertCounter({ scope: 'account', value: user.id, ...seeded });
      await insertCounter({ scope: 'client', value: client, ...seeded });
      const before = [
        await accountCounter(user.id),
        await clientCounter(client),
      ];

      await expect(resend(user.id, client)).rejects.toBeInstanceOf(
        VerificationEmailCooldownError,
      );

      expect([
        await accountCounter(user.id),
        await clientCounter(client),
      ]).toEqual(before);
    });
  });

  describe('the throttle policy (AC-3)', () => {
    it('waits 900 s after the 6th accepted resend, refuses the 7th with 840 s, and doubles the wait afterwards (AC-3)', async () => {
      const user = await unverified();
      const client = uniqueClientIp();
      for (let n = 1; n <= 5; n += 1) {
        await resend(user.id, client);
        const row = await accountCounter(user.id);
        expect(row?.failure_count).toBe(n);
        expect(row?.wait_until).toEqual(app.clock.now());
        app.clock.advance(60_000);
      }

      await resend(user.id, client);
      const sixthAt = app.clock.now();
      expect((await accountCounter(user.id))?.wait_until).toEqual(
        new Date(sixthAt.getTime() + 900_000),
      );

      app.clock.advance(60_000);
      const error: unknown = await resend(user.id, client).catch(
        (caught: unknown) => caught,
      );
      expect(error).toBeInstanceOf(ThrottledError);
      expect(error).toMatchObject({
        scope: 'account',
        retryAfterSeconds: 840,
      });
      expect((await accountCounter(user.id))?.failure_count).toBe(6);

      app.clock.set(new Date(sixthAt.getTime() + 900_000));
      await resend(user.id, client);
      const row = await accountCounter(user.id);
      expect(row?.failure_count).toBe(7);
      expect(row?.wait_until).toEqual(
        new Date(app.clock.now().getTime() + 1_800_000),
      );
    });

    it('caps the wait at 3600 s (AC-3)', async () => {
      const user = await unverified();
      await insertCounter({
        scope: 'account',
        value: user.id,
        failureCount: 20,
        lastFailureAt: at(-4_000),
        waitUntil: at(-100),
        expiresAt: at(1_000),
        policy: VERIFICATION_RESEND_POLICY,
      });

      await resend(user.id, uniqueClientIp());

      const row = await accountCounter(user.id);
      expect(row?.failure_count).toBe(21);
      expect(row?.wait_until).toEqual(at(3_600_000));
    });

    it('starts the client wait at the 21st accepted resend and refuses the next user with scope client (AC-3)', async () => {
      const client = uniqueClientIp();
      const users = await Promise.all(
        Array.from({ length: 6 }, () => unverified()),
      );
      let accepted = 0;
      for (const user of users.slice(0, 5)) {
        const resends = Math.min(5, 21 - accepted);
        for (let n = 0; n < resends; n += 1) {
          await resend(user.id, client);
          accepted += 1;
          app.clock.advance(60_000);
        }
      }
      expect(accepted).toBe(21);
      const lastAcceptedAt = at((accepted - 1) * 60_000);
      const row = await clientCounter(client);
      expect(row?.failure_count).toBe(21);
      expect(row?.wait_until).toEqual(
        new Date(lastAcceptedAt.getTime() + 900_000),
      );

      const error: unknown = await resend(users[5]!.id, client).catch(
        (caught: unknown) => caught,
      );

      expect(error).toBeInstanceOf(ThrottledError);
      expect(error).toMatchObject({ scope: 'client', retryAfterSeconds: 840 });
      expect(await verificationEventRows(users[5]!.id)).toEqual([]);
    });

    it('lets a counter expire 3600 s after its last accepted resend, restarting from 1 (AC-3)', async () => {
      const user = await unverified();
      await insertCounter({
        scope: 'account',
        value: user.id,
        failureCount: 7,
        lastFailureAt: at(-3_600_000),
        waitUntil: at(-1_800_000),
        expiresAt: START,
        policy: VERIFICATION_RESEND_POLICY,
      });

      await resend(user.id, uniqueClientIp());

      expect((await accountCounter(user.id))?.failure_count).toBe(1);
    });
  });

  describe('two requests at the same time (AC-7)', () => {
    it('accepts exactly one and refuses the other with the cooldown, leaving one event and one counted failure (AC-7)', async () => {
      const user = await unverified();
      const client = uniqueClientIp();

      const results = await Promise.allSettled([
        resend(user.id, client),
        resend(user.id, client),
      ]);

      const fulfilled = results.filter((r) => r.status === 'fulfilled');
      const rejected = results.filter(
        (r): r is PromiseRejectedResult => r.status === 'rejected',
      );
      expect(fulfilled).toHaveLength(1);
      expect(rejected).toHaveLength(1);
      expect(rejected[0]!.reason).toBeInstanceOf(
        VerificationEmailCooldownError,
      );
      const retry = (rejected[0]!.reason as VerificationEmailCooldownError)
        .retryAfterSeconds;
      expect(retry).toBeGreaterThanOrEqual(1);
      expect(retry).toBeLessThanOrEqual(60);
      expect(await verificationEventRows(user.id)).toHaveLength(1);
      expect((await accountCounter(user.id))?.failure_count).toBe(1);
    });
  });
});
