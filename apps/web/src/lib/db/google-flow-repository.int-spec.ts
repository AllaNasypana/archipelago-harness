// @vitest-environment node
import {
  deleteExpiredGoogleFlows,
  insertGoogleFlow,
  takeGoogleFlowByHash,
  type NewGoogleFlow,
} from './google-flow-repository';
import { getPrisma } from './prisma';

const NOW = new Date('2026-11-24T10:00:00.000Z');
const HASH = 'a'.repeat(64);
const SESSION_HASH = 'b'.repeat(64);
const flow = (overrides: Partial<NewGoogleFlow> = {}): NewGoogleFlow => ({
  idHash: HASH,
  state: 'STATE',
  nonce: 'NONCE',
  codeVerifier: 'VERIFIER',
  origin: 'session-expired',
  locale: 'uk',
  reason: 'replaced',
  returnTo: '/uk/goals?x=1',
  timeZone: 'Europe/Kyiv',
  expiresAt: new Date(NOW.getTime() + 600_000),
  ...overrides,
});
const hashOf = (letter: string) => letter.repeat(64);

const flowHashes = async () =>
  (
    await getPrisma().$queryRawUnsafe<{ id_hash: string }[]>(
      'SELECT id_hash FROM "bff"."google_auth_flow" ORDER BY id_hash',
    )
  ).map((row) => row.id_hash);

beforeEach(async () => {
  await getPrisma().$executeRawUnsafe('DELETE FROM "bff"."google_auth_flow"');
  await getPrisma().$executeRawUnsafe('DELETE FROM "bff"."session"');
});
afterAll(async () => {
  await getPrisma().$disconnect();
});

describe('google flow repository (integration)', () => {
  it('inserts a row that takeGoogleFlowByHash returns with every stored field (AC-7)', async () => {
    const input = flow();
    await insertGoogleFlow(input);

    const taken = await takeGoogleFlowByHash(HASH);

    expect(taken).toMatchObject(input);
    expect(taken?.createdAt).toBeInstanceOf(Date);
  });

  it('stores the optional fields as null (AC-2)', async () => {
    await insertGoogleFlow(
      flow({ origin: 'login', locale: 'en', reason: null, returnTo: null, timeZone: null }),
    );

    expect(await takeGoogleFlowByHash(HASH)).toMatchObject({
      reason: null,
      returnTo: null,
      timeZone: null,
    });
  });

  it('deletes the row as it reads it: a second take returns null and the table is empty (AC-7)', async () => {
    await insertGoogleFlow(flow());

    expect(await takeGoogleFlowByHash(HASH)).not.toBeNull();
    expect(await takeGoogleFlowByHash(HASH)).toBeNull();
    expect(await flowHashes()).toEqual([]);
  });

  it('lets only one of two concurrent takes get the row (AC-7)', async () => {
    await insertGoogleFlow(flow());

    const results = await Promise.all([takeGoogleFlowByHash(HASH), takeGoogleFlowByHash(HASH)]);

    expect(results.filter((row) => row !== null)).toHaveLength(1);
  });

  it('returns null for an unknown hash and leaves other rows alone (AC-4)', async () => {
    await insertGoogleFlow(flow());

    expect(await takeGoogleFlowByHash(hashOf('c'))).toBeNull();
    expect(await flowHashes()).toEqual([HASH]);
  });

  it('deletes rows whose expiresAt is before or equal to now, and keeps the later ones (AC-7)', async () => {
    await insertGoogleFlow(flow({ idHash: hashOf('1'), expiresAt: new Date(NOW.getTime() - 1) }));
    await insertGoogleFlow(flow({ idHash: hashOf('2'), expiresAt: NOW }));
    await insertGoogleFlow(flow({ idHash: hashOf('3'), expiresAt: new Date(NOW.getTime() + 1) }));
    await insertGoogleFlow(
      flow({ idHash: hashOf('4'), expiresAt: new Date(NOW.getTime() + 600_000) }),
    );

    await deleteExpiredGoogleFlows(NOW);

    expect(await flowHashes()).toEqual([hashOf('3'), hashOf('4')]);
  });

  it('leaves the bff.session table alone (AC-7)', async () => {
    await getPrisma().$executeRawUnsafe(
      `INSERT INTO "bff"."session" (id_hash, user_id, access_token, refresh_token, expires_at)
       VALUES ($1, '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f', 'ACCESS', 'REFRESH', $2)`,
      SESSION_HASH,
      new Date(NOW.getTime() - 86_400_000),
    );
    await insertGoogleFlow(flow({ expiresAt: new Date(NOW.getTime() - 1) }));

    await deleteExpiredGoogleFlows(NOW);

    const sessions = await getPrisma().$queryRawUnsafe<{ id_hash: string }[]>(
      'SELECT id_hash FROM "bff"."session"',
    );
    expect(sessions.map((row) => row.id_hash)).toEqual([SESSION_HASH]);
    expect(await flowHashes()).toEqual([]);
  });
});
