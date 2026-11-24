// @vitest-environment node
import { getPrisma } from './prisma';
import { lockSessionRow } from './session-repository';

const HASH = 'a'.repeat(64);
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

beforeEach(async () => {
  await getPrisma().$executeRawUnsafe('DELETE FROM "bff"."session"');
  await getPrisma().$executeRawUnsafe(
    `INSERT INTO "bff"."session" (id_hash, user_id, access_token, refresh_token, expires_at)
     VALUES ($1, '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f', 'ACCESS', 'REFRESH', now() + interval '1 day')`,
    HASH,
  );
});
afterAll(async () => {
  await getPrisma().$disconnect();
});

describe('lockSessionRow (integration)', () => {
  it('locks the bff.session row even when search_path no longer includes bff (AC-6)', async () => {
    const events: string[] = [];
    let releaseFirst!: () => void;
    const firstMayCommit = new Promise<void>((resolve) => (releaseFirst = resolve));
    let firstHoldsLock!: () => void;
    const firstLocked = new Promise<void>((resolve) => (firstHoldsLock = resolve));

    const first = getPrisma().$transaction(async (tx) => {
      await tx.$executeRawUnsafe('SET LOCAL search_path TO public');
      await lockSessionRow(tx, HASH);
      events.push('first locked');
      firstHoldsLock();
      await firstMayCommit;
      events.push('first committing');
    });

    await Promise.race([firstLocked, first]);
    const second = getPrisma().$transaction(async (tx) => {
      await lockSessionRow(tx, HASH);
      events.push('second locked');
    });

    await sleep(300);
    expect(events).toEqual(['first locked']);
    releaseFirst();
    await Promise.all([first, second]);

    expect(events).toEqual(['first locked', 'first committing', 'second locked']);
  });
});
