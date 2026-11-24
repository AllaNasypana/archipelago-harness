import { randomUUID } from 'node:crypto';
import {
  compileIdentityTestModule,
  type IdentityTestApp,
} from '../../../../test/support/identity-test-module.js';
import {
  cleanIdentity,
  closeIdentityDb,
  createUser,
  db,
  insertVerificationToken,
  verificationTokenRows,
} from '../../../../test/support/identity-fixtures.js';
import type { EmailVerificationRepository } from '../application/email-verification-repository.js';

const NOW = new Date('2026-03-10T12:00:00.000Z');
const DAY = 86_400_000;
const EXPIRES = new Date(NOW.getTime() + DAY);
const hashOf = () => randomUUID().replaceAll('-', '').repeat(2);

describe('PrismaEmailVerificationRepository', () => {
  let app: IdentityTestApp;
  let verifications: EmailVerificationRepository;

  const issue = (command: {
    userId: string;
    tokenHash: string;
    expiresAt?: Date;
    now?: Date;
  }) =>
    app.unitOfWork.run((tx) =>
      verifications.issue({ expiresAt: EXPIRES, now: NOW, ...command }, tx),
    );
  const find = (tokenHash: string) =>
    app.unitOfWork.run((tx) => verifications.findForUpdate(tokenHash, tx));
  const consume = (id: string, now = NOW) =>
    app.unitOfWork.run((tx) => verifications.consume(id, now, tx));

  beforeEach(async () => {
    app = await compileIdentityTestModule();
    verifications = app.verifications;
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.close();
  });

  afterAll(closeIdentityDb);

  describe('issue', () => {
    it('inserts one unused token row with the given hash and expiry (AC-1, AC-3)', async () => {
      const user = await createUser({ verified: false });
      const tokenHash = hashOf();

      await issue({ userId: user.id, tokenHash });

      const rows = await verificationTokenRows(user.id);
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({
        user_id: user.id,
        token_hash: tokenHash,
        expires_at: EXPIRES,
        consumed_at: null,
        invalidated_at: null,
      });
    });

    it('invalidates only the unused, not-invalidated rows of that user (AC-1)', async () => {
      const user = await createUser({ verified: false });
      const other = await createUser({ verified: false });
      const earlier = new Date(NOW.getTime() - DAY);
      const unused = await insertVerificationToken({
        userId: user.id,
        tokenHash: hashOf(),
        expiresAt: EXPIRES,
      });
      const consumed = await insertVerificationToken({
        userId: user.id,
        tokenHash: hashOf(),
        expiresAt: EXPIRES,
        consumedAt: earlier,
      });
      const alreadyInvalidated = await insertVerificationToken({
        userId: user.id,
        tokenHash: hashOf(),
        expiresAt: EXPIRES,
        invalidatedAt: earlier,
      });
      const othersToken = await insertVerificationToken({
        userId: other.id,
        tokenHash: hashOf(),
        expiresAt: EXPIRES,
      });

      await issue({ userId: user.id, tokenHash: hashOf() });

      const byId = new Map(
        (await verificationTokenRows(user.id)).map((row) => [row.id, row]),
      );
      expect(byId.get(unused)!.invalidated_at).toEqual(NOW);
      expect(byId.get(consumed)!.invalidated_at).toBeNull();
      expect(byId.get(consumed)!.consumed_at).toEqual(earlier);
      expect(byId.get(alreadyInvalidated)!.invalidated_at).toEqual(earlier);
      expect(byId.size).toBe(4);
      const fresh = [...byId.values()].find(
        (row) => ![unused, consumed, alreadyInvalidated].includes(row.id),
      );
      expect(fresh).toMatchObject({ consumed_at: null, invalidated_at: null });
      expect(
        (await verificationTokenRows(other.id)).find(
          (row) => row.id === othersToken,
        )!.invalidated_at,
      ).toBeNull();
    });

    it('rolls the invalidation back with the transaction when the insert fails (AC-1)', async () => {
      const user = await createUser({ verified: false });
      const taken = hashOf();
      await insertVerificationToken({
        userId: user.id,
        tokenHash: taken,
        expiresAt: EXPIRES,
      });

      await expect(
        issue({ userId: user.id, tokenHash: taken }),
      ).rejects.toThrow();

      const rows = await verificationTokenRows(user.id);
      expect(rows).toHaveLength(1);
      expect(rows[0]!.invalidated_at).toBeNull();
    });

    it('refuses a duplicate token hash through the unique index (AC-3)', async () => {
      const user = await createUser({ verified: false });
      const tokenHash = hashOf();
      await insertVerificationToken({
        userId: user.id,
        tokenHash,
        expiresAt: EXPIRES,
      });

      await expect(
        issue({
          userId: (await createUser({ verified: false })).id,
          tokenHash,
        }),
      ).rejects.toThrow();
    });

    it('keeps a token row from being orphaned: deleting its user is refused (RESTRICT)', async () => {
      const user = await createUser({ verified: false });
      await issue({ userId: user.id, tokenHash: hashOf() });

      await expect(
        db().query('DELETE FROM app.users WHERE id = $1', [user.id]),
      ).rejects.toThrow();
    });
  });

  describe('findForUpdate', () => {
    it('returns the camelCase snapshot of the row with that hash (AC-4)', async () => {
      const user = await createUser({ verified: false });
      const tokenHash = hashOf();
      const consumedAt = new Date(NOW.getTime() - 1000);
      const id = await insertVerificationToken({
        userId: user.id,
        tokenHash,
        expiresAt: EXPIRES,
        consumedAt,
      });

      await expect(find(tokenHash)).resolves.toEqual({
        id,
        userId: user.id,
        expiresAt: EXPIRES,
        consumedAt,
        invalidatedAt: null,
      });
    });

    it('answers null for an unknown hash (AC-5)', async () => {
      await expect(find(hashOf())).resolves.toBeNull();
    });
  });

  describe('consume', () => {
    it('stamps consumed_at once: true the first time, false afterwards (AC-4, AC-6)', async () => {
      const user = await createUser({ verified: false });
      const id = await insertVerificationToken({
        userId: user.id,
        tokenHash: hashOf(),
        expiresAt: EXPIRES,
      });
      const later = new Date(NOW.getTime() + 1000);

      await expect(consume(id, NOW)).resolves.toBe(true);
      await expect(consume(id, later)).resolves.toBe(false);

      expect((await verificationTokenRows(user.id))[0]!.consumed_at).toEqual(
        NOW,
      );
    });

    it('answers false and changes nothing for an invalidated row (AC-5)', async () => {
      const user = await createUser({ verified: false });
      const id = await insertVerificationToken({
        userId: user.id,
        tokenHash: hashOf(),
        expiresAt: EXPIRES,
        invalidatedAt: NOW,
      });

      await expect(consume(id)).resolves.toBe(false);

      expect((await verificationTokenRows(user.id))[0]!.consumed_at).toBeNull();
    });
  });

  describe('invalidateUnused (US-01-17-api AC-1)', () => {
    const invalidateUnused = (userId: string, now = NOW) =>
      app.unitOfWork.run((tx) =>
        verifications.invalidateUnused(userId, now, tx),
      );
    const LATER = new Date(NOW.getTime() + 1000);

    it('stamps invalidated_at on the unused rows only, leaving consumed and already invalidated rows as they were (AC-1)', async () => {
      const user = await createUser({ verified: false });
      const unusedA = await insertVerificationToken({
        userId: user.id,
        tokenHash: hashOf(),
        expiresAt: EXPIRES,
      });
      const unusedB = await insertVerificationToken({
        userId: user.id,
        tokenHash: hashOf(),
        expiresAt: EXPIRES,
      });
      const consumed = await insertVerificationToken({
        userId: user.id,
        tokenHash: hashOf(),
        expiresAt: EXPIRES,
        consumedAt: new Date(NOW.getTime() - 5000),
      });
      const invalidated = await insertVerificationToken({
        userId: user.id,
        tokenHash: hashOf(),
        expiresAt: EXPIRES,
        invalidatedAt: new Date(NOW.getTime() - 9000),
      });

      await invalidateUnused(user.id, LATER);

      const rows = await verificationTokenRows(user.id);
      const byId = (id: string) => rows.find((row) => row.id === id)!;
      expect(byId(unusedA).invalidated_at).toEqual(LATER);
      expect(byId(unusedB).invalidated_at).toEqual(LATER);
      expect(byId(unusedA).consumed_at).toBeNull();
      expect(byId(consumed).invalidated_at).toBeNull();
      expect(byId(consumed).consumed_at).toEqual(
        new Date(NOW.getTime() - 5000),
      );
      expect(byId(invalidated).invalidated_at).toEqual(
        new Date(NOW.getTime() - 9000),
      );
    });

    it("never touches another user's rows (AC-1)", async () => {
      const mine = await createUser({ verified: false });
      const other = await createUser({ verified: false });
      await insertVerificationToken({
        userId: mine.id,
        tokenHash: hashOf(),
        expiresAt: EXPIRES,
      });
      await insertVerificationToken({
        userId: other.id,
        tokenHash: hashOf(),
        expiresAt: EXPIRES,
      });

      await invalidateUnused(mine.id);

      expect(
        (await verificationTokenRows(other.id))[0]!.invalidated_at,
      ).toBeNull();
    });

    it('is a no-op for a user with no tokens (AC-1)', async () => {
      const user = await createUser({ verified: false });

      await expect(invalidateUnused(user.id)).resolves.toBeUndefined();

      expect(await verificationTokenRows(user.id)).toEqual([]);
    });
  });
});
