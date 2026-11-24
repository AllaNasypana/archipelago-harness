import { randomUUID } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
import {
  compileIdentityTestModule,
  type IdentityTestApp,
} from '../../../../test/support/identity-test-module.js';
import {
  cleanIdentity,
  closeIdentityDb,
  createUser,
  db,
  insertPasswordResetToken,
  passwordResetTokenRows,
} from '../../../../test/support/identity-fixtures.js';
import { PasswordResetTokenRepository } from '../application/password-reset-token-repository.js';

const NOW = new Date('2026-03-10T12:00:00.000Z');
const EXPIRES = new Date(NOW.getTime() + 1_800_000);
const EARLIER = new Date(NOW.getTime() - 86_400_000);
const hashOf = () => randomUUID().replaceAll('-', '').repeat(2);

describe('PrismaPasswordResetTokenRepository (US-01-09-api AC-3, AC-4)', () => {
  let app: IdentityTestApp;

  const issue = (command: { userId: string; tokenHash: string }) =>
    app.unitOfWork.run((tx) =>
      app.moduleRef
        .get(PasswordResetTokenRepository, { strict: false })
        .issue({ expiresAt: EXPIRES, now: NOW, ...command }, tx),
    );

  beforeEach(async () => {
    app = await compileIdentityTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.close();
  });

  afterAll(closeIdentityDb);

  it('invalidates only the unused, not-invalidated tokens of that user and inserts the new one (AC-4)', async () => {
    const user = await createUser({});
    const other = await createUser({});
    const unused = await insertPasswordResetToken({
      userId: user.id,
      tokenHash: hashOf(),
      expiresAt: EXPIRES,
    });
    const consumed = await insertPasswordResetToken({
      userId: user.id,
      tokenHash: hashOf(),
      expiresAt: EXPIRES,
      consumedAt: EARLIER,
    });
    const invalidated = await insertPasswordResetToken({
      userId: user.id,
      tokenHash: hashOf(),
      expiresAt: EXPIRES,
      invalidatedAt: EARLIER,
    });
    const othersToken = await insertPasswordResetToken({
      userId: other.id,
      tokenHash: hashOf(),
      expiresAt: EXPIRES,
    });
    const seeded = new Map(
      (await passwordResetTokenRows(user.id)).map((row) => [row.id, row]),
    );
    const othersBefore = (await passwordResetTokenRows(other.id))[0];
    const fresh = hashOf();

    await issue({ userId: user.id, tokenHash: fresh });

    const rows = new Map(
      (await passwordResetTokenRows(user.id)).map((row) => [row.id, row]),
    );
    expect(rows.get(unused)!.invalidated_at).toEqual(NOW);
    expect(rows.get(consumed)).toEqual(seeded.get(consumed));
    expect(rows.get(invalidated)).toEqual(seeded.get(invalidated));
    expect(await passwordResetTokenRows(other.id)).toEqual([othersBefore]);
    expect(othersBefore!.id).toBe(othersToken);
    expect(rows.size).toBe(4);
    const created = [...rows.values()].find(
      (row) => ![unused, consumed, invalidated].includes(row.id),
    );
    expect(created).toMatchObject({
      user_id: user.id,
      token_hash: fresh,
      expires_at: EXPIRES,
      consumed_at: null,
      invalidated_at: null,
    });
  });

  it('rolls the invalidation back with the transaction when the insert fails on a duplicate hash (AC-4)', async () => {
    const user = await createUser({});
    const taken = hashOf();
    await insertPasswordResetToken({
      userId: user.id,
      tokenHash: taken,
      expiresAt: EXPIRES,
    });
    const [before] = await passwordResetTokenRows(user.id);

    await expect(
      issue({ userId: user.id, tokenHash: taken }),
    ).rejects.toThrow();

    expect(await passwordResetTokenRows(user.id)).toEqual([before]);
  });
});

describe('PrismaPasswordResetTokenRepository lookups and consume (US-01-10-api AC-1, AC-4, AC-6)', () => {
  let app: IdentityTestApp;
  let tokens: PasswordResetTokenRepository;

  const find = (tokenHash: string) =>
    app.unitOfWork.run((tx) => tokens.find(tokenHash, tx));
  const findForUpdate = (tokenHash: string) =>
    app.unitOfWork.run((tx) => tokens.findForUpdate(tokenHash, tx));
  const consume = (id: string, now = NOW) =>
    app.unitOfWork.run((tx) => tokens.consume(id, now, tx));

  beforeEach(async () => {
    app = await compileIdentityTestModule();
    tokens = app.moduleRef.get(PasswordResetTokenRepository, {
      strict: false,
    });
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.close();
  });

  afterAll(closeIdentityDb);

  it.each([
    ['find', find],
    ['findForUpdate', findForUpdate],
  ])(
    '%s returns the mapped row for a known hash and null otherwise (AC-1)',
    async (_name, read) => {
      const user = await createUser({});
      const tokenHash = hashOf();
      const id = await insertPasswordResetToken({
        userId: user.id,
        tokenHash,
        expiresAt: EXPIRES,
        invalidatedAt: EARLIER,
      });

      await expect(read(tokenHash)).resolves.toEqual({
        id,
        userId: user.id,
        expiresAt: EXPIRES,
        consumedAt: null,
        invalidatedAt: EARLIER,
      });
      await expect(read(hashOf())).resolves.toBeNull();
    },
  );

  it('findForUpdate blocks a second transaction until the first commits (AC-6)', async () => {
    const user = await createUser({});
    const tokenHash = hashOf();
    await insertPasswordResetToken({
      userId: user.id,
      tokenHash,
      expiresAt: EXPIRES,
    });
    let release!: () => void;
    const hold = new Promise<void>((resolve) => (release = resolve));
    let locked!: () => void;
    const holding = new Promise<void>((resolve) => (locked = resolve));
    const first = app.unitOfWork.run(async (tx) => {
      try {
        await tokens.findForUpdate(tokenHash, tx);
        locked();
        await hold;
      } finally {
        locked();
      }
    });
    await holding;

    let settled = false;
    const second = findForUpdate(tokenHash).finally(() => (settled = true));
    let waiting = false;
    for (let poll = 0; poll < 100 && !settled && !waiting; poll += 1) {
      const result = await db().query(
        `SELECT 1 FROM pg_stat_activity
         WHERE datname = current_database() AND wait_event_type = 'Lock'`,
      );
      waiting = (result.rowCount ?? 0) >= 1;
      if (!waiting) await sleep(50);
    }
    expect(waiting, 'findForUpdate must block on the row lock').toBe(true);

    release();
    await first;
    await expect(second).resolves.toMatchObject({ userId: user.id });
  });

  it('consume answers true once and stamps consumed_at with now (AC-1, AC-6)', async () => {
    const user = await createUser({});
    const id = await insertPasswordResetToken({
      userId: user.id,
      tokenHash: hashOf(),
      expiresAt: EXPIRES,
    });

    await expect(consume(id)).resolves.toBe(true);
    await expect(consume(id, new Date(NOW.getTime() + 1000))).resolves.toBe(
      false,
    );

    expect((await passwordResetTokenRows(user.id))[0]!.consumed_at).toEqual(
      NOW,
    );
  });

  it.each([
    ['consumed', { consumedAt: EARLIER }],
    ['invalidated', { invalidatedAt: EARLIER }],
  ])(
    'consume answers false for a %s row and leaves it unchanged (AC-4, AC-6)',
    async (_name, flag) => {
      const user = await createUser({});
      const id = await insertPasswordResetToken({
        userId: user.id,
        tokenHash: hashOf(),
        expiresAt: EXPIRES,
        ...flag,
      });
      const [before] = await passwordResetTokenRows(user.id);

      await expect(consume(id)).resolves.toBe(false);

      expect(await passwordResetTokenRows(user.id)).toEqual([before]);
    },
  );
});
