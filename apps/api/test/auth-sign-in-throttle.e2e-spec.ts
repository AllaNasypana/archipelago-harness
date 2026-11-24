import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { captureLogs, type LogCapture } from './support/log-capture.js';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import {
  clearThrottleCounters,
  cleanIdentity,
  closeIdentityDb,
  createUser,
  uniqueTestEmail,
} from './support/identity-fixtures.js';
import {
  counterRow,
  counterRowCount,
  insertCounter,
  throttleKeyHash,
  uniqueClientIp,
  uniqueIpv6Prefix,
} from './support/throttle-fixtures.js';

const SIGN_IN = '/api/v1/auth/sign-in';
const START = new Date('2026-01-01T00:00:00.000Z');
const at = (ms: number): Date => new Date(START.getTime() + ms);
const WRONG = 'Wr0ng-S3cret pass';
const RIGHT = 'Sup3r-S3cret pass';
const uniqueUnknown = uniqueTestEmail();

describe('sign-in throttle (e2e, US-01-12-api)', () => {
  let app: INestApplication;
  let clock: FakeClock;
  let hasher: FakePasswordHasher;
  let logs: LogCapture;
  /** Every value that must never appear in a log line (AC-5). */
  const sensitive = new Set<string>();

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
    hasher.verifyCalls.length = 0;
  });

  afterEach(clearThrottleCounters);

  function track(email: string, ip?: string): void {
    for (const value of [email, email.toLowerCase(), email.trim()]) {
      sensitive.add(value);
      sensitive.add(throttleKeyHash(value.toLowerCase()));
    }
    if (ip) {
      sensitive.add(ip);
      sensitive.add(throttleKeyHash(ip));
    }
  }

  function signIn(email: string, password: string, ip?: string) {
    track(email, ip);
    const call = request(app.getHttpServer()).post(SIGN_IN);
    if (ip !== undefined) call.set('X-Client-Ip', ip);
    return call.send({ email, password });
  }

  async function account() {
    const passwordHash = await hasher.hash(RIGHT);
    const user = await createUser({ passwordHash });
    sensitive.add(user.id);
    sensitive.add(passwordHash);
    return { ...user, password: RIGHT };
  }

  const shape = (response: request.Response) =>
    [response.status, response.body, response.headers['retry-after']] as const;

  /** Fails `n` times, each made once the previous wait has passed; returns the last response. */
  async function failTimes(email: string, ip: string, n: number) {
    let last: request.Response | undefined;
    for (let i = 0; i < n; i += 1) {
      const row = await counterRow('account', email.toLowerCase());
      if (row)
        clock.set(
          new Date(Math.max(clock.now().getTime(), row.wait_until.getTime())),
        );
      last = await signIn(email, WRONG, ip);
      expect(last.status).toBe(401);
    }
    return last!;
  }

  describe('AC-1 curve', () => {
    it('answers 401 for failures 1 to 6, then 429 with a growing Retry-After capped at 900', async () => {
      const { email } = await account();
      const ip = uniqueClientIp();

      for (let i = 1; i <= 6; i += 1) {
        const response = await signIn(email, WRONG, ip);
        expect(response.status).toBe(401);
        expect(response.body).toEqual({ code: 'invalid_credentials' });
        expect(response.headers['retry-after']).toBeUndefined();
      }
      expect(hasher.verifyCalls).toHaveLength(6);

      const refused = await signIn(email, WRONG, ip);
      expect(refused.status).toBe(429);
      expect(refused.body).toEqual({ code: 'rate_limited' });
      expect(Object.keys(refused.body)).toEqual(['code']);
      expect(refused.headers['retry-after']).toBe('30');

      clock.advance(29_001);
      const almost = await signIn(email, WRONG, ip);
      expect(almost.status).toBe(429);
      expect(almost.headers['retry-after']).toBe('1');

      const waits: string[] = [];
      for (let failure = 7; failure <= 11; failure += 1) {
        const row = (await counterRow('account', email.toLowerCase()))!;
        clock.set(row.wait_until);
        const failed = await signIn(email, WRONG, ip);
        expect(failed.status).toBe(401);
        const next = await signIn(email, WRONG, ip);
        expect(next.status).toBe(429);
        waits.push(next.headers['retry-after'] as string);
      }
      expect(waits).toEqual(['60', '120', '240', '480', '900']);
    });

    it('leaves the counters and the wait unchanged for every refused attempt', async () => {
      const { email } = await account();
      const ip = uniqueClientIp();
      await failTimes(email, ip, 6);
      const accountBefore = await counterRow('account', email.toLowerCase());
      const clientBefore = await counterRow('client', ip);

      for (let i = 0; i < 3; i += 1) {
        const refused = await signIn(email, WRONG, ip);
        expect(refused.status).toBe(429);
        expect(refused.headers['retry-after']).toBe('30');
      }

      expect(await counterRow('account', email.toLowerCase())).toEqual(
        accountBefore,
      );
      expect(await counterRow('client', ip)).toEqual(clientBefore);
    });

    it('sends Retry-After on the 429 only, on no 200, 401 or 400 response', async () => {
      const { email, password } = await account();
      const waiting = await account();
      const ip = uniqueClientIp();
      await insertCounter({
        scope: 'account',
        value: waiting.email.toLowerCase(),
        failureCount: 6,
        lastFailureAt: START,
        waitUntil: at(30_000),
        expiresAt: at(900_000),
      });

      const refused = await signIn(waiting.email, WRONG, ip);
      const bad = await signIn(email, WRONG, ip);
      const ok = await signIn(email, password, ip);
      const invalid = await request(app.getHttpServer())
        .post(SIGN_IN)
        .set('X-Client-Ip', ip)
        .send({ email, password, extra: 1 });

      expect([refused.status, bad.status, ok.status, invalid.status]).toEqual([
        429, 401, 200, 400,
      ]);
      expect(refused.headers['retry-after']).toBe('30');
      for (const response of [bad, ok, invalid]) {
        expect(response.headers['retry-after']).toBeUndefined();
      }
    });
  });

  describe('AC-2 client scope', () => {
    it('refuses a client after 21 failures across 21 different emails', async () => {
      const ip = uniqueClientIp();

      for (let i = 1; i <= 21; i += 1) {
        const response = await signIn(uniqueTestEmail(), WRONG, ip);
        expect(response.status).toBe(401);
      }

      const refused = await signIn(uniqueTestEmail(), WRONG, ip);
      expect(refused.status).toBe(429);
      expect(refused.body).toEqual({ code: 'rate_limited' });
      expect(refused.headers['retry-after']).toBe('30');
    });

    it('does not refuse a client at 20 failures', async () => {
      const ip = uniqueClientIp();

      for (let i = 1; i <= 20; i += 1) {
        await signIn(uniqueTestEmail(), WRONG, ip);
      }

      expect((await counterRow('client', ip))?.failure_count).toBe(20);
      expect((await signIn(uniqueTestEmail(), WRONG, ip)).status).toBe(401);
    });

    it('keys an IPv6 client by its /64 prefix', async () => {
      const prefix = uniqueIpv6Prefix();
      const key = `${prefix.replace('2001:db8', '2001:0db8')}::/64`;

      for (const host of ['1', '2']) {
        const response = await signIn(
          uniqueTestEmail(),
          WRONG,
          `${prefix}::${host}`,
        );
        expect(response.status).toBe(401);
      }

      expect((await counterRow('client', key))?.failure_count).toBe(2);
    });

    it.each([
      ['not-an-ip', 'not-an-ip'],
      ['a list', '1.2.3.4, 5.6.7.8'],
      ['a zone ID', 'fe80::1%eth0'],
      ['an empty value', ''],
      ['a port', '203.0.113.7:443'],
    ])(
      'treats %s as the shared unknown client: 401, never 400, count +1',
      async (_name, header) => {
        const before =
          (await counterRow('client', 'unknown'))?.failure_count ?? 0;

        const response = await signIn(uniqueTestEmail(), WRONG, header);

        expect(response.status).toBe(401);
        expect((await counterRow('client', 'unknown'))?.failure_count).toBe(
          before + 1,
        );
      },
    );

    it('treats a missing header as the unknown client, not as X-Forwarded-For', async () => {
      const before =
        (await counterRow('client', 'unknown'))?.failure_count ?? 0;

      const response = await request(app.getHttpServer())
        .post(SIGN_IN)
        .set('X-Forwarded-For', '9.9.9.9')
        .send({ email: uniqueTestEmail(), password: WRONG });

      expect(response.status).toBe(401);
      expect((await counterRow('client', 'unknown'))?.failure_count).toBe(
        before + 1,
      );
      expect(await counterRow('client', '9.9.9.9')).toBeUndefined();
    });

    it('applies the same curve to the unknown bucket', async () => {
      await insertCounter({
        scope: 'client',
        value: 'unknown',
        failureCount: 20,
        lastFailureAt: START,
        waitUntil: START,
        expiresAt: at(900_000),
      });

      const twentyFirst = await signIn(uniqueTestEmail(), WRONG);
      const refused = await signIn(uniqueTestEmail(), WRONG);

      expect(twentyFirst.status).toBe(401);
      expect(refused.status).toBe(429);
      expect(refused.headers['retry-after']).toBe('30');
    });
  });

  describe('AC-3 recovery', () => {
    it('signs in with the correct password once the wait has passed and clears the account counter', async () => {
      const { email, password } = await account();
      const ip = uniqueClientIp();
      await failTimes(email, ip, 6);
      clock.advance(30_000);
      const clientBefore = (await counterRow('client', ip))!;

      const response = await signIn(email, password, ip);

      expect(response.status).toBe(200);
      expect(await counterRow('account', email.toLowerCase())).toBeUndefined();
      const clientAfter = (await counterRow('client', ip))!;
      expect(clientAfter.failure_count).toBe(clientBefore.failure_count);
      expect(clientAfter.wait_until).toEqual(clientBefore.wait_until);
      expect(clientAfter.expires_at).toEqual(clientBefore.expires_at);
    });

    it('keeps counting 899 999 ms after the last failure and starts again at 900 000 ms', async () => {
      const first = await account();
      const second = await account();
      const [ipA, ipB] = [uniqueClientIp(), uniqueClientIp()];
      for (const [user, ip] of [
        [first, ipA],
        [second, ipB],
      ] as const) {
        for (let i = 0; i < 3; i += 1) await signIn(user.email, WRONG, ip);
      }

      clock.advance(899_999);
      await signIn(first.email, WRONG, ipA);
      clock.set(START);
      clock.advance(900_000);
      await signIn(second.email, WRONG, ipB);

      expect(
        (await counterRow('account', first.email.toLowerCase()))?.failure_count,
      ).toBe(4);
      expect(
        (await counterRow('account', second.email.toLowerCase()))!
          .failure_count,
      ).toBe(1);
    });

    it('never refuses an account for longer than 900 s after its last failure', async () => {
      const { email } = await account();
      const ip = uniqueClientIp();
      await failTimes(email, ip, 11);
      const capped = await signIn(email, WRONG, ip);
      expect(capped.status).toBe(429);
      expect(capped.headers['retry-after']).toBe('900');

      const row = (await counterRow('account', email.toLowerCase()))!;
      clock.set(new Date(row.last_failure_at.getTime() + 900_000));
      const next = await signIn(email, WRONG, ip);

      expect(next.status).toBe(401);
      expect(
        (await counterRow('account', email.toLowerCase()))?.failure_count,
      ).toBe(1);
    });
  });

  describe('AC-4 same answers', () => {
    it('answers an existing account and an unknown email with equal status, body and Retry-After', async () => {
      const { email } = await account();
      const [ipA, ipB] = [uniqueClientIp(), uniqueClientIp()];
      const known: (readonly [number, unknown, unknown])[] = [];
      const unknown: (readonly [number, unknown, unknown])[] = [];

      for (let i = 0; i < 8; i += 1)
        known.push(shape(await signIn(email, WRONG, ipA)));
      const verifiesAfterKnown = hasher.verifyCalls.length;
      for (let i = 0; i < 8; i += 1) {
        unknown.push(shape(await signIn(uniqueUnknown, WRONG, ipB)));
      }

      expect(unknown).toEqual(known);
      expect(known.map(([status]) => status)).toEqual([
        401, 401, 401, 401, 401, 401, 429, 429,
      ]);
      expect(known[7]).toEqual([429, { code: 'rate_limited' }, '30']);
      expect(verifiesAfterKnown).toBe(6);
      expect(hasher.verifyCalls.length - verifiesAfterKnown).toBe(6);
    });
  });

  describe('AC-5 log line', () => {
    const throttledEntries = (from: number) =>
      logs
        .entries()
        .slice(from)
        .filter((entry) => entry.message === 'sign-in throttled');

    it('writes exactly one warn line with scope, failureCount and retryAfterSeconds for a refused attempt', async () => {
      const { email } = await account();
      const ip = uniqueClientIp();
      await failTimes(email, ip, 6);
      const from = logs.entries().length;

      const refused = await signIn(email, WRONG, ip);

      expect(refused.status).toBe(429);
      const entries = throttledEntries(from);
      expect(entries).toHaveLength(1);
      expect(entries[0]).toMatchObject({
        level: 'warn',
        message: 'sign-in throttled',
        scope: 'account',
        failureCount: 6,
        retryAfterSeconds: 30,
      });
      const standard = new Set(['level', 'message', 'context', 'timestamp']);
      expect(
        Object.keys(entries[0]!)
          .filter((key) => !standard.has(key))
          .sort(),
      ).toEqual(['failureCount', 'retryAfterSeconds', 'scope']);
    });

    it('writes no throttle line and no warn for a failed attempt that is not refused', async () => {
      const { email } = await account();
      const from = logs.entries().length;

      const failed = await signIn(email, WRONG, uniqueClientIp());

      expect(failed.status).toBe(401);
      expect(
        (await counterRow('account', email.toLowerCase()))?.failure_count,
      ).toBe(1);
      expect(
        logs
          .entries()
          .slice(from)
          .filter((entry) => entry.level === 'warn'),
      ).toEqual([]);
    });
  });

  describe('AC-7', () => {
    it('(a) not counted: a 400 changes no counter and creates no row', async () => {
      const { email, password } = await account();
      const ip = uniqueClientIp();

      const invalid = await request(app.getHttpServer())
        .post(SIGN_IN)
        .set('X-Client-Ip', ip)
        .send({ email, password, extra: 1 });

      expect(invalid.status).toBe(400);
      expect(await counterRowCount()).toBe(0);

      await failTimes(email, ip, 2);
      const before = [
        await counterRow('account', email.toLowerCase()),
        await counterRow('client', ip),
      ];
      const again = await request(app.getHttpServer())
        .post(SIGN_IN)
        .set('X-Client-Ip', ip)
        .send({ email, password, extra: 1 });
      expect(again.status).toBe(400);
      expect([
        await counterRow('account', email.toLowerCase()),
        await counterRow('client', ip),
      ]).toEqual(before);
    });

    it('(a) not counted: a 429 leaves both rows byte-identical', async () => {
      const { email } = await account();
      const ip = uniqueClientIp();
      await failTimes(email, ip, 6);
      const before = [
        await counterRow('account', email.toLowerCase()),
        await counterRow('client', ip),
      ];

      const refused = await signIn(email, WRONG, ip);

      expect(refused.status).toBe(429);
      expect([
        await counterRow('account', email.toLowerCase()),
        await counterRow('client', ip),
      ]).toEqual(before);
    });

    describe('(b) longer wait wins', () => {
      const seed = async (
        email: string,
        ip: string,
        accountState: { count: number; waitMs: number },
        clientState: { count: number; waitMs: number },
      ) => {
        for (const [scope, value, state] of [
          ['account', email.toLowerCase(), accountState],
          ['client', ip, clientState],
        ] as const) {
          await insertCounter({
            scope,
            value,
            failureCount: state.count,
            lastFailureAt: START,
            waitUntil: at(state.waitMs),
            expiresAt: at(900_000),
          });
        }
      };

      it.each([
        [
          'client over account',
          { count: 6, waitMs: 100_000 },
          { count: 21, waitMs: 500_000 },
          'client',
          21,
          '500',
        ],
        [
          'account over client',
          { count: 9, waitMs: 500_000 },
          { count: 21, waitMs: 100_000 },
          'account',
          9,
          '500',
        ],
        [
          'account on a tie',
          { count: 8, waitMs: 300_000 },
          { count: 22, waitMs: 300_000 },
          'account',
          8,
          '300',
        ],
      ])(
        '%s',
        async (
          _name,
          accountState,
          clientState,
          scope,
          failureCount,
          retryAfter,
        ) => {
          const { email } = await account();
          const ip = uniqueClientIp();
          await seed(email, ip, accountState, clientState);
          const from = logs.entries().length;

          const refused = await signIn(email, WRONG, ip);

          expect(refused.status).toBe(429);
          expect(refused.headers['retry-after']).toBe(retryAfter);
          const entries = logs
            .entries()
            .slice(from)
            .filter((entry) => entry.message === 'sign-in throttled');
          expect(entries).toHaveLength(1);
          expect(entries[0]).toMatchObject({
            scope,
            failureCount,
            retryAfterSeconds: Number(retryAfter),
          });
        },
      );
    });
  });

  // Keep last: it checks everything the tests above caused to be logged (AC-5).
  describe('AC-5 no sensitive data', () => {
    it('never logs a submitted email, a client IP, a key hash, a user ID, a password or a password hash', () => {
      const raw = logs.raw();

      expect(raw).toContain('sign-in throttled');
      expect(sensitive.size).toBeGreaterThan(10);
      for (const value of [...sensitive, WRONG, RIGHT]) {
        expect(raw).not.toContain(value);
      }
    });
  });
});
