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
  insertVerificationToken,
  userRow,
  verificationTokenRows,
} from '../../../../test/support/identity-fixtures.js';
import {
  VerificationLinkExpiredError,
  VerificationLinkInvalidError,
} from '../domain/errors.js';

const START = new Date('2026-03-10T12:00:00.000Z');
const DAY = 86_400_000;
const sha256 = (value: string) =>
  createHash('sha256').update(value).digest('hex');

describe('VerifyEmail (integration)', () => {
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
      expiresAt?: Date;
      consumedAt?: Date | null;
      invalidatedAt?: Date | null;
    } = {},
  ) {
    const user = await createUser({ verified: options.verified ?? false });
    const token = randomBytes(32).toString('base64url');
    await insertVerificationToken({
      userId: user.id,
      tokenHash: sha256(token),
      expiresAt: options.expiresAt ?? new Date(START.getTime() + DAY),
      consumedAt: options.consumedAt,
      invalidatedAt: options.invalidatedAt,
    });
    return { user, token };
  }

  it('consumes a valid token and verifies the email at now, in one step (AC-4)', async () => {
    const { user, token } = await seeded();

    await expect(app.verifyEmail.execute({ token })).resolves.toEqual({
      userId: user.id,
    });

    const [row] = await verificationTokenRows(user.id);
    expect(row!.consumed_at).toEqual(START);
    expect((await userRow(user.id)).email_verified_at).toEqual(START);
  });

  it('refuses the same token the second time and changes nothing (AC-4)', async () => {
    const { user, token } = await seeded();
    await app.verifyEmail.execute({ token });
    app.clock.advance(60_000);

    await expect(app.verifyEmail.execute({ token })).rejects.toBeInstanceOf(
      VerificationLinkInvalidError,
    );

    expect((await verificationTokenRows(user.id))[0]!.consumed_at).toEqual(
      START,
    );
    expect((await userRow(user.id)).email_verified_at).toEqual(START);
  });

  it('refuses a superseded (invalidated) token before its expiry and changes nothing (AC-5)', async () => {
    const { user, token } = await seeded({ invalidatedAt: START });

    await expect(app.verifyEmail.execute({ token })).rejects.toBeInstanceOf(
      VerificationLinkInvalidError,
    );

    expect((await verificationTokenRows(user.id))[0]!.consumed_at).toBeNull();
    expect((await userRow(user.id)).email_verified_at).toBeNull();
  });

  it('refuses an unknown token (AC-5)', async () => {
    await expect(
      app.verifyEmail.execute({ token: randomBytes(32).toString('base64url') }),
    ).rejects.toBeInstanceOf(VerificationLinkInvalidError);
  });

  it('refuses a token at exactly its expiry instant as expired and changes nothing (AC-5)', async () => {
    const { user, token } = await seeded({ expiresAt: START });

    await expect(app.verifyEmail.execute({ token })).rejects.toBeInstanceOf(
      VerificationLinkExpiredError,
    );

    expect((await verificationTokenRows(user.id))[0]!.consumed_at).toBeNull();
    expect((await userRow(user.id)).email_verified_at).toBeNull();
  });

  it('consumes the valid token of an already Verified user and keeps email_verified_at (AC-4)', async () => {
    const { user, token } = await seeded({ verified: true });
    const original = (await userRow(user.id)).email_verified_at;

    await expect(app.verifyEmail.execute({ token })).resolves.toEqual({
      userId: user.id,
    });

    expect((await verificationTokenRows(user.id))[0]!.consumed_at).toEqual(
      START,
    );
    expect((await userRow(user.id)).email_verified_at).toEqual(original);
  });

  it('lets exactly one of 5 parallel requests win and writes email_verified_at once (AC-6)', async () => {
    const { user, token } = await seeded();
    // A distinct instant per call: a second write of email_verified_at would show a different value.
    let calls = 0;
    vi.spyOn(app.clock, 'now').mockImplementation(
      () => new Date(START.getTime() + calls++),
    );

    const results = await Promise.allSettled(
      Array.from({ length: 5 }, () => app.verifyEmail.execute({ token })),
    );

    const fulfilled = results.filter((result) => result.status === 'fulfilled');
    const rejected = results.filter(
      (result): result is PromiseRejectedResult => result.status === 'rejected',
    );
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(4);
    for (const result of rejected) {
      expect(result.reason).toBeInstanceOf(VerificationLinkInvalidError);
    }
    const rows = await verificationTokenRows(user.id);
    expect(rows.filter((row) => row.consumed_at !== null)).toHaveLength(1);
    expect((await userRow(user.id)).email_verified_at).toEqual(
      rows[0]!.consumed_at,
    );
  });
});
