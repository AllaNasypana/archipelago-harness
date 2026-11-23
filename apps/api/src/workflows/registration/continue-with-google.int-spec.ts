import { createHash, randomUUID } from 'node:crypto';
import { prismaClientOf } from '../../infrastructure/database/prisma-unit-of-work.js';
import { PrismaOutbox } from '../../infrastructure/outbox/prisma-outbox.js';
import type { Outbox } from '../../common/outbox.js';
import type { AccountRepository } from '../../modules/identity/application/account-repository.js';
import type { ExternalIdentityRepository } from '../../modules/identity/application/external-identity-repository.js';
import type { SessionRepository } from '../../modules/identity/application/session-repository.js';
import { GoogleSignInFailedError } from '../../modules/identity/contracts/index.js';
import type { WorkspaceRepository } from '../../modules/workspaces/application/workspace-repository.js';
import {
  GOOGLE_CODE,
  GOOGLE_CODE_VERIFIER,
  GOOGLE_NONCE,
  googleClaims,
  type FakeGoogleIdentityProvider,
} from '../../../test/support/fake-google-identity-provider.js';
import {
  cleanIdentity,
  closeIdentityDb,
  createUser,
  db,
  externalIdentitiesOf,
  insertExternalIdentity,
  insertSession,
  sessionRows,
  trackUser,
  uniqueTestEmail,
  userRow,
} from '../../../test/support/identity-fixtures.js';
import {
  membershipsOf,
  registeredEventsOf,
  rowCounts,
  userByEmailNormalized,
  workspacesOf,
  type RowCounts,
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
import type { ContinueWithGoogleCommand } from './continue-with-google.js';

const START = new Date('2026-01-01T00:00:00.000Z');
const GOOGLE_POLICY = 'google_sign_in';
const sha256 = (value: string) =>
  createHash('sha256').update(value).digest('hex');

const command = (
  overrides: Partial<ContinueWithGoogleCommand> = {},
): ContinueWithGoogleCommand => ({
  code: GOOGLE_CODE,
  codeVerifier: GOOGLE_CODE_VERIFIER,
  nonce: GOOGLE_NONCE,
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

/** Row counts without the throttle table, which a refused call changes on purpose. */
const withoutCounters = (
  counts: RowCounts,
): Omit<RowCounts, 'throttle_counters'> => {
  const { throttle_counters: _counters, ...rest } = counts;
  return rest;
};

describe('ContinueWithGoogle (int, US-01-16-api)', () => {
  let app: RegistrationTestApp;
  let google: FakeGoogleIdentityProvider;

  beforeAll(async () => {
    app = await compileRegistrationTestModule();
    google = app.google as FakeGoogleIdentityProvider;
  });

  afterAll(async () => {
    await app?.close();
    await cleanIdentity();
    await closeIdentityDb();
  });

  beforeEach(() => {
    google.claims = null;
    google.failure = null;
    google.calls.length = 0;
  });

  afterEach(cleanIdentity);

  describe('AC-1 a linked sub signs in', () => {
    async function linkedAccount() {
      const user = await createUser({
        passwordHash: 'fake$pw',
        fullName: 'Stored Name',
      });
      const subject = `sub-${randomUUID()}`;
      await insertExternalIdentity({ userId: user.id, subject });
      return { user, subject };
    }

    it('bumps the generation, revokes every open session, adds one new session and writes nothing else (AC-1)', async () => {
      const { user, subject } = await linkedAccount();
      const first = await insertSession({ userId: user.id, generation: 0 });
      const second = await insertSession({ userId: user.id, generation: 0 });
      google.claims = googleClaims({
        sub: subject,
        email: 'someone.else@example.com',
        name: 'Google Name',
      });
      const before = await rowCounts();

      const result = await app.continueWithGoogle.execute(command());

      expect(result).toMatchObject({ userId: user.id, isNewAccount: false });
      expect(result.credentials.refreshToken).toEqual(expect.any(String));
      const stored = await userRow(user.id);
      expect(stored.session_generation).toBe(1);
      expect(stored.email).toBe(user.email);
      expect(stored.full_name).toBe('Stored Name');
      const sessions = await sessionRows(user.id);
      expect(sessions).toHaveLength(3);
      for (const id of [first, second]) {
        expect(sessions.find((row) => row.id === id)!.revoked_at).toEqual(
          START,
        );
      }
      const added = sessions.find(
        (row) => row.id !== first && row.id !== second,
      )!;
      expect(added).toMatchObject({
        generation: 1,
        revoked_at: null,
        refresh_token_hash: sha256(result.credentials.refreshToken),
      });
      const after = await rowCounts();
      expect({ ...withoutCounters(after), auth_sessions: 0 }).toEqual({
        ...withoutCounters(before),
        auth_sessions: 0,
      });
      expect(after.auth_sessions).toBe(before.auth_sessions + 1);
    });

    it.each([
      ['email_verified false', { email_verified: false }],
      ['no email', { email: undefined }],
      ['an invalid email', { email: 'not an email' }],
      ['another name', { name: 'X' }],
    ])(
      'signs in whatever the claims say: %s (AC-1, GOOG-05)',
      async (_name, overrides) => {
        const { user, subject } = await linkedAccount();
        google.claims = googleClaims({ sub: subject, ...overrides });

        const result = await app.continueWithGoogle.execute(command());

        expect(result).toMatchObject({ userId: user.id, isNewAccount: false });
        expect(await userRow(user.id)).toMatchObject({
          email: user.email,
          full_name: 'Stored Name',
          session_generation: 1,
        });
      },
    );

    it('leaves another linked account untouched (AC-1)', async () => {
      const mine = await linkedAccount();
      const other = await linkedAccount();
      await insertSession({ userId: other.user.id, generation: 0 });
      google.claims = googleClaims({ sub: mine.subject });

      const result = await app.continueWithGoogle.execute(command());

      expect(result.userId).toBe(mine.user.id);
      expect((await userRow(other.user.id)).session_generation).toBe(0);
      expect((await sessionRows(other.user.id))[0]!.revoked_at).toBeNull();
    });
  });

  describe('AC-2 an unknown sub creates the account', () => {
    it('commits the user, workspace, OWNER membership, identity, event and session together (AC-2)', async () => {
      const trimmed = `Ada.Mixed-${uniqueTestEmail()}`;
      const subject = `sub-${randomUUID()}`;
      google.claims = googleClaims({ sub: subject, email: `  ${trimmed}  ` });
      const clientKey = uniqueClientIp();

      const result = await app.continueWithGoogle.execute(
        command({ clientKey }),
      );

      expect(result).toMatchObject({ isNewAccount: true });
      const user = (await userByEmailNormalized(trimmed))!;
      expect(user).toMatchObject({
        id: result.userId,
        email: trimmed,
        email_normalized: trimmed.toLowerCase(),
        full_name: 'Ada Lovelace',
        password_hash: null,
        session_generation: 0,
        time_zone: 'Europe/Kyiv',
      });
      expect(user.email_verified_at).toEqual(START);
      expect(user.terms_accepted_at).toEqual(START);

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

      const identities = await externalIdentitiesOf(user.id);
      expect(identities).toHaveLength(1);
      expect(identities[0]).toMatchObject({
        provider: 'GOOGLE',
        subject,
        email_at_link: user.email,
      });
      expect(identities[0]!.linked_at).toEqual(START);

      const sessions = await sessionRows(user.id);
      expect(sessions).toHaveLength(1);
      expect(sessions[0]).toMatchObject({
        generation: 0,
        revoked_at: null,
        refresh_token_hash: sha256(result.credentials.refreshToken),
      });
      expect(Object.keys(result.credentials).sort()).toEqual([
        'accessToken',
        'accessTokenExpiresAt',
        'refreshToken',
        'sessionExpiresAt',
      ]);
    });

    it('leaves the verification email cooldown unset: verification_email_requested_at stays null (AC-2, D-01-32)', async () => {
      const email = uniqueTestEmail();
      google.claims = googleClaims({ email });

      const result = await app.continueWithGoogle.execute(command());
      await userByEmailNormalized(email);

      const { rows } = await db().query<{ at: Date | null }>(
        'SELECT verification_email_requested_at AS at FROM app.users WHERE id = $1',
        [result.userId],
      );
      expect(result.isNewAccount).toBe(true);
      expect(rows[0]!.at).toBeNull();
    });

    it.each([
      ['uk', 'uk'],
      ['en', 'en'],
      ['fr', 'en'],
      [undefined, 'en'],
      [42, 'en'],
    ])(
      'writes one identity.user_registered event with locale %j stored as %s and no personal data (AC-2)',
      async (locale, stored) => {
        const email = uniqueTestEmail();
        google.claims = googleClaims({ email, name: 'Ada Lovelace' });

        const result = await app.continueWithGoogle.execute(
          command({ locale }),
        );

        trackUser(result.userId);
        const events = await registeredEventsOf(result.userId);
        expect(events).toHaveLength(1);
        expect(events[0]).toMatchObject({
          type: 'identity.user_registered',
          ids: { userId: result.userId },
          locale: stored,
          status: 'PENDING',
        });
        const json = JSON.stringify(events[0]);
        expect(json).not.toContain(email);
        expect(json).not.toContain('Ada Lovelace');
      },
    );

    it.each([
      ['Europe/Kyiv', 'Europe/Kyiv'],
      ['Foo/Bar', 'UTC'],
      [undefined, 'UTC'],
    ])(
      'stores the time zone %j as %s (AC-2, REG-05)',
      async (timeZone, stored) => {
        google.claims = googleClaims();

        const result = await app.continueWithGoogle.execute(
          command({ timeZone }),
        );

        trackUser(result.userId);
        expect((await userRow(result.userId)).time_zone).toBe(stored);
      },
    );

    it('builds the full name from the Google claims by the Full Name rule (AC-2)', async () => {
      google.claims = googleClaims({
        name: undefined,
        given_name: 'Олена',
        family_name: 'Коваленко',
      });

      const result = await app.continueWithGoogle.execute(command());

      trackUser(result.userId);
      expect((await userRow(result.userId)).full_name).toBe('Олена Коваленко');
    });
  });

  describe('AC-3 nothing is created, linked or revoked when the sign-in is refused', () => {
    it('refuses an unknown sub whose email (other case) belongs to a password account, and leaves that account untouched (AC-3)', async () => {
      const existing = await createUser({ passwordHash: 'fake$pw' });
      await insertSession({ userId: existing.id, generation: 0 });
      google.claims = googleClaims({ email: existing.email.toUpperCase() });
      const clientKey = uniqueClientIp();
      const before = await rowCounts();
      const userBefore = await userRow(existing.id);

      const error = await rejection(
        app.continueWithGoogle.execute(command({ clientKey })),
      );

      expect(error).toBeInstanceOf(GoogleSignInFailedError);
      expect(error).toMatchObject({ reason: 'account_exists' });
      expect(withoutCounters(await rowCounts())).toEqual(
        withoutCounters(before),
      );
      expect(await userRow(existing.id)).toEqual(userBefore);
      const sessions = await sessionRows(existing.id);
      expect(sessions).toHaveLength(1);
      expect(sessions[0]!.revoked_at).toBeNull();
      expect(
        (await counterRow('client', clientKey, GOOGLE_POLICY))?.failure_count,
      ).toBe(1);
    });

    it.each([
      ['email_unverified', { email_verified: false }],
      ['email_unverified', { email_verified: 'true' }],
      ['email_unusable', { email: undefined }],
      ['email_unusable', { email: 'not an email' }],
      ['email_unusable', { email: 'ädä@example.com' }],
      ['nonce_mismatch', { nonce: 'another-nonce-0123456789' }],
      ['id_token_invalid', { sub: undefined }],
    ])(
      'refuses with %s and writes nothing but the counted failure (AC-3, AC-5)',
      async (reason, overrides) => {
        google.claims = googleClaims(overrides);
        const clientKey = uniqueClientIp();
        const before = await rowCounts();

        const error = await rejection(
          app.continueWithGoogle.execute(command({ clientKey })),
        );

        expect(error).toBeInstanceOf(GoogleSignInFailedError);
        expect(error).toMatchObject({ reason });
        expect(withoutCounters(await rowCounts())).toEqual(
          withoutCounters(before),
        );
        expect(
          (await counterRow('client', clientKey, GOOGLE_POLICY))?.failure_count,
        ).toBe(1);
      },
    );

    it.each(['exchange_failed', 'id_token_invalid'] as const)(
      'passes a Google refusal (%s) through and writes nothing but the counted failure (AC-3, AC-5)',
      async (reason) => {
        google.failure = new GoogleSignInFailedError(reason);
        const clientKey = uniqueClientIp();
        const before = await rowCounts();

        const error = await rejection(
          app.continueWithGoogle.execute(command({ clientKey })),
        );

        expect(error).toBeInstanceOf(GoogleSignInFailedError);
        expect(error).toMatchObject({ reason });
        expect(google.calls).toHaveLength(1);
        expect(withoutCounters(await rowCounts())).toEqual(
          withoutCounters(before),
        );
        expect(
          (await counterRow('client', clientKey, GOOGLE_POLICY))?.failure_count,
        ).toBe(1);
      },
    );
  });

  describe('AC-4 two concurrent first calls for one new sub', () => {
    it('leaves one of each row, never a 500, exactly one new account, and signs in afterwards (AC-4)', async () => {
      const email = uniqueTestEmail();
      const claims = googleClaims({ email });
      google.claims = () => claims;

      const settled = await Promise.allSettled([
        app.continueWithGoogle.execute(command()),
        app.continueWithGoogle.execute(command()),
      ]);

      const user = (await userByEmailNormalized(email))!;
      for (const outcome of settled) {
        if (outcome.status === 'rejected') {
          expect(outcome.reason).toBeInstanceOf(GoogleSignInFailedError);
          expect(outcome.reason).toMatchObject({ reason: 'account_exists' });
        }
      }
      const fulfilled = settled.flatMap((outcome) =>
        outcome.status === 'fulfilled' ? [outcome.value] : [],
      );
      expect(fulfilled.filter((result) => result.isNewAccount)).toHaveLength(1);
      for (const result of fulfilled) expect(result.userId).toBe(user.id);
      expect(await workspacesOf(user.id)).toHaveLength(1);
      expect(await membershipsOf(user.id)).toHaveLength(1);
      expect(await externalIdentitiesOf(user.id)).toHaveLength(1);
      expect(await registeredEventsOf(user.id)).toHaveLength(1);

      const later = await app.continueWithGoogle.execute(command());

      expect(later).toMatchObject({ userId: user.id, isNewAccount: false });
    });
  });

  describe('AC-5 the client counter', () => {
    it('counts each refusal and keeps counting on the same client (AC-5)', async () => {
      google.claims = googleClaims({ email_verified: false });
      const clientKey = uniqueClientIp();

      await rejection(app.continueWithGoogle.execute(command({ clientKey })));
      await rejection(app.continueWithGoogle.execute(command({ clientKey })));

      expect(
        (await counterRow('client', clientKey, GOOGLE_POLICY))?.failure_count,
      ).toBe(2);
    });

    it('does not count a success and does not raise the counter made by earlier failures (AC-5)', async () => {
      const clientKey = uniqueClientIp();
      await insertCounter({
        policy: GOOGLE_POLICY,
        scope: 'client',
        value: clientKey,
        failureCount: 3,
        lastFailureAt: new Date(START.getTime() - 60_000),
        waitUntil: new Date(START.getTime() - 60_000),
        expiresAt: new Date(START.getTime() + 840_000),
      });
      google.claims = googleClaims();

      const result = await app.continueWithGoogle.execute(
        command({ clientKey }),
      );
      trackUser(result.userId);

      expect(result.isNewAccount).toBe(true);
      const row = await counterRow('client', clientKey, GOOGLE_POLICY);
      expect(row).toBeDefined();
      expect(row?.failure_count).toBe(3);
    });
  });
});

describe('ContinueWithGoogle all-or-nothing (int, AC-2, AC-5)', () => {
  const failure = new Error('write step failed');
  const FAILING_STEPS: [string, (now: () => Date) => RegistrationOverrides][] =
    [
      [
        'user',
        () => ({
          accounts: {
            insertUser: () => Promise.reject(failure),
          } as unknown as AccountRepository,
        }),
      ],
      [
        'identity',
        () => ({
          externalIdentities: {
            findUserIdBySubject: () => Promise.resolve(null),
            insert: () => Promise.reject(failure),
          } as unknown as ExternalIdentityRepository,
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
          } as WorkspaceRepository,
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
    'rolls everything back, rethrows the same error and gives the reservation back when the %s write fails',
    async (_step, overrideFor) => {
      const app = await compileRegistrationTestModule({
        override: overrideFor(() => START),
      });
      try {
        const email = uniqueTestEmail();
        (app.google as FakeGoogleIdentityProvider).claims = googleClaims({
          email,
        });
        const clientKey = uniqueClientIp();
        await insertCounter({
          policy: GOOGLE_POLICY,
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
          GOOGLE_POLICY,
        );
        const before = await rowCounts();

        const error = await rejection(
          app.continueWithGoogle.execute(command({ clientKey })),
        );

        expect(error).toBe(failure);
        expect(await userByEmailNormalized(email)).toBeUndefined();
        expect(withoutCounters(await rowCounts())).toEqual(
          withoutCounters(before),
        );
        expect(await counterRow('client', clientKey, GOOGLE_POLICY)).toEqual(
          counterBefore,
        );
      } finally {
        await app.close();
      }
    },
  );
});
