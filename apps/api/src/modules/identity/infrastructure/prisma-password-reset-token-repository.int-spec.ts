import { randomUUID } from 'node:crypto';
import {
  compileIdentityTestModule,
  type IdentityTestApp,
} from '../../../../test/support/identity-test-module.js';
import {
  cleanIdentity,
  closeIdentityDb,
  createUser,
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
