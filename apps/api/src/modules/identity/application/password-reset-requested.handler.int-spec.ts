import { createHash, randomBytes } from 'node:crypto';
import { FakeClock } from '../../../../test/support/fake-clock.js';
import {
  cleanIdentity,
  closeIdentityDb,
  createUser,
  db,
  insertPasswordResetToken,
  passwordResetTokenRows,
  uniqueTestEmail,
} from '../../../../test/support/identity-fixtures.js';
import {
  captureLogs,
  type LogCapture,
} from '../../../../test/support/log-capture.js';
import { findMessagesTo } from '../../../../test/support/mailpit.js';
import {
  closeTestDb,
  compileOutboxTestModule,
  rowForUser,
  type OutboxTestApp,
} from '../../../../test/support/outbox-test-module.js';
import { uniqueClientIp } from '../../../../test/support/throttle-fixtures.js';
import { IdentityModule } from '../identity.module.js';
import { RequestPasswordReset } from './request-password-reset.js';

const START = new Date('2026-03-10T12:00:00.000Z');
const WEB_ORIGIN = new URL(process.env.WEB_BASE_URL ?? 'http://localhost:3000')
  .origin;
const sha256 = (value: string) =>
  createHash('sha256').update(value).digest('hex');

describe('PasswordResetRequestedHandler through the outbox (integration, US-01-09-api AC-3, AC-4)', () => {
  let app: OutboxTestApp;
  let logs: LogCapture;

  beforeEach(async () => {
    app = await compileOutboxTestModule({
      clock: new FakeClock(START),
      imports: [IdentityModule],
    });
    logs = captureLogs();
  });

  afterEach(async () => {
    logs?.restore();
    await cleanIdentity();
    await app?.close();
  });

  afterAll(async () => {
    await closeIdentityDb();
    await closeTestDb();
  });

  const requestReset = (email: string, locale?: unknown) =>
    app.moduleRef
      .get(RequestPasswordReset, { strict: false })
      .execute({ email, clientKey: uniqueClientIp(), locale });
  const linkPattern = (locale: string) =>
    new RegExp(
      `${WEB_ORIGIN.replaceAll('.', '\\.')}/${locale}/reset-password\\?token=([A-Za-z0-9_-]{43})`,
    );
  const lines = (message: string) =>
    logs.entries().filter((entry) => entry.message === message);

  it('mails a uk link to the stored address and stores the hash with a 1800 s expiry (AC-3)', async () => {
    const mixed = `Ada-${randomBytes(6).toString('hex')}@Example.TEST`;
    const user = await createUser({ email: mixed, passwordHash: 'x' });
    await requestReset(mixed.toLowerCase(), 'uk');

    await app.processor.processDueEvents();

    expect((await rowForUser(user.id)).status).toBe('DELIVERED');
    const messages = await findMessagesTo(mixed);
    expect(messages).toHaveLength(1);
    expect(messages[0]!.Subject).toBe('Скидання пароля');
    const link = linkPattern('uk').exec(messages[0]!.Text);
    expect(
      link,
      'the email must carry a /uk/reset-password link',
    ).not.toBeNull();
    const rows = await passwordResetTokenRows(user.id);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      token_hash: sha256(link![1]!),
      expires_at: new Date(START.getTime() + 1_800_000),
      consumed_at: null,
      invalidated_at: null,
    });
  });

  it('uses the en subject and link by default (AC-3)', async () => {
    const user = await createUser({ passwordHash: 'x' });
    await requestReset(user.email);

    await app.processor.processDueEvents();

    const messages = await findMessagesTo(user.email);
    expect(messages).toHaveLength(1);
    expect(messages[0]!.Subject).toBe('Reset your password');
    expect(linkPattern('en').test(messages[0]!.Text)).toBe(true);
  });

  it('sends to an unverified, password-less account too (AC-3, D-01-33)', async () => {
    const user = await createUser({ verified: false, passwordHash: null });
    await requestReset(user.email, 'en');

    await app.processor.processDueEvents();

    expect(await findMessagesTo(user.email)).toHaveLength(1);
  });

  it('delivers the event and logs skipped when the user was deleted before dispatch (AC-3)', async () => {
    const user = await createUser({ passwordHash: 'x' });
    await requestReset(user.email, 'en');
    await db().query('DELETE FROM app.users WHERE id = $1', [user.id]);
    logs.clear();

    await app.processor.processDueEvents();

    expect((await rowForUser(user.id)).status).toBe('DELIVERED');
    expect(await passwordResetTokenRows(user.id)).toEqual([]);
    expect(await findMessagesTo(user.email, { waitMs: 1_000 })).toEqual([]);
    const skipped = lines('password reset email skipped');
    expect(skipped).toHaveLength(1);
    expect(skipped[0]).toMatchObject({ userId: user.id });
  });

  it('invalidates the earlier unused token, leaving the new row as the only unused one (AC-4)', async () => {
    const user = await createUser({ passwordHash: 'x' });
    await insertPasswordResetToken({
      userId: user.id,
      tokenHash: sha256(randomBytes(32).toString('base64url')),
      expiresAt: new Date(START.getTime() + 1_800_000),
    });
    await requestReset(user.email, 'en');

    await app.processor.processDueEvents();

    const rows = await passwordResetTokenRows(user.id);
    expect(rows).toHaveLength(2);
    expect(rows[0]!.invalidated_at).toEqual(START);
    expect(rows.filter((row) => row.invalidated_at === null)).toHaveLength(1);
    expect(rows[1]).toMatchObject({ consumed_at: null, invalidated_at: null });
  });

  it('writes no email, token, hash or link to the logs across request and dispatch, and one sent line with { userId } (AC-3, NFR-004)', async () => {
    const entered = `  ${uniqueTestEmail().toUpperCase()} `;
    const user = await createUser({
      email: entered.trim().toLowerCase(),
      passwordHash: 'x',
    });
    await requestReset(entered, 'uk');

    await app.processor.processDueEvents();

    const messages = await findMessagesTo(user.email);
    const token = linkPattern('uk').exec(messages[0]!.Text)![1]!;
    const raw = logs.raw();
    for (const secret of [
      entered.trim(),
      user.email,
      token,
      sha256(token),
      `/uk/reset-password?token=${token}`,
    ]) {
      expect(raw).not.toContain(secret);
    }
    const sent = lines('password reset email sent');
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ userId: user.id });
  });
});
