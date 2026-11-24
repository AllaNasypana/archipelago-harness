import { randomUUID } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
import type { AccountRepository } from '../application/account-repository.js';
import {
  compileIdentityTestModule,
  type IdentityTestApp,
} from '../../../../test/support/identity-test-module.js';
import {
  cleanIdentity,
  closeIdentityDb,
  createUser,
  db,
  setSessionGeneration,
  setVerificationEmailRequestedAt,
  userRow,
  verificationEmailRequestedAt,
} from '../../../../test/support/identity-fixtures.js';

describe('PrismaAccountRepository', () => {
  let app: IdentityTestApp;
  let accounts: AccountRepository;

  const find = (email: string) =>
    app.unitOfWork.run((tx) => accounts.findCredentials(email, tx));
  const advance = (command: {
    userId: string;
    verifiedHash: string;
    rehash: string | null;
  }) =>
    app.unitOfWork.run((tx) => accounts.advanceSessionGeneration(command, tx));

  beforeEach(async () => {
    app = await compileIdentityTestModule();
    accounts = app.accounts;
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.close();
  });

  afterAll(closeIdentityDb);

  describe('findCredentials', () => {
    it('finds an account by its normalized email (AC-1)', async () => {
      const user = await createUser({
        email: 'Mixed.Case@Test.Archipelago.Local',
        passwordHash: 'hash-1',
      });

      await expect(find('mixed.case@test.archipelago.local')).resolves.toEqual({
        userId: user.id,
        passwordHash: 'hash-1',
      });
    });

    it('reports an account without a password as a null hash (AC-2)', async () => {
      const user = await createUser({ passwordHash: null });

      await expect(
        find((await userRow(user.id)).email_normalized),
      ).resolves.toEqual({
        userId: user.id,
        passwordHash: null,
      });
    });

    it('answers null for an unknown email (AC-2)', async () => {
      await expect(find('nobody@test.archipelago.local')).resolves.toBeNull();
    });
  });

  describe('findAccount', () => {
    const findAccount = (id: string) =>
      app.unitOfWork.run((tx) => accounts.findAccount(id, tx));

    it('returns the stored fullName, display email and verification date (AC-1)', async () => {
      const user = await createUser({
        email: 'Mixed.Case@Test.Archipelago.Local',
        fullName: 'Ада Lovelace',
        verified: true,
      });

      await expect(findAccount(user.id)).resolves.toEqual({
        fullName: 'Ада Lovelace',
        email: 'Mixed.Case@Test.Archipelago.Local',
        emailVerifiedAt: (await userRow(user.id)).email_verified_at,
      });
      expect((await findAccount(user.id))?.emailVerifiedAt).toBeInstanceOf(
        Date,
      );
    });

    it('returns a null emailVerifiedAt for an Unverified user (AC-3)', async () => {
      const user = await createUser({
        fullName: 'Unverified',
        verified: false,
      });

      await expect(findAccount(user.id)).resolves.toMatchObject({
        fullName: 'Unverified',
        emailVerifiedAt: null,
      });
    });

    it('answers null for an unknown user id (AC-6)', async () => {
      await expect(
        findAccount('00000000-0000-4000-8000-000000000000'),
      ).resolves.toBeNull();
    });
  });

  describe('markEmailVerified', () => {
    const mark = (id: string, now: Date) =>
      app.unitOfWork.run((tx) => accounts.markEmailVerified(id, now, tx));

    it('sets a null email_verified_at to now (AC-4)', async () => {
      const user = await createUser({ verified: false });
      const now = new Date('2026-03-10T12:00:00.000Z');

      await mark(user.id, now);

      expect((await userRow(user.id)).email_verified_at).toEqual(now);
    });

    it('keeps an existing email_verified_at when called again with a later now (AC-4, AC-6)', async () => {
      const user = await createUser({ verified: false });
      const first = new Date('2026-03-10T12:00:00.000Z');
      await mark(user.id, first);

      await mark(user.id, new Date(first.getTime() + 60_000));

      expect((await userRow(user.id)).email_verified_at).toEqual(first);
    });

    it('keeps the value of a user who was Verified from the start (AC-4)', async () => {
      const user = await createUser({ verified: true });
      const original = (await userRow(user.id)).email_verified_at;

      await mark(user.id, new Date('2026-03-10T12:00:00.000Z'));

      expect((await userRow(user.id)).email_verified_at).toEqual(original);
    });
  });

  describe('advanceSessionGeneration', () => {
    it('raises the generation by one and keeps the hash when no rehash is given (AC-1)', async () => {
      const user = await createUser({ passwordHash: 'old' });

      await expect(
        advance({ userId: user.id, verifiedHash: 'old', rehash: null }),
      ).resolves.toBe(1);
      await expect(
        advance({ userId: user.id, verifiedHash: 'old', rehash: null }),
      ).resolves.toBe(2);

      expect(await userRow(user.id)).toMatchObject({
        session_generation: 2,
        password_hash: 'old',
      });
    });

    it('replaces the stored hash when a rehash is given (AC-1, ADR-009)', async () => {
      const user = await createUser({ passwordHash: 'old' });

      await expect(
        advance({ userId: user.id, verifiedHash: 'old', rehash: 'new' }),
      ).resolves.toBe(1);

      expect(await userRow(user.id)).toMatchObject({
        session_generation: 1,
        password_hash: 'new',
      });
    });

    it('answers null and changes nothing when the stored hash is not the verified one (F11)', async () => {
      const user = await createUser({ passwordHash: 'current' });
      await setSessionGeneration(user.id, 6);

      await expect(
        advance({
          userId: user.id,
          verifiedHash: 'stale',
          rehash: 'replacement',
        }),
      ).resolves.toBeNull();

      expect(await userRow(user.id)).toMatchObject({
        session_generation: 6,
        password_hash: 'current',
      });
    });

    it('re-checks the hash after waiting for the row lock of a concurrent password change (F11)', async () => {
      const user = await createUser({ passwordHash: 'old' });
      const changer = await db().connect();
      let committed = false;
      try {
        await changer.query('BEGIN');
        await changer.query(
          "UPDATE app.users SET password_hash = 'changed' WHERE id = $1",
          [user.id],
        );
        const { rows } = await changer.query<{ pid: number }>(
          'SELECT pg_backend_pid() AS pid',
        );
        const changerPid = rows[0]!.pid;

        const attempt = advance({
          userId: user.id,
          verifiedHash: 'old',
          rehash: null,
        });
        let settled = false;
        void attempt.then(
          () => (settled = true),
          () => (settled = true),
        );

        // Commit only once another backend really waits for the lock; no fixed sleeps.
        let waiting = false;
        for (let poll = 0; poll < 100 && !settled && !waiting; poll += 1) {
          const result = await db().query(
            `SELECT 1 FROM pg_stat_activity
             WHERE datname = current_database() AND wait_event_type = 'Lock' AND pid <> $1`,
            [changerPid],
          );
          waiting = result.rowCount === 1;
          if (!waiting) await sleep(50);
        }
        expect(
          waiting,
          'advanceSessionGeneration must block on the row lock',
        ).toBe(true);

        await changer.query('COMMIT');
        committed = true;

        await expect(attempt).resolves.toBeNull();
        expect(await userRow(user.id)).toMatchObject({
          session_generation: 0,
          password_hash: 'changed',
        });
      } finally {
        if (!committed) await changer.query('ROLLBACK');
        changer.release();
      }
    });
  });

  describe('advanceSessionGenerationOf (US-01-16-api AC-1, ADR-010)', () => {
    const advanceOf = (userId: string) =>
      app.unitOfWork.run((tx) =>
        accounts.advanceSessionGenerationOf(userId, tx),
      );

    it('raises the generation by one each time and returns the new value, leaving the hash alone (AC-1)', async () => {
      const user = await createUser({ passwordHash: 'old' });

      await expect(advanceOf(user.id)).resolves.toBe(1);
      await expect(advanceOf(user.id)).resolves.toBe(2);

      expect(await userRow(user.id)).toMatchObject({
        session_generation: 2,
        password_hash: 'old',
      });
    });

    it('also bumps a password-less account (AC-1, GOOG-06)', async () => {
      const user = await createUser({ passwordHash: null });
      await setSessionGeneration(user.id, 4);

      await expect(advanceOf(user.id)).resolves.toBe(5);

      expect(await userRow(user.id)).toMatchObject({
        session_generation: 5,
        password_hash: null,
      });
    });

    it('gives two concurrent bumps two different values (AC-1)', async () => {
      const user = await createUser({ passwordHash: null });

      const generations = await Promise.all([
        advanceOf(user.id),
        advanceOf(user.id),
      ]);

      expect([...generations].sort((a, b) => a - b)).toEqual([1, 2]);
      expect((await userRow(user.id)).session_generation).toBe(2);
    });

    it('rejects an unknown user instead of answering a generation (AC-1)', async () => {
      const user = await createUser({ passwordHash: null });
      await expect(advanceOf(user.id)).resolves.toBe(1);

      await expect(advanceOf(randomUUID())).rejects.toBeInstanceOf(Error);
    });
  });

  describe('verification request state (US-01-14-api AC-1, AC-2, AC-7)', () => {
    const lock = (id: string) =>
      app.unitOfWork.run((tx) => accounts.lockVerificationRequest(id, tx));

    it('lockVerificationRequest returns both columns (AC-1, AC-2)', async () => {
      const requestedAt = new Date('2026-03-10T12:00:00.123Z');
      const unverified = await createUser({ verified: false });
      const verified = await createUser({ verified: true });
      await setVerificationEmailRequestedAt(unverified.id, requestedAt);

      await expect(lock(unverified.id)).resolves.toEqual({
        emailVerifiedAt: null,
        verificationEmailRequestedAt: requestedAt,
      });
      await expect(lock(verified.id)).resolves.toEqual({
        emailVerifiedAt: new Date('2026-01-01T00:00:00.000Z'),
        verificationEmailRequestedAt: null,
      });
    });

    it('lockVerificationRequest answers null for an unknown id (AC-4)', async () => {
      await expect(
        lock('00000000-0000-4000-8000-000000000000'),
      ).resolves.toBeNull();
    });

    it('lockVerificationRequest waits for a transaction that holds the row (AC-7)', async () => {
      const user = await createUser({ verified: false });
      const holder = await db().connect();
      let committed = false;
      try {
        await holder.query('BEGIN');
        await holder.query('SELECT 1 FROM app.users WHERE id = $1 FOR UPDATE', [
          user.id,
        ]);
        const { rows } = await holder.query<{ pid: number }>(
          'SELECT pg_backend_pid() AS pid',
        );
        const holderPid = rows[0]!.pid;

        let settled = false;
        const attempt = lock(user.id);
        void attempt.then(
          () => (settled = true),
          () => (settled = true),
        );

        let waiting = false;
        for (let poll = 0; poll < 100 && !settled && !waiting; poll += 1) {
          const result = await db().query(
            `SELECT 1 FROM pg_stat_activity
             WHERE datname = current_database() AND wait_event_type = 'Lock' AND pid <> $1`,
            [holderPid],
          );
          waiting = result.rowCount === 1;
          if (!waiting) await sleep(50);
        }
        expect(
          waiting,
          'lockVerificationRequest must block on the row lock',
        ).toBe(true);

        await holder.query('COMMIT');
        committed = true;

        await expect(attempt).resolves.toMatchObject({ emailVerifiedAt: null });
      } finally {
        if (!committed) await holder.query('ROLLBACK');
        holder.release();
      }
    });

    it('recordVerificationEmailRequest stores the instant with millisecond precision (AC-1)', async () => {
      const user = await createUser({ verified: false });
      const at = new Date('2026-03-10T12:00:00.123Z');

      await app.unitOfWork.run((tx) =>
        accounts.recordVerificationEmailRequest(user.id, at, tx),
      );

      expect(await verificationEmailRequestedAt(user.id)).toEqual(at);
    });

    it('adds verification_email_requested_at as a nullable timestamptz(3) without a default (migration, A2)', async () => {
      const result = await db().query<{
        data_type: string;
        datetime_precision: number;
        is_nullable: string;
        column_default: string | null;
      }>(
        `SELECT data_type, datetime_precision, is_nullable, column_default
           FROM information_schema.columns
          WHERE table_schema = 'app' AND table_name = 'users'
            AND column_name = 'verification_email_requested_at'`,
      );

      expect(result.rows).toEqual([
        {
          data_type: 'timestamp with time zone',
          datetime_precision: 3,
          is_nullable: 'YES',
          column_default: null,
        },
      ]);
    });
  });

  describe('resetPassword (US-01-10-api AC-1, AC-2, AC-3)', () => {
    const NOW = new Date('2026-03-10T12:00:00.000Z');
    const reset = (userId: string, passwordHash = 'new-hash') =>
      app.unitOfWork.run((tx) =>
        accounts.resetPassword({ userId, passwordHash, now: NOW }, tx),
      );

    it('replaces the hash, raises session_generation by 1 and returns the normalized email (AC-1, AC-2)', async () => {
      const user = await createUser({
        email: 'Mixed.Case@Test.Archipelago.Local',
        passwordHash: 'old-hash',
      });
      const before = await userRow(user.id);

      await expect(reset(user.id)).resolves.toBe(
        'mixed.case@test.archipelago.local',
      );

      const after = await userRow(user.id);
      expect(after.password_hash).toBe('new-hash');
      expect(after.session_generation).toBe(before.session_generation + 1);
    });

    it('sets a null email_verified_at to now and keeps an existing one (AC-3)', async () => {
      const unverified = await createUser({
        passwordHash: 'old-hash',
        verified: false,
      });
      const verified = await createUser({
        passwordHash: 'old-hash',
        verified: true,
      });
      const original = (await userRow(verified.id)).email_verified_at;

      await reset(unverified.id);
      await reset(verified.id);

      expect((await userRow(unverified.id)).email_verified_at).toEqual(NOW);
      expect((await userRow(verified.id)).email_verified_at).toEqual(original);
    });

    it('stores a hash even when the old password_hash was NULL (RESET-05)', async () => {
      const user = await createUser({ passwordHash: null });

      await reset(user.id);

      expect((await userRow(user.id)).password_hash).toBe('new-hash');
    });

    it('throws for an unknown id and changes nothing (D3)', async () => {
      const user = await createUser({ passwordHash: 'old-hash' });
      const before = await userRow(user.id);

      await expect(
        reset('00000000-0000-4000-8000-000000000000'),
      ).rejects.toThrow();

      expect(await userRow(user.id)).toEqual(before);
    });
  });

  describe('Google link (US-01-17-api AC-1, AC-2)', () => {
    const LINK_NOW = new Date('2026-04-01T08:00:00.000Z');
    const lockTarget = (emailNormalized: string) =>
      app.unitOfWork.run((tx) => accounts.lockLinkTarget(emailNormalized, tx));
    const applyLink = (
      userId: string,
      removePassword: boolean,
      now = LINK_NOW,
    ) =>
      app.unitOfWork.run((tx) =>
        accounts.applyGoogleLink({ userId, removePassword, now }, tx),
      );

    it('lockLinkTarget finds the account by its normalized email and returns the verification date (AC-1)', async () => {
      const user = await createUser({
        email: 'Mixed.Link@Test.Archipelago.Local',
        passwordHash: 'hash',
      });

      await expect(
        lockTarget('mixed.link@test.archipelago.local'),
      ).resolves.toEqual({
        userId: user.id,
        emailVerifiedAt: new Date('2026-01-01T00:00:00.000Z'),
      });
    });

    it('lockLinkTarget returns a null verification date for an Unverified account (AC-2)', async () => {
      const user = await createUser({ verified: false, passwordHash: 'hash' });

      await expect(
        lockTarget((await userRow(user.id)).email_normalized),
      ).resolves.toEqual({ userId: user.id, emailVerifiedAt: null });
    });

    it('lockLinkTarget answers null for an unknown email (AC-1)', async () => {
      await expect(
        lockTarget('nobody-at-all@test.archipelago.local'),
      ).resolves.toBeNull();
    });

    it('lockLinkTarget waits for a transaction that holds the row (AC-1, NFR-003)', async () => {
      const user = await createUser({ passwordHash: 'hash' });
      const normalized = (await userRow(user.id)).email_normalized;
      const holder = await db().connect();
      let committed = false;
      try {
        await holder.query('BEGIN');
        await holder.query('SELECT 1 FROM app.users WHERE id = $1 FOR UPDATE', [
          user.id,
        ]);
        const { rows } = await holder.query<{ pid: number }>(
          'SELECT pg_backend_pid() AS pid',
        );
        const holderPid = rows[0]!.pid;

        let settled = false;
        const attempt = lockTarget(normalized);
        void attempt.then(
          () => (settled = true),
          () => (settled = true),
        );

        let waiting = false;
        for (let poll = 0; poll < 100 && !settled && !waiting; poll += 1) {
          const result = await db().query(
            `SELECT 1 FROM pg_stat_activity
             WHERE datname = current_database() AND wait_event_type = 'Lock' AND pid <> $1`,
            [holderPid],
          );
          waiting = result.rowCount === 1;
          if (!waiting) await sleep(50);
        }
        expect(waiting, 'lockLinkTarget must block on the row lock').toBe(true);

        await holder.query('COMMIT');
        committed = true;

        await expect(attempt).resolves.toMatchObject({ userId: user.id });
      } finally {
        if (!committed) await holder.query('ROLLBACK');
        holder.release();
      }
    });

    it('applyGoogleLink sets a null email_verified_at to now and keeps a set one (AC-1, AC-2)', async () => {
      const unverified = await createUser({ verified: false });
      const verified = await createUser({ verified: true });
      const original = (await userRow(verified.id)).email_verified_at;

      await applyLink(unverified.id, false);
      await applyLink(verified.id, false);

      expect((await userRow(unverified.id)).email_verified_at).toEqual(
        LINK_NOW,
      );
      expect((await userRow(verified.id)).email_verified_at).toEqual(original);
    });

    it('applyGoogleLink bumps session_generation by one and returns the new value (AC-1)', async () => {
      const user = await createUser({ passwordHash: 'hash' });
      await setSessionGeneration(user.id, 4);

      await expect(applyLink(user.id, false)).resolves.toBe(5);

      expect((await userRow(user.id)).session_generation).toBe(5);
    });

    it('applyGoogleLink with removePassword true makes password_hash NULL, with false keeps it (AC-2)', async () => {
      const removed = await createUser({ passwordHash: 'hash-a' });
      const kept = await createUser({ passwordHash: 'hash-b' });

      await applyLink(removed.id, true);
      await applyLink(kept.id, false);

      expect((await userRow(removed.id)).password_hash).toBeNull();
      expect((await userRow(kept.id)).password_hash).toBe('hash-b');
    });

    it('applyGoogleLink leaves the email, name and time zone alone (AC-1)', async () => {
      const user = await createUser({
        passwordHash: 'hash',
        fullName: 'Stored Name',
        timeZone: 'Europe/Kyiv',
      });
      const before = await userRow(user.id);

      await applyLink(user.id, true);

      expect(await userRow(user.id)).toMatchObject({
        email: before.email,
        email_normalized: before.email_normalized,
        full_name: 'Stored Name',
        time_zone: 'Europe/Kyiv',
      });
    });

    it('applyGoogleLink throws for an unknown id and changes nothing (AC-1)', async () => {
      const user = await createUser({ passwordHash: 'hash' });
      const before = await userRow(user.id);

      await expect(
        applyLink('00000000-0000-4000-8000-000000000000', true),
      ).rejects.toThrow();

      expect(await userRow(user.id)).toEqual(before);
    });
  });
});
