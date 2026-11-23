import { createHash, randomBytes } from 'node:crypto';
import { vi } from 'vitest';
import {
  compileIdentityTestModule,
  type IdentityTestApp,
} from '../../../../test/support/identity-test-module.js';
import {
  cleanIdentity,
  closeIdentityDb,
  createUser,
  insertPasswordResetToken,
  insertSession,
  passwordResetTokenRows,
  sessionRows,
  userRow,
} from '../../../../test/support/identity-fixtures.js';
import {
  counterRow,
  insertCounter,
  PASSWORD_RESET_POLICY,
} from '../../../../test/support/throttle-fixtures.js';
import {
  PasswordResetLinkExpiredError,
  PasswordResetLinkInvalidError,
  SessionInvalidError,
} from '../domain/errors.js';
import { AccessTokenIssuer } from './access-token-issuer.js';

const START = new Date('2026-03-10T12:00:00.000Z');
const HALF_HOUR = 1_800_000;
const DAY = 86_400_000;
const PASSWORD = 'Abcdef1!';
const sha256 = (value: string) =>
  createHash('sha256').update(value).digest('hex');

describe('ConfirmPasswordReset (integration, US-01-10-api)', () => {
  let app: IdentityTestApp;

  beforeEach(async () => {
    app = await compileIdentityTestModule();
    app.clock.set(START);
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await cleanIdentity();
    await app?.close();
  });

  afterAll(closeIdentityDb);

  async function seeded(
    options: {
      verified?: boolean;
      passwordHash?: string | null;
      expiresAt?: Date;
      consumedAt?: Date | null;
      invalidatedAt?: Date | null;
    } = {},
  ) {
    const user = await createUser({
      verified: options.verified ?? true,
      passwordHash:
        options.passwordHash === undefined
          ? 'fake$Old-pass1'
          : options.passwordHash,
    });
    const token = randomBytes(32).toString('base64url');
    await insertPasswordResetToken({
      userId: user.id,
      tokenHash: sha256(token),
      expiresAt: options.expiresAt ?? new Date(START.getTime() + HALF_HOUR),
      consumedAt: options.consumedAt,
      invalidatedAt: options.invalidatedAt,
    });
    return { user, token };
  }

  async function signInCounter(userId: string) {
    const { email_normalized } = await userRow(userId);
    await insertCounter({
      scope: 'account',
      value: email_normalized,
      failureCount: 3,
      lastFailureAt: START,
      waitUntil: START,
      expiresAt: new Date(START.getTime() + 900_000),
    });
    return email_normalized;
  }

  /** Everything the reset may change, to prove a refusal or a rollback changed nothing. */
  async function snapshot(userId: string) {
    const { email_normalized } = await userRow(userId);
    return {
      user: await userRow(userId),
      tokens: await passwordResetTokenRows(userId),
      sessions: await sessionRows(userId),
      signInCounter: (await counterRow('account', email_normalized)) ?? null,
    };
  }

  describe('success (AC-1)', () => {
    it('consumes the token at now, stores the new hash and answers { userId } (AC-1, I1)', async () => {
      const { user, token } = await seeded();

      await expect(
        app.confirmPasswordReset.execute({ token, password: PASSWORD }),
      ).resolves.toEqual({ userId: user.id });

      expect((await passwordResetTokenRows(user.id))[0]!.consumed_at).toEqual(
        START,
      );
      expect((await userRow(user.id)).password_hash).toBe(`fake$${PASSWORD}`);
    });

    it('accepts the new password equal to the current one and consumes the token (AC-1, I2)', async () => {
      const { user, token } = await seeded({
        passwordHash: `fake$${PASSWORD}`,
      });

      await expect(
        app.confirmPasswordReset.execute({ token, password: PASSWORD }),
      ).resolves.toEqual({ userId: user.id });

      expect((await passwordResetTokenRows(user.id))[0]!.consumed_at).toEqual(
        START,
      );
      expect((await userRow(user.id)).session_generation).toBe(1);
    });

    it('rolls everything back when a later step fails, and the same token then succeeds (AC-1, I3)', async () => {
      const { user, token } = await seeded();
      await insertSession({
        userId: user.id,
        generation: 0,
        createdAt: START,
        lastActivityAt: START,
      });
      await signInCounter(user.id);
      const before = await snapshot(user.id);
      vi.spyOn(app.sessions, 'revokeOpen').mockRejectedValueOnce(
        new Error('boom'),
      );

      await expect(
        app.confirmPasswordReset.execute({ token, password: PASSWORD }),
      ).rejects.toThrow('boom');

      expect(await snapshot(user.id)).toEqual(before);
      await expect(
        app.confirmPasswordReset.execute({ token, password: PASSWORD }),
      ).resolves.toEqual({ userId: user.id });
    });
  });

  describe('sessions (AC-2)', () => {
    it('raises session_generation by exactly 1 and revokes only the open sessions, creating none (AC-2, I4)', async () => {
      const { user, token } = await seeded();
      const generation = (await userRow(user.id)).session_generation;
      const earlier = new Date(START.getTime() - DAY);
      const open1 = await insertSession({
        userId: user.id,
        generation,
        createdAt: START,
        lastActivityAt: START,
      });
      const open2 = await insertSession({
        userId: user.id,
        generation,
        createdAt: START,
        lastActivityAt: START,
      });
      const revoked = await insertSession({
        userId: user.id,
        generation,
        createdAt: START,
        lastActivityAt: START,
        revokedAt: earlier,
      });
      const { token: accessToken } = await app.moduleRef
        .get(AccessTokenIssuer, { strict: false })
        .issue(
          { userId: user.id, sessionId: open1, generation },
          app.clock.now(),
        );
      await expect(app.authenticate.execute(accessToken)).resolves.toEqual({
        userId: user.id,
        sessionId: open1,
      });

      await app.confirmPasswordReset.execute({ token, password: PASSWORD });

      expect((await userRow(user.id)).session_generation).toBe(generation + 1);
      const rows = await sessionRows(user.id);
      expect(rows).toHaveLength(3);
      const byId = new Map(rows.map((row) => [row.id, row]));
      expect(byId.get(open1)!.revoked_at).toEqual(START);
      expect(byId.get(open2)!.revoked_at).toEqual(START);
      expect(byId.get(revoked)!.revoked_at).toEqual(earlier);
      await expect(
        app.authenticate.execute(accessToken),
      ).rejects.toBeInstanceOf(SessionInvalidError);
    });
  });

  describe('Login throttle and email (AC-3)', () => {
    it('verifies an Unverified email at now (AC-3, I5)', async () => {
      const { user, token } = await seeded({ verified: false });

      await app.confirmPasswordReset.execute({ token, password: PASSWORD });

      expect((await userRow(user.id)).email_verified_at).toEqual(START);
    });

    it('keeps the email_verified_at of a Verified account (AC-3, I6)', async () => {
      const { user, token } = await seeded({ verified: true });
      const original = (await userRow(user.id)).email_verified_at;

      await app.confirmPasswordReset.execute({ token, password: PASSWORD });

      expect((await userRow(user.id)).email_verified_at).toEqual(original);
    });

    it('deletes the sign_in account counter and keeps the other policies and the client counter (AC-3)', async () => {
      const { user, token } = await seeded();
      const email = await signInCounter(user.id);
      const other = {
        failureCount: 2,
        lastFailureAt: START,
        waitUntil: START,
        expiresAt: new Date(START.getTime() + 900_000),
      };
      await insertCounter({
        scope: 'account',
        value: email,
        policy: PASSWORD_RESET_POLICY,
        ...other,
      });
      await insertCounter({ scope: 'client', value: '203.0.113.9', ...other });
      const passwordResetBefore = await counterRow(
        'account',
        email,
        PASSWORD_RESET_POLICY,
      );
      const clientBefore = await counterRow('client', '203.0.113.9');

      await app.confirmPasswordReset.execute({ token, password: PASSWORD });

      expect(await counterRow('account', email)).toBeUndefined();
      expect(await counterRow('account', email, PASSWORD_RESET_POLICY)).toEqual(
        passwordResetBefore,
      );
      expect(await counterRow('client', '203.0.113.9')).toEqual(clientBefore);
    });
  });

  describe('refused tokens (AC-4, F1)', () => {
    const refusals: [
      string,
      (() => Parameters<typeof seeded>[0]) | null,
      unknown,
    ][] = [
      [
        'expires exactly at now',
        () => ({ expiresAt: START }),
        PasswordResetLinkExpiredError,
      ],
      ['is unknown', null, PasswordResetLinkInvalidError],
      [
        'is consumed',
        () => ({ consumedAt: new Date(START.getTime() - 1) }),
        PasswordResetLinkInvalidError,
      ],
      [
        'is superseded with a past expiry',
        () => ({
          invalidatedAt: new Date(START.getTime() - 1),
          expiresAt: new Date(START.getTime() - 1),
        }),
        PasswordResetLinkInvalidError,
      ],
    ];

    it.each(refusals)(
      'a token that %s is refused before any hash and changes nothing (AC-4, I7)',
      async (_name, options, error) => {
        const { user, token } = await seeded(options?.());
        await signInCounter(user.id);
        const before = await snapshot(user.id);
        const sent = options ? token : randomBytes(32).toString('base64url');
        const hashed = app.hasher.hashCalls.length;

        await expect(
          app.confirmPasswordReset.execute({ token: sent, password: PASSWORD }),
        ).rejects.toBeInstanceOf(error as typeof Error);

        expect(app.hasher.hashCalls).toHaveLength(hashed);
        expect(await snapshot(user.id)).toEqual(before);
      },
    );

    it('accepts a token that expires 1 ms after now (AC-4, I7)', async () => {
      const { user, token } = await seeded({
        expiresAt: new Date(START.getTime() + 1),
      });

      await expect(
        app.confirmPasswordReset.execute({ token, password: PASSWORD }),
      ).resolves.toEqual({ userId: user.id });
    });

    it('refuses the same token the second time (AC-1, AC-4)', async () => {
      const { token } = await seeded();
      await app.confirmPasswordReset.execute({ token, password: PASSWORD });

      await expect(
        app.confirmPasswordReset.execute({ token, password: 'Other-pw-2!' }),
      ).rejects.toBeInstanceOf(PasswordResetLinkInvalidError);
    });
  });

  describe('concurrency (AC-6)', () => {
    it('lets exactly one of 5 parallel requests win; the stored hash is the winner hash and the generation rises once (AC-6, I8)', async () => {
      const { user, token } = await seeded();
      const generation = (await userRow(user.id)).session_generation;
      const passwords = Array.from({ length: 5 }, (_, i) => `Abcdef1!-${i}`);

      const results = await Promise.allSettled(
        passwords.map((password) =>
          app.confirmPasswordReset.execute({ token, password }),
        ),
      );

      const fulfilled = results.flatMap((result, index) =>
        result.status === 'fulfilled' ? [passwords[index]!] : [],
      );
      const rejected = results.filter(
        (result): result is PromiseRejectedResult =>
          result.status === 'rejected',
      );
      expect(fulfilled).toHaveLength(1);
      expect(rejected).toHaveLength(4);
      for (const result of rejected) {
        expect(result.reason).toBeInstanceOf(PasswordResetLinkInvalidError);
      }
      const row = await userRow(user.id);
      expect(row.password_hash).toBe(`fake$${fulfilled[0]}`);
      expect(row.session_generation).toBe(generation + 1);
      expect(
        (await passwordResetTokenRows(user.id)).filter(
          (tokenRow) => tokenRow.consumed_at !== null,
        ),
      ).toHaveLength(1);
    });
  });
});
