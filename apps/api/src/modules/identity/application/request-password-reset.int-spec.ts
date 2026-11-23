import {
  compileIdentityTestModule,
  type IdentityTestApp,
} from '../../../../test/support/identity-test-module.js';
import {
  cleanIdentity,
  closeIdentityDb,
  createUser,
  passwordResetEventCount,
  passwordResetEventRows,
  uniqueTestEmail,
} from '../../../../test/support/identity-fixtures.js';
import {
  counterRow,
  counterRowCount,
  insertCounter,
  PASSWORD_RESET_POLICY,
  uniqueClientIp,
} from '../../../../test/support/throttle-fixtures.js';
import {
  PasswordResetCooldownError,
  ThrottledError,
} from '../domain/errors.js';

const START = new Date('2026-03-10T12:00:00.000Z');
const at = (ms: number): Date => new Date(START.getTime() + ms);

describe('RequestPasswordReset (integration, US-01-09-api)', () => {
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

  const known = (
    options: { verified?: boolean; passwordHash?: string | null } = {},
  ) => createUser({ passwordHash: 'x', ...options });
  const request = (email: string, clientKey: string, locale?: unknown) =>
    app.requestPasswordReset.execute({ email, clientKey, locale });
  const normalized = (email: string) => email.trim().toLowerCase();
  const accountCounter = (email: string) =>
    counterRow('account', normalized(email), PASSWORD_RESET_POLICY);
  const clientCounter = (clientKey: string) =>
    counterRow('client', clientKey, PASSWORD_RESET_POLICY);
  const outcome = (attempt: Promise<void>) =>
    attempt.then(
      () => undefined,
      (caught: unknown) => caught,
    );

  describe('an accepted request (AC-2)', () => {
    it('commits exactly one password_reset_requested event with the user id and locale (AC-2)', async () => {
      const user = await known();

      await request(user.email, uniqueClientIp(), 'uk');

      const rows = await passwordResetEventRows(user.id);
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({
        type: 'identity.password_reset_requested',
        ids: { userId: user.id },
        locale: 'uk',
        status: 'PENDING',
      });
    });

    it.each([
      ['an unverified account', { verified: false }],
      ['a password-less account', { passwordHash: null }],
    ])(
      'also enqueues one event for %s (AC-2, D-01-33)',
      async (_name, options) => {
        const user = await known(options);

        await request(user.email, uniqueClientIp(), 'en');

        expect(await passwordResetEventRows(user.id)).toHaveLength(1);
      },
    );

    it('enqueues nothing for an unknown email and resolves the same way (AC-2)', async () => {
      const before = await passwordResetEventCount();

      await expect(
        request(uniqueTestEmail(), uniqueClientIp(), 'uk'),
      ).resolves.toBeUndefined();

      expect(await passwordResetEventCount()).toBe(before);
    });

    it.each([42, 'fr', null, undefined])(
      'stores the locale en for %j (AC-2)',
      async (locale) => {
        const user = await known();

        await request(user.email, uniqueClientIp(), locale);

        expect((await passwordResetEventRows(user.id))[0]!.locale).toBe('en');
      },
    );

    it('finds the account for an upper-cased, space-padded email (AC-2, D-01-15)', async () => {
      const user = await known();

      await request(`  ${user.email.toUpperCase()} `, uniqueClientIp(), 'en');

      expect(await passwordResetEventRows(user.id)).toHaveLength(1);
    });

    it('keeps the address, a token and a link out of the event row (AC-2)', async () => {
      const user = await known();

      await request(user.email, uniqueClientIp(), 'uk');

      const [row] = await passwordResetEventRows(user.id);
      expect(Object.keys(row!.ids)).toEqual(['userId']);
      const text = JSON.stringify(row);
      expect(text).not.toContain(user.email);
      expect(text).not.toContain('token');
      expect(text).not.toContain('reset-password');
    });
  });

  describe('the 60 s cooldown (AC-5)', () => {
    it('refuses a second request 10 s later from another client with 50 s, whatever the letter case (AC-5)', async () => {
      const user = await known();
      await request(user.email, uniqueClientIp());
      app.clock.set(at(10_000));

      const error = await outcome(
        request(`  ${user.email.toUpperCase()}  `, uniqueClientIp()),
      );

      expect(error).toBeInstanceOf(PasswordResetCooldownError);
      expect((error as PasswordResetCooldownError).retryAfterSeconds).toBe(50);
    });

    it('changes nothing on a refusal: counter, second client row, row count and events (AC-5)', async () => {
      const user = await known();
      const first = uniqueClientIp();
      const second = uniqueClientIp();
      await request(user.email, first);
      app.clock.set(at(10_000));
      const accountBefore = await accountCounter(user.email);
      const firstBefore = await clientCounter(first);
      const rowsBefore = await counterRowCount();

      await expect(request(user.email, second)).rejects.toBeInstanceOf(
        PasswordResetCooldownError,
      );

      expect(accountBefore?.failure_count).toBe(1);
      expect(await accountCounter(user.email)).toEqual(accountBefore);
      expect(await clientCounter(first)).toEqual(firstBefore);
      expect(await clientCounter(second)).toBeUndefined();
      expect(await counterRowCount()).toBe(rowsBefore);
      expect(await passwordResetEventRows(user.id)).toHaveLength(1);
    });

    it('refuses an unknown email the same way, with the same retry value and no event (AC-5, D-01-33)', async () => {
      const email = uniqueTestEmail();
      await request(email, uniqueClientIp());
      app.clock.set(at(10_000));
      const events = await passwordResetEventCount();
      const rowsBefore = await counterRowCount();

      const error = await outcome(request(email, uniqueClientIp()));

      expect(error).toBeInstanceOf(PasswordResetCooldownError);
      expect((error as PasswordResetCooldownError).retryAfterSeconds).toBe(50);
      expect(await passwordResetEventCount()).toBe(events);
      expect((await accountCounter(email))?.failure_count).toBe(1);
      expect(await counterRowCount()).toBe(rowsBefore);
    });

    it('refuses at 59 999 ms with 1 s and accepts at exactly 60 000 ms, counting a second failure (AC-5)', async () => {
      const user = await known();
      await request(user.email, uniqueClientIp());

      app.clock.set(at(59_999));
      const error = await outcome(request(user.email, uniqueClientIp()));
      expect(error).toBeInstanceOf(PasswordResetCooldownError);
      expect((error as PasswordResetCooldownError).retryAfterSeconds).toBe(1);

      app.clock.set(at(60_000));
      await request(user.email, uniqueClientIp());

      expect((await accountCounter(user.email))?.failure_count).toBe(2);
      expect(await passwordResetEventRows(user.id)).toHaveLength(2);
    });

    describe.each([
      ['a known email', true],
      ['an unknown email', false],
    ])(
      'two requests at the same time for %s (AC-5, AC-6, F3)',
      (_name, isKnown) => {
        it('accepts exactly one and refuses the other with the cooldown, counting one failure (AC-5)', async () => {
          const user = isKnown ? await known() : undefined;
          const email = user?.email ?? uniqueTestEmail();
          const events = await passwordResetEventCount();

          const results = await Promise.allSettled([
            request(email, uniqueClientIp()),
            request(email, uniqueClientIp()),
          ]);

          expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(
            1,
          );
          const rejected = results.filter(
            (r): r is PromiseRejectedResult => r.status === 'rejected',
          );
          expect(rejected).toHaveLength(1);
          expect(rejected[0]!.reason).toBeInstanceOf(
            PasswordResetCooldownError,
          );
          expect((await accountCounter(email))?.failure_count).toBe(1);
          if (user) {
            expect(await passwordResetEventRows(user.id)).toHaveLength(1);
          }
          expect(await passwordResetEventCount()).toBe(events + (user ? 1 : 0));
        });
      },
    );
  });

  describe('the password_reset throttle (AC-6)', () => {
    /** Requests spaced 60 000 ms apart (F4), so the cooldown never refuses. */
    async function sequence(email: string, client: string) {
      const counts: number[] = [];
      for (let n = 0; n < 5; n += 1) {
        await request(email, client);
        const row = (await accountCounter(email))!;
        counts.push(row.failure_count);
        expect(row.wait_until).toEqual(app.clock.now());
        app.clock.advance(60_000);
      }
      await request(email, client);
      const sixthAt = app.clock.now();
      const sixth = (await accountCounter(email))!;
      app.clock.advance(60_000);
      const error = await outcome(request(email, client));
      return {
        counts,
        sixthAt,
        sixthFailureCount: sixth.failure_count,
        sixthWaitMs: sixth.wait_until.getTime() - sixthAt.getTime(),
        error,
        afterRefusal: (await accountCounter(email))!.failure_count,
      };
    }

    it('starts a 900 s wait at the 6th accepted request, refuses the 7th with 840 s and doubles the wait to the 3600 s cap (AC-6)', async () => {
      const user = await known();
      const client = uniqueClientIp();

      const result = await sequence(user.email, client);

      expect(result.counts).toEqual([1, 2, 3, 4, 5]);
      expect(result.sixthFailureCount).toBe(6);
      expect(result.sixthWaitMs).toBe(900_000);
      expect(result.error).toBeInstanceOf(ThrottledError);
      expect(result.error).toMatchObject({
        scope: 'account',
        retryAfterSeconds: 840,
      });
      expect(result.afterRefusal).toBe(6);

      const seventhAt = new Date(result.sixthAt.getTime() + 900_000);
      app.clock.set(seventhAt);
      await request(user.email, client);
      const seventh = (await accountCounter(user.email))!;
      expect(seventh.failure_count).toBe(7);
      expect(seventh.wait_until).toEqual(
        new Date(seventhAt.getTime() + 1_800_000),
      );

      const eighthAt = new Date(seventhAt.getTime() + 1_800_000);
      app.clock.set(eighthAt);
      await request(user.email, client);
      const eighth = (await accountCounter(user.email))!;
      expect(eighth.failure_count).toBe(8);
      expect(eighth.wait_until).toEqual(
        new Date(eighthAt.getTime() + 3_600_000),
      );
    });

    it('behaves the same for an unknown email: same counters, same wait, same retry value (AC-6, D-01-33)', async () => {
      const knownUser = await known();
      const knownResult = await sequence(knownUser.email, uniqueClientIp());
      app.clock.set(START);

      const unknownResult = await sequence(uniqueTestEmail(), uniqueClientIp());

      expect(unknownResult.counts).toEqual(knownResult.counts);
      expect(unknownResult.sixthWaitMs).toBe(knownResult.sixthWaitMs);
      expect(unknownResult.afterRefusal).toBe(knownResult.afterRefusal);
      expect(unknownResult.error).toBeInstanceOf(ThrottledError);
      expect(unknownResult.error).toMatchObject({
        scope: 'account',
        retryAfterSeconds: 840,
      });
    });

    it('starts the client wait at the 21st distinct email and refuses the 22nd with scope client (AC-6)', async () => {
      const client = uniqueClientIp();
      for (let n = 0; n < 21; n += 1) {
        await request(uniqueTestEmail(), client);
      }
      const row = (await clientCounter(client))!;
      expect(row.failure_count).toBe(21);
      expect(row.wait_until).toEqual(at(900_000));

      const error = await outcome(request(uniqueTestEmail(), client));

      expect(error).toBeInstanceOf(ThrottledError);
      expect(error).toMatchObject({ scope: 'client', retryAfterSeconds: 900 });
      expect((await clientCounter(client))?.failure_count).toBe(21);
    });

    it('refuses with the larger of a client wait and the remaining cooldown, and changes nothing (AC-6)', async () => {
      const user = await known();
      const client = uniqueClientIp();
      const common = {
        policy: PASSWORD_RESET_POLICY,
        expiresAt: at(3_000_000),
      };
      await insertCounter({
        scope: 'account',
        value: normalized(user.email),
        failureCount: 1,
        lastFailureAt: at(-10_000),
        waitUntil: at(-10_000),
        ...common,
      });
      await insertCounter({
        scope: 'client',
        value: client,
        failureCount: 21,
        lastFailureAt: START,
        waitUntil: at(30_000),
        ...common,
      });
      const before = [
        await accountCounter(user.email),
        await clientCounter(client),
      ];
      const rowsBefore = await counterRowCount();

      const error = await outcome(request(user.email, client));

      expect(error).toBeInstanceOf(ThrottledError);
      expect(error).toMatchObject({ scope: 'client', retryAfterSeconds: 50 });
      expect([
        await accountCounter(user.email),
        await clientCounter(client),
      ]).toEqual(before);
      expect(await counterRowCount()).toBe(rowsBefore);
      expect(await passwordResetEventRows(user.id)).toEqual([]);
    });
  });
});
