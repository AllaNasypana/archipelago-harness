import { createHash, randomUUID } from 'node:crypto';
import { SessionRepository } from '../application/session-repository.js';
import {
  compileIdentityTestModule,
  type IdentityTestApp,
} from '../../../../test/support/identity-test-module.js';
import {
  cleanIdentity,
  closeIdentityDb,
  createUser,
  insertSession,
  sessionRows,
  setSessionGeneration,
} from '../../../../test/support/identity-fixtures.js';

const UUID_V7 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const NOW = new Date('2026-02-01T00:00:00.000Z');
const sha = () => createHash('sha256').update(randomUUID()).digest('hex');

describe('PrismaSessionRepository', () => {
  let app: IdentityTestApp;
  let sessions: SessionRepository;

  beforeEach(async () => {
    app = await compileIdentityTestModule();
    sessions = app.sessions;
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.close();
  });

  afterAll(closeIdentityDb);

  it('creates a row and returns its UUIDv7 id (AC-1)', async () => {
    const user = await createUser({});
    const refreshTokenHash = sha();

    const id = await app.unitOfWork.run((tx) =>
      sessions.create(
        {
          userId: user.id,
          generation: 4,
          refreshTokenHash,
          createdAt: NOW,
          absoluteExpiresAt: new Date('2026-03-03T00:00:00.000Z'),
          lastActivityAt: NOW,
        },
        tx,
      ),
    );

    expect(id).toMatch(UUID_V7);
    const [row] = await sessionRows(user.id);
    expect(row).toMatchObject({
      id,
      user_id: user.id,
      generation: 4,
      refresh_token_hash: refreshTokenHash,
      created_at: NOW,
      absolute_expires_at: new Date('2026-03-03T00:00:00.000Z'),
      last_activity_at: NOW,
      revoked_at: null,
    });
  });

  it('revokes only the open rows of that user (AC-3)', async () => {
    const user = await createUser({});
    const other = await createUser({});
    const earlier = new Date('2026-01-15T00:00:00.000Z');
    const openOne = await insertSession({ userId: user.id, generation: 1 });
    const openTwo = await insertSession({ userId: user.id, generation: 2 });
    const alreadyRevoked = await insertSession({
      userId: user.id,
      generation: 0,
      revokedAt: earlier,
    });
    const othersOpen = await insertSession({ userId: other.id, generation: 1 });

    await app.unitOfWork.run((tx) => sessions.revokeOpen(user.id, NOW, tx));

    const byId = new Map(
      [...(await sessionRows(user.id)), ...(await sessionRows(other.id))].map(
        (row) => [row.id, row.revoked_at] as const,
      ),
    );
    expect(byId.get(openOne)).toEqual(NOW);
    expect(byId.get(openTwo)).toEqual(NOW);
    expect(byId.get(alreadyRevoked)).toEqual(earlier);
    expect(byId.get(othersOpen)).toBeNull();
  });

  describe('reads a session snapshot (AC-1, AC-2, AC-5)', () => {
    const CREATED = new Date('2026-02-01T00:00:00.000Z');
    const ABSOLUTE = new Date('2026-03-03T00:00:00.000Z');
    const LAST_ACTIVITY = new Date('2026-02-05T06:07:08.009Z');

    async function seed() {
      const user = await createUser({});
      await setSessionGeneration(user.id, 3);
      const refreshTokenHash = sha();
      const sessionId = await insertSession({
        userId: user.id,
        generation: 3,
        refreshTokenHash,
        createdAt: CREATED,
        absoluteExpiresAt: ABSOLUTE,
        lastActivityAt: LAST_ACTIVITY,
      });
      const byId = (id = sessionId) =>
        app.unitOfWork.run((tx) => sessions.findById(id, tx));
      const byHash = (hash = refreshTokenHash) =>
        app.unitOfWork.run((tx) => sessions.findByRefreshTokenHash(hash, tx));
      return { user, sessionId, refreshTokenHash, byId, byHash };
    }

    it('returns the full snapshot of an open session, by id and by refresh token hash', async () => {
      const { user, sessionId, byId, byHash } = await seed();
      const expected = {
        sessionId,
        userId: user.id,
        generation: 3,
        userGeneration: 3,
        revoked: false,
        absoluteExpiresAt: ABSOLUTE,
        lastActivityAt: LAST_ACTIVITY,
      };

      expect(await byId()).toEqual(expected);
      expect(await byHash()).toEqual(expected);
      const snapshot = (await byId())!;
      expect(snapshot.absoluteExpiresAt).toBeInstanceOf(Date);
      expect(snapshot.lastActivityAt).toBeInstanceOf(Date);
      expect(typeof snapshot.revoked).toBe('boolean');
    });

    it('reports revoked: true once the session is revoked', async () => {
      const { user, byId, byHash } = await seed();
      await app.unitOfWork.run((tx) => sessions.revokeOpen(user.id, NOW, tx));

      expect((await byId())?.revoked).toBe(true);
      expect((await byHash())?.revoked).toBe(true);
    });

    it('reports the row generation, not a claimed one, and the advanced user generation', async () => {
      const { user, byId } = await seed();
      await setSessionGeneration(user.id, 4);

      expect(await byId()).toMatchObject({ generation: 3, userGeneration: 4 });
    });

    it('returns null for an unknown session id and an unknown refresh token hash', async () => {
      const { byId, byHash } = await seed();

      expect(await byId(randomUUID())).toBeNull();
      expect(await byHash(sha())).toBeNull();
    });
  });

  describe('rotate (AC-1, AC-2)', () => {
    const CREATED = new Date('2026-02-01T00:00:00.000Z');
    const ABSOLUTE = new Date('2026-03-03T00:00:00.000Z');
    const LAST_ACTIVITY = new Date('2026-02-05T00:00:00.000Z');

    async function seed(options: { revokedAt?: Date } = {}) {
      const user = await createUser({});
      await setSessionGeneration(user.id, 3);
      const currentHash = sha();
      const sessionId = await insertSession({
        userId: user.id,
        generation: 3,
        refreshTokenHash: currentHash,
        createdAt: CREATED,
        absoluteExpiresAt: ABSOLUTE,
        lastActivityAt: LAST_ACTIVITY,
        revokedAt: options.revokedAt,
      });
      const rotate = (hash: string, nextHash: string) =>
        app.unitOfWork.run((tx) =>
          sessions.rotate(
            { sessionId, currentHash: hash, nextHash, now: NOW },
            tx,
          ),
        );
      return { user, sessionId, currentHash, rotate };
    }

    it('swaps the hash and restarts the idle clock, leaving the deadlines and generation alone', async () => {
      const { user, currentHash, rotate } = await seed();
      const nextHash = sha();

      await expect(rotate(currentHash, nextHash)).resolves.toBe(true);

      const [row] = await sessionRows(user.id);
      expect(row).toMatchObject({
        refresh_token_hash: nextHash,
        last_activity_at: NOW,
        absolute_expires_at: ABSOLUTE,
        created_at: CREATED,
        generation: 3,
        revoked_at: null,
      });
    });

    it('returns false and leaves the row unchanged for a wrong current hash', async () => {
      const { user, currentHash, rotate } = await seed();

      await expect(rotate(sha(), sha())).resolves.toBe(false);

      const [row] = await sessionRows(user.id);
      expect(row).toMatchObject({
        refresh_token_hash: currentHash,
        last_activity_at: LAST_ACTIVITY,
      });
    });

    it('returns false and leaves the row unchanged for a revoked session', async () => {
      const revokedAt = new Date('2026-02-06T00:00:00.000Z');
      const { user, currentHash, rotate } = await seed({ revokedAt });

      await expect(rotate(currentHash, sha())).resolves.toBe(false);

      const [row] = await sessionRows(user.id);
      expect(row).toMatchObject({
        refresh_token_hash: currentHash,
        last_activity_at: LAST_ACTIVITY,
        revoked_at: revokedAt,
      });
    });

    it('lets exactly one of two concurrent rotations win, keeps its hash and does not revoke (C3)', async () => {
      const { user, currentHash, rotate } = await seed();
      const hashA = sha();
      const hashB = sha();

      const [a, b] = await Promise.all([
        rotate(currentHash, hashA),
        rotate(currentHash, hashB),
      ]);

      expect([a, b].filter(Boolean)).toHaveLength(1);
      const [row] = await sessionRows(user.id);
      expect(row!.refresh_token_hash).toBe(a ? hashA : hashB);
      expect(row!.revoked_at).toBeNull();
    });
  });

  describe('revoke (AC-5)', () => {
    const CREATED = new Date('2026-02-01T00:00:00.000Z');
    const ABSOLUTE = new Date('2026-03-03T00:00:00.000Z');
    const LAST_ACTIVITY = new Date('2026-02-05T00:00:00.000Z');

    async function seed(options: { revokedAt?: Date } = {}) {
      const user = await createUser({});
      await setSessionGeneration(user.id, 3);
      const currentHash = sha();
      const sessionId = await insertSession({
        userId: user.id,
        generation: 3,
        refreshTokenHash: currentHash,
        createdAt: CREATED,
        absoluteExpiresAt: ABSOLUTE,
        lastActivityAt: LAST_ACTIVITY,
        revokedAt: options.revokedAt,
      });
      const revoke = (hash: string) =>
        app.unitOfWork.run((tx) =>
          sessions.revoke({ sessionId, currentHash: hash, now: NOW }, tx),
        );
      const rotate = (hash: string, nextHash: string) =>
        app.unitOfWork.run((tx) =>
          sessions.rotate(
            { sessionId, currentHash: hash, nextHash, now: NOW },
            tx,
          ),
        );
      return { user, sessionId, currentHash, revoke, rotate };
    }

    it('stamps revokedAt and touches nothing else on an open row with the right hash (AC-1, AC-5)', async () => {
      const { user, currentHash, revoke } = await seed();

      await expect(revoke(currentHash)).resolves.toBe(true);

      const [row] = await sessionRows(user.id);
      expect(row).toMatchObject({
        revoked_at: NOW,
        refresh_token_hash: currentHash,
        last_activity_at: LAST_ACTIVITY,
        absolute_expires_at: ABSOLUTE,
        created_at: CREATED,
        generation: 3,
      });
    });

    it('returns false and leaves the row unchanged for a wrong hash, for example after a rotation (AC-5)', async () => {
      const { user, currentHash, revoke, rotate } = await seed();
      const nextHash = sha();
      await rotate(currentHash, nextHash);

      await expect(revoke(currentHash)).resolves.toBe(false);

      const [row] = await sessionRows(user.id);
      expect(row).toMatchObject({
        refresh_token_hash: nextHash,
        revoked_at: null,
      });
    });

    it('returns false and keeps the original revokedAt on an already revoked row (AC-2, AC-5)', async () => {
      const revokedAt = new Date('2026-02-06T00:00:00.000Z');
      const { user, currentHash, revoke } = await seed({ revokedAt });

      await expect(revoke(currentHash)).resolves.toBe(false);

      const [row] = await sessionRows(user.id);
      expect(row!.revoked_at).toEqual(revokedAt);
    });

    it('lets exactly one of a concurrent revoke and rotate win, never both (AC-5)', async () => {
      const { user, currentHash, revoke, rotate } = await seed();
      const nextHash = sha();

      const [revoked, rotated] = await Promise.all([
        revoke(currentHash),
        rotate(currentHash, nextHash),
      ]);

      expect([revoked, rotated].filter(Boolean)).toHaveLength(1);
      const [row] = await sessionRows(user.id);
      if (revoked) {
        expect(row).toMatchObject({
          revoked_at: NOW,
          refresh_token_hash: currentHash,
        });
      } else {
        expect(row).toMatchObject({
          revoked_at: null,
          refresh_token_hash: nextHash,
        });
      }
    });

    it('lets exactly one of two concurrent revokes return true (AC-5)', async () => {
      const { user, currentHash, revoke } = await seed();

      const results = await Promise.all([
        revoke(currentHash),
        revoke(currentHash),
      ]);

      expect(results.filter(Boolean)).toHaveLength(1);
      const [row] = await sessionRows(user.id);
      expect(row!.revoked_at).toEqual(NOW);
    });
  });
});
