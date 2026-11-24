import { createHash, randomUUID } from 'node:crypto';
import { vi } from 'vitest';
import { EmailSender } from '../../../common/email-sender.js';
import { FakeClock } from '../../../../test/support/fake-clock.js';
import {
  cleanIdentity,
  closeIdentityDb,
  createUser,
  db,
  insertExternalIdentity,
  insertVerificationToken,
  verificationTokenRows,
} from '../../../../test/support/identity-fixtures.js';
import {
  captureLogs,
  type LogCapture,
} from '../../../../test/support/log-capture.js';
import { findMessagesTo } from '../../../../test/support/mailpit.js';
import {
  closeTestDb,
  compileOutboxTestModule,
  enqueue,
  rowForUser,
  type OutboxTestApp,
} from '../../../../test/support/outbox-test-module.js';
import { IdentityModule } from '../identity.module.js';

const START = new Date('2026-03-10T12:00:00.000Z');
const DAY = 86_400_000;
const WEB_ORIGIN = new URL(process.env.WEB_BASE_URL ?? 'http://localhost:3000')
  .origin;
const sha256 = (value: string) =>
  createHash('sha256').update(value).digest('hex');

/** The token of the one verification link in a message text. */
function tokenIn(text: string, locale: string): string {
  const match = new RegExp(
    `${WEB_ORIGIN.replaceAll('.', '\\.')}/${locale}/verify-email\\?token=([A-Za-z0-9_-]{43})`,
  ).exec(text);
  if (!match) throw new Error('no verification link in the message');
  return match[1]!;
}

describe('UserRegisteredHandler through the outbox (integration)', () => {
  let app: OutboxTestApp;
  let clock: FakeClock;
  let logs: LogCapture;
  const unknownUserIds: string[] = [];

  beforeEach(async () => {
    clock = new FakeClock(START);
    app = await compileOutboxTestModule({ clock, imports: [IdentityModule] });
    logs = captureLogs();
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    logs?.restore();
    await db().query(
      `DELETE FROM app.outbox_events WHERE type = 'identity.user_registered' AND ids->>'userId' = ANY($1::text[])`,
      [unknownUserIds.splice(0)],
    );
    await cleanIdentity();
    await app?.close();
  });

  afterAll(async () => {
    await closeIdentityDb();
    await closeTestDb();
  });

  const register = (userId: string, locale?: string) =>
    enqueue(app, {
      type: 'identity.user_registered',
      ids: { userId },
      locale,
    });
  const lines = (message: string) =>
    logs.entries().filter((entry) => entry.message === message);
  const customFields = (entry: Record<string, unknown>) =>
    Object.keys(entry).filter(
      (key) => !['level', 'message', 'context', 'timestamp'].includes(key),
    );

  describe('an Unverified user (AC-1, AC-3)', () => {
    it('sends one uk email to the stored address and stores only the hash of its token (AC-1, AC-3)', async () => {
      const user = await createUser({ verified: false });
      await register(user.id, 'uk');

      await app.processor.processDueEvents();

      expect((await rowForUser(user.id)).status).toBe('DELIVERED');
      const messages = await findMessagesTo(user.email);
      expect(messages).toHaveLength(1);
      expect(messages[0]!.Subject).toBe('Підтвердьте свою електронну адресу');
      const token = tokenIn(messages[0]!.Text, 'uk');
      expect(messages[0]!.HTML).toContain(
        `${WEB_ORIGIN}/uk/verify-email?token=${token}`,
      );
      const rows = await verificationTokenRows(user.id);
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({
        token_hash: sha256(token),
        expires_at: new Date(START.getTime() + DAY),
        consumed_at: null,
        invalidated_at: null,
      });
    });

    it('sends the en email when the event locale is not supported (AC-1)', async () => {
      const user = await createUser({ verified: false });
      await register(user.id, 'de');

      await app.processor.processDueEvents();

      const messages = await findMessagesTo(user.email);
      expect(messages).toHaveLength(1);
      expect(messages[0]!.Subject).toBe('Confirm your email address');
      expect(messages[0]!.Text).toContain(
        `${WEB_ORIGIN}/en/verify-email?token=`,
      );
    });

    it('invalidates the earlier unused token and leaves a consumed one alone (AC-1)', async () => {
      const user = await createUser({ verified: false });
      const expiresAt = new Date(START.getTime() + DAY);
      const consumedAt = new Date(START.getTime() - 1000);
      await insertVerificationToken({
        userId: user.id,
        tokenHash: sha256(randomUUID()),
        expiresAt,
      });
      await insertVerificationToken({
        userId: user.id,
        tokenHash: sha256(randomUUID()),
        expiresAt,
        consumedAt,
      });
      await register(user.id, 'en');

      await app.processor.processDueEvents();

      const rows = await verificationTokenRows(user.id);
      expect(rows).toHaveLength(3);
      const unused = rows.filter(
        (row) => row.consumed_at === null && row.invalidated_at === null,
      );
      const invalidated = rows.filter((row) => row.invalidated_at !== null);
      expect(unused).toHaveLength(1);
      expect(invalidated).toHaveLength(1);
      expect(invalidated[0]!.invalidated_at).toEqual(clock.now());
      expect(rows.find((row) => row.consumed_at !== null)).toMatchObject({
        consumed_at: consumedAt,
        invalidated_at: null,
      });
    });

    it('logs one line with exactly { userId } and keeps every secret out of the logs and the outbox row (AC-3)', async () => {
      const user = await createUser({ verified: false });
      await register(user.id, 'en');
      logs.clear();

      await app.processor.processDueEvents();

      const sent = lines('verification email sent');
      expect(sent).toHaveLength(1);
      expect(sent[0]).toMatchObject({ level: 'log', userId: user.id });
      expect(customFields(sent[0]!)).toEqual(['userId']);
      const [message] = await findMessagesTo(user.email);
      const token = tokenIn(message!.Text, 'en');
      const link = `${WEB_ORIGIN}/en/verify-email?token=${token}`;
      const raw = logs.raw();
      const row = JSON.stringify(await rowForUser(user.id));
      for (const secret of [token, sha256(token), link, user.email]) {
        expect(raw).not.toContain(secret);
        expect(row).not.toContain(secret);
      }
    });
  });

  describe('a failed send is retried with a fresh token (AC-1, AC-3)', () => {
    it('records only the error class and code, then sends one email whose link supersedes the unsent one', async () => {
      const user = await createUser({ verified: false });
      await register(user.id, 'en');
      let unsent: { to: string; text: string } | undefined;
      vi.spyOn(
        app.moduleRef.get(EmailSender, { strict: false }),
        'send',
      ).mockImplementationOnce((message) => {
        unsent = message;
        return Promise.reject(
          new Error(`smtp refused ${message.to}: ${message.text}`),
        );
      });
      logs.clear();

      await app.processor.processDueEvents();

      const failed = await rowForUser(user.id);
      expect(failed.status).toBe('PENDING');
      expect(failed.last_error).toBe('Error:UNKNOWN');
      expect(await verificationTokenRows(user.id)).toHaveLength(1);
      const unsentToken = tokenIn(unsent!.text, 'en');

      clock.advance(5_000);
      await app.processor.processDueEvents();

      expect((await rowForUser(user.id)).status).toBe('DELIVERED');
      const rows = await verificationTokenRows(user.id);
      expect(rows).toHaveLength(2);
      expect(rows[0]!.token_hash).toBe(sha256(unsentToken));
      expect(rows[0]!.invalidated_at).not.toBeNull();
      expect(rows[1]).toMatchObject({
        consumed_at: null,
        invalidated_at: null,
      });
      const messages = await findMessagesTo(user.email);
      expect(messages).toHaveLength(1);
      const sentToken = tokenIn(messages[0]!.Text, 'en');
      expect(sentToken).not.toBe(unsentToken);
      expect(sha256(sentToken)).toBe(rows[1]!.token_hash);

      const raw = logs.raw();
      const stored = JSON.stringify(failed);
      for (const secret of [
        user.email,
        unsentToken,
        sha256(unsentToken),
        sentToken,
        sha256(sentToken),
      ]) {
        expect(raw).not.toContain(secret);
        expect(stored).not.toContain(secret);
      }
    });
  });

  describe('nothing to send (AC-2)', () => {
    it('delivers the event for a Verified user without a token or an email, logging only { userId } (AC-2)', async () => {
      const user = await createUser({ verified: true });
      await register(user.id, 'en');
      logs.clear();

      await app.processor.processDueEvents();

      expect((await rowForUser(user.id)).status).toBe('DELIVERED');
      expect(await verificationTokenRows(user.id)).toEqual([]);
      expect(await findMessagesTo(user.email, { waitMs: 1_000 })).toEqual([]);
      const skipped = lines('verification email skipped');
      expect(skipped).toHaveLength(1);
      expect(skipped[0]).toMatchObject({ level: 'log', userId: user.id });
      expect(customFields(skipped[0]!)).toEqual(['userId']);
      expect(logs.raw()).not.toContain(user.email);
    });

    it('delivers the event for a Google-created account (Verified, no password, linked identity) without a token or an email (US-01-16-api AC-2, GOOG-03)', async () => {
      const user = await createUser({ verified: true, passwordHash: null });
      await insertExternalIdentity({
        userId: user.id,
        subject: `sub-${randomUUID()}`,
        emailAtLink: user.email,
      });
      await register(user.id, 'uk');
      logs.clear();

      await app.processor.processDueEvents();

      expect((await rowForUser(user.id)).status).toBe('DELIVERED');
      expect(await verificationTokenRows(user.id)).toEqual([]);
      expect(await findMessagesTo(user.email, { waitMs: 1_000 })).toEqual([]);
      const skipped = lines('verification email skipped');
      expect(skipped).toHaveLength(1);
      expect(skipped[0]).toMatchObject({ level: 'log', userId: user.id });
      expect(lines('verification email sent')).toEqual([]);
      expect(logs.raw()).not.toContain(user.email);
    });

    it('delivers the event for a user that does not exist without a token or an email (AC-2)', async () => {
      const userId = randomUUID();
      unknownUserIds.push(userId);
      await register(userId, 'en');
      logs.clear();

      await app.processor.processDueEvents();

      expect((await rowForUser(userId)).status).toBe('DELIVERED');
      const tokens = await db().query(
        'SELECT 1 FROM app.email_verification_tokens WHERE user_id = $1',
        [userId],
      );
      expect(tokens.rowCount).toBe(0);
      const skipped = lines('verification email skipped');
      expect(skipped).toHaveLength(1);
      expect(skipped[0]).toMatchObject({ userId });
      expect(customFields(skipped[0]!)).toEqual(['userId']);
    });
  });
});
