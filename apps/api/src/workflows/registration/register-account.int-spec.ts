import { randomBytes } from 'node:crypto';
import { PrismaOutbox } from '../../infrastructure/outbox/prisma-outbox.js';
import { prismaClientOf } from '../../infrastructure/database/prisma-unit-of-work.js';
import { Outbox } from '../../common/outbox.js';
import {
  EmailAlreadyRegisteredError,
  ThrottledError,
} from '../../modules/identity/contracts/index.js';
import { PrismaAttemptCounterRepository } from '../../modules/identity/infrastructure/prisma-attempt-counter-repository.js';
import type { AccountRepository } from '../../modules/identity/application/account-repository.js';
import type {
  GeneratedRefreshToken,
  RefreshTokenGenerator,
} from '../../modules/identity/application/refresh-token-generator.js';
import type { SessionRepository } from '../../modules/identity/application/session-repository.js';
import { PrismaTimeZoneHistoryRepository } from '../../modules/weeks/infrastructure/prisma-time-zone-history-repository.js';
import type { WorkspaceRepository } from '../../modules/workspaces/application/workspace-repository.js';
import {
  cleanIdentity,
  closeIdentityDb,
  sessionRows,
  uniqueTestEmail,
  verificationEmailRequestedAt,
} from '../../../test/support/identity-fixtures.js';
import {
  membershipsOf,
  registeredEventsOf,
  REGISTRATION_PASSWORD,
  REGISTRATION_POLICY,
  rowCounts,
  timeZoneRowsOf,
  userByEmailNormalized,
  workspacesOf,
} from '../../../test/support/registration-fixtures.js';
import {
  compileRegistrationTestModule,
  type RegistrationOverrides,
  type RegistrationTestApp,
} from '../../../test/support/registration-test-module.js';
import {
  counterRow,
  insertCounter,
  uniqueClientIp,
} from '../../../test/support/throttle-fixtures.js';
import type { RegisterAccountCommand } from './register-account.js';

const START = new Date('2026-01-01T00:00:00.000Z');

const command = (
  overrides: Partial<RegisterAccountCommand> = {},
): RegisterAccountCommand => ({
  fullName: 'Ada Lovelace',
  email: uniqueTestEmail(),
  password: REGISTRATION_PASSWORD,
  timeZone: 'Europe/Kyiv',
  locale: 'uk',
  clientKey: uniqueClientIp(),
  ...overrides,
});

async function rejection(attempt: Promise<unknown>): Promise<unknown> {
  return attempt.then(
    () => {
      throw new Error('expected a rejection');
    },
    (caught: unknown) => caught,
  );
}

describe('RegisterAccount (int, US-01-03-api)', () => {
  let app: RegistrationTestApp;

  beforeAll(async () => {
    app = await compileRegistrationTestModule();
  });

  afterAll(async () => {
    await app?.close();
    await cleanIdentity();
    await closeIdentityDb();
  });

  afterEach(cleanIdentity);

  describe('AC-1 one commit', () => {
    it('commits the user, the personal workspace, the OWNER membership, the event and the session together', async () => {
      const email = `Ada.Mixed-${uniqueTestEmail()}`;
      const clientKey = uniqueClientIp();

      const result = await app.registerAccount.execute(
        command({ email, clientKey }),
      );

      const user = (await userByEmailNormalized(email))!;
      expect(user).toMatchObject({
        id: result.userId,
        full_name: 'Ada Lovelace',
        email,
        email_normalized: email.toLowerCase(),
        email_verified_at: null,
        session_generation: 0,
        time_zone: 'Europe/Kyiv',
      });
      expect(user.terms_accepted_at).toEqual(START);
      expect(
        await verificationEmailRequestedAt(user.id),
        'registration starts the resend cooldown (US-01-14-api AC-2, D-01-32)',
      ).toEqual(START);
      expect(user.password_hash).toBe(`fake$${REGISTRATION_PASSWORD}`);
      expect(user.password_hash).not.toBe(REGISTRATION_PASSWORD);

      const workspaces = await workspacesOf(user.id);
      expect(workspaces).toHaveLength(1);
      expect(workspaces[0]!.kind).toBe('PERSONAL');
      const memberships = await membershipsOf(user.id);
      expect(memberships).toHaveLength(1);
      expect(memberships[0]).toMatchObject({
        role: 'OWNER',
        user_id: user.id,
        workspace_id: workspaces[0]!.id,
      });

      const sessions = await sessionRows(user.id);
      expect(sessions).toHaveLength(1);
      expect(sessions[0]).toMatchObject({ generation: 0, revoked_at: null });
      expect(result.credentials.refreshToken).toEqual(expect.any(String));
    });

    it.each([
      ['uk', 'uk'],
      ['en', 'en'],
      ['fr', 'en'],
      [undefined, 'en'],
      [42, 'en'],
    ])(
      'writes one identity.user_registered event with locale %j stored as %s and no personal data',
      async (locale, stored) => {
        const email = uniqueTestEmail();

        await app.registerAccount.execute(command({ email, locale }));

        const user = (await userByEmailNormalized(email))!;
        const events = await registeredEventsOf(user.id);
        expect(events).toHaveLength(1);
        expect(events[0]).toMatchObject({
          type: 'identity.user_registered',
          ids: { userId: user.id },
          locale: stored,
          status: 'PENDING',
        });
        const json = JSON.stringify(events[0]);
        expect(json).not.toContain(email);
        expect(json).not.toContain('Ada Lovelace');
      },
    );
  });

  describe('US-03-11-api AC-1 the first timezone history entry', () => {
    it.each([
      // START is Thursday 2026-01-01T00:00Z; 02:00 in Kyiv, 09:00 in Tokyo.
      ['Europe/Kyiv', '2026-01-01T00:00:00.000Z', 'Europe/Kyiv', '2025-12-29'],
      ['Asia/Tokyo', '2026-03-15T23:00:00+09:00', 'Asia/Tokyo', '2026-03-09'],
      ['Foo/Bar', '2026-01-01T00:00:00.000Z', 'UTC', '2025-12-29'],
      [undefined, '2026-01-01T00:00:00.000Z', 'UTC', '2025-12-29'],
    ] as const)(
      'writes one row in the same commit for the zone %j at %s: stores %s and the local Monday of the workflow instant (AC-1)',
      async (timeZone, now, expectedZone, expectedWeek) => {
        const email = uniqueTestEmail();
        app.clock.set(new Date(now));
        try {
          await app.registerAccount.execute(command({ email, timeZone }));
        } finally {
          app.clock.set(START);
        }

        const user = (await userByEmailNormalized(email))!;
        const [workspace] = await workspacesOf(user.id);
        expect(user.time_zone).toBe(expectedZone);
        expect(await timeZoneRowsOf(workspace!.id)).toEqual([
          { time_zone: user.time_zone, effective_from_week: expectedWeek },
        ]);
      },
    );
  });

  describe('AC-3 duplicates against the real unique index', () => {
    it('rejects the second of two sequential registrations with EmailAlreadyRegisteredError and adds nothing', async () => {
      const email = uniqueTestEmail();
      await app.registerAccount.execute(command({ email }));
      const before = await rowCounts();

      const error = await rejection(
        app.registerAccount.execute(
          command({ email: email.toUpperCase(), fullName: 'Someone Else' }),
        ),
      );

      expect(error).toBeInstanceOf(EmailAlreadyRegisteredError);
      const after = await rowCounts();
      expect({ ...after, throttle_counters: 0 }).toEqual({
        ...before,
        throttle_counters: 0,
      });
      expect((await userByEmailNormalized(email))!.full_name).toBe(
        'Ada Lovelace',
      );
    });

    it('lets exactly one of two concurrent registrations of one email in different case win (distinct client keys, F7)', async () => {
      const email = uniqueTestEmail();

      const settled = await Promise.allSettled([
        app.registerAccount.execute(command({ email })),
        app.registerAccount.execute(command({ email: email.toUpperCase() })),
      ]);

      const fulfilled = settled.filter((r) => r.status === 'fulfilled');
      const rejected = settled.filter(
        (r): r is PromiseRejectedResult => r.status === 'rejected',
      );
      expect(fulfilled).toHaveLength(1);
      expect(rejected).toHaveLength(1);
      expect(rejected[0]!.reason).toBeInstanceOf(EmailAlreadyRegisteredError);
      const user = (await userByEmailNormalized(email))!;
      expect(await workspacesOf(user.id)).toHaveLength(1);
      expect(await membershipsOf(user.id)).toHaveLength(1);
      expect(await registeredEventsOf(user.id)).toHaveLength(1);
      expect(await sessionRows(user.id)).toHaveLength(1);
    });
  });

  describe('US-00-42-api AC-2 the limit at the same moment', () => {
    it('admits one of five simultaneous failing registrations when the free attempts are used up', async () => {
      const email = uniqueTestEmail();
      await app.registerAccount.execute(command({ email }));
      await userByEmailNormalized(email);
      const clientKey = uniqueClientIp();
      await insertCounter({
        policy: REGISTRATION_POLICY,
        scope: 'client',
        value: clientKey,
        failureCount: 10,
        lastFailureAt: new Date(START.getTime() - 60_000),
        waitUntil: new Date(START.getTime() - 60_000),
        expiresAt: new Date(START.getTime() + 840_000),
      });

      const settled = await Promise.allSettled(
        Array.from({ length: 5 }, () =>
          app.registerAccount.execute(command({ email, clientKey })),
        ),
      );

      const reasons = settled.flatMap((r) =>
        r.status === 'rejected' ? [r.reason as unknown] : [],
      );
      expect(reasons).toHaveLength(5);
      expect(
        reasons.filter((r) => r instanceof EmailAlreadyRegisteredError),
      ).toHaveLength(1);
      expect(reasons.filter((r) => r instanceof ThrottledError)).toHaveLength(
        4,
      );
      expect(
        (await counterRow('client', clientKey, REGISTRATION_POLICY))
          ?.failure_count,
      ).toBe(11);
    });
  });

  describe('AC-3 a unique violation on another constraint is not an email conflict', () => {
    it('rethrows a refresh-token-hash collision as it is and leaves no second account', async () => {
      const sameHash = randomBytes(32).toString('hex');
      const collidingTokens = {
        generate: (): GeneratedRefreshToken => ({
          token: 'colliding-token',
          hash: sameHash,
        }),
        hash: () => sameHash,
      } as unknown as RefreshTokenGenerator;
      const colliding = await compileRegistrationTestModule({
        override: { refreshTokens: collidingTokens },
      });
      try {
        const firstEmail = uniqueTestEmail();
        await colliding.registerAccount.execute(command({ email: firstEmail }));
        await userByEmailNormalized(firstEmail);
        const secondEmail = uniqueTestEmail();

        const error = await rejection(
          colliding.registerAccount.execute(command({ email: secondEmail })),
        );

        expect(error).not.toBeInstanceOf(EmailAlreadyRegisteredError);
        expect(error).toMatchObject({ code: 'P2002' });
        expect(await userByEmailNormalized(secondEmail)).toBeUndefined();
      } finally {
        await colliding.close();
      }
    });
  });
});

/** The real counter adapter, holding the first attempt until `others` later ones have locked. */
function holdingFirstAttempt(others: number) {
  const real = new PrismaAttemptCounterRepository();
  const lock = real.lockOrCreate.bind(real);
  let arrive!: () => void;
  let letGo!: () => void;
  let reportLocked!: () => void;
  const arrived = new Promise<void>((resolve) => (arrive = resolve));
  const gate = new Promise<void>((resolve) => (letGo = resolve));
  const othersLocked = new Promise<void>((resolve) => (reportLocked = resolve));
  let calls = 0;
  let locked = 0;
  const counters = Object.assign(real, {
    lockOrCreate: async (...args: Parameters<typeof lock>) => {
      if (calls++ === 0) {
        arrive();
        await gate;
        return lock(...args);
      }
      const row = await lock(...args);
      if (++locked === others) reportLocked();
      return row;
    },
  });
  return { counters, arrived, othersLocked, letGo };
}

describe('RegisterAccount simultaneous registrations (int, US-00-42-api)', () => {
  let app: RegistrationTestApp;
  const hold = holdingFirstAttempt(9);

  beforeAll(async () => {
    app = await compileRegistrationTestModule({
      override: { counters: hold.counters },
    });
  });

  afterAll(async () => {
    await app?.close();
    await cleanIdentity();
    await closeIdentityDb();
  });

  it('admits all ten free registrations when the first one reaches the counter last (AC-1)', async () => {
    const clientKey = uniqueClientIp();
    const emails = Array.from({ length: 10 }, () => uniqueTestEmail());
    const register = (email: string) =>
      app.registerAccount.execute(command({ email, clientKey }));

    const first = Promise.allSettled([register(emails[0]!)]);
    await hold.arrived;
    app.clock.advance(5);
    const others = Promise.allSettled(emails.slice(1).map(register));
    try {
      await Promise.race([hold.othersLocked, others]);
    } finally {
      hold.letGo();
    }
    const settled = [...(await first), ...(await others)];
    // Looked up before any assertion: the lookup also tracks the users for cleanup.
    const users = [];
    for (const email of emails) {
      users.push(await userByEmailNormalized(email));
    }

    expect(
      settled.flatMap((r) => (r.status === 'rejected' ? [r.reason] : [])),
    ).toEqual([]);
    expect(users.filter((user) => user !== undefined)).toHaveLength(10);
    expect(
      (await counterRow('client', clientKey, REGISTRATION_POLICY))
        ?.failure_count,
    ).toBe(0);
  });
});

describe('RegisterAccount all-or-nothing (int, AC-5)', () => {
  const failure = new Error('write step failed');
  const FAILING_STEPS: [
    string,
    (clock: () => Date) => RegistrationOverrides,
  ][] = [
    [
      'user',
      () => ({
        accounts: {
          insertUser: () => Promise.reject(failure),
        } as unknown as AccountRepository,
      }),
    ],
    [
      'session',
      () => ({
        sessions: {
          create: () => Promise.reject(failure),
        } as unknown as SessionRepository,
      }),
    ],
    [
      'workspace',
      () => ({
        workspaces: {
          createPersonal: () => Promise.reject(failure),
        } as unknown as WorkspaceRepository,
      }),
    ],
    [
      'membership',
      () => ({
        workspaces: {
          // The workspace row is written for real; the membership step then fails.
          createPersonal: async (_userId, tx) => {
            await prismaClientOf(tx).$executeRaw`
                INSERT INTO app.workspaces (kind) VALUES ('PERSONAL')`;
            throw failure;
          },
          findWorkspaceIdOf: async () => null,
          revisionOf: async () => '0',
        } as WorkspaceRepository,
      }),
    ],
    [
      'timezone history',
      () => ({
        timeZoneHistory: Object.assign(new PrismaTimeZoneHistoryRepository(), {
          insert: () => Promise.reject(failure),
        }),
      }),
    ],
    [
      'outbox',
      (now) => {
        const real = new PrismaOutbox({ now } as never);
        return {
          outbox: {
            enqueue: async (event, tx) => {
              await real.enqueue(event, tx);
              throw failure;
            },
          } as Outbox,
        };
      },
    ],
  ];

  afterEach(cleanIdentity);
  afterAll(closeIdentityDb);

  it.each(FAILING_STEPS)(
    'rolls everything back, rethrows the same error and releases the throttle reservation when the %s write fails',
    async (_step, overrideFor) => {
      const app = await compileRegistrationTestModule({
        override: overrideFor(() => START),
      });
      try {
        const clientKey = uniqueClientIp();
        await insertCounter({
          policy: REGISTRATION_POLICY,
          scope: 'client',
          value: clientKey,
          failureCount: 3,
          lastFailureAt: new Date(START.getTime() - 60_000),
          waitUntil: new Date(START.getTime() - 60_000),
          expiresAt: new Date(START.getTime() + 840_000),
        });
        const counterBefore = await counterRow(
          'client',
          clientKey,
          REGISTRATION_POLICY,
        );
        const before = await rowCounts();
        const email = uniqueTestEmail();

        const error = await rejection(
          app.registerAccount.execute(command({ email, clientKey })),
        );

        expect(error).toBe(failure);
        expect(await userByEmailNormalized(email)).toBeUndefined();
        const after = await rowCounts();
        expect({ ...after, throttle_counters: 0 }).toEqual({
          ...before,
          throttle_counters: 0,
        });
        expect(
          await counterRow('client', clientKey, REGISTRATION_POLICY),
        ).toEqual(counterBefore);
      } finally {
        await app.close();
      }
    },
  );
});
