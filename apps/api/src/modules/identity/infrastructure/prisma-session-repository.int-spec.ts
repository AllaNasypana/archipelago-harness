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

  describe('isCurrent is true only while every condition holds (AC-1, AC-3, AC-8)', () => {
    async function seed() {
      const user = await createUser({});
      await setSessionGeneration(user.id, 3);
      const sessionId = await insertSession({ userId: user.id, generation: 3 });
      const check = (reference: {
        userId: string;
        sessionId: string;
        generation: number;
      }) => app.unitOfWork.run((tx) => sessions.isCurrent(reference, tx));
      return { user, sessionId, check };
    }

    it('is true for an open session of the current generation', async () => {
      const { user, sessionId, check } = await seed();

      await expect(
        check({ userId: user.id, sessionId, generation: 3 }),
      ).resolves.toBe(true);
    });

    it('is false once the session is revoked', async () => {
      const { user, sessionId, check } = await seed();
      await app.unitOfWork.run((tx) => sessions.revokeOpen(user.id, NOW, tx));

      await expect(
        check({ userId: user.id, sessionId, generation: 3 }),
      ).resolves.toBe(false);
    });

    it('is false when the claimed generation differs from the row', async () => {
      const { user, sessionId, check } = await seed();

      await expect(
        check({ userId: user.id, sessionId, generation: 2 }),
      ).resolves.toBe(false);
    });

    it('is false once the user generation has advanced', async () => {
      const { user, sessionId, check } = await seed();
      await setSessionGeneration(user.id, 4);

      await expect(
        check({ userId: user.id, sessionId, generation: 3 }),
      ).resolves.toBe(false);
    });

    it('is false for another user', async () => {
      const { sessionId, check } = await seed();
      const stranger = await createUser({});
      await setSessionGeneration(stranger.id, 3);

      await expect(
        check({ userId: stranger.id, sessionId, generation: 3 }),
      ).resolves.toBe(false);
    });

    it('is false for an unknown session id', async () => {
      const { user, check } = await seed();

      await expect(
        check({ userId: user.id, sessionId: randomUUID(), generation: 3 }),
      ).resolves.toBe(false);
    });
  });
});
