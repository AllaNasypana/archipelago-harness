import { createHash, randomBytes } from 'node:crypto';
import { FakeClock } from '../../../../test/support/fake-clock.js';
import {
  cleanIdentity,
  closeIdentityDb,
  createUser,
  db,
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
  rowForUser,
  type OutboxTestApp,
} from '../../../../test/support/outbox-test-module.js';
import { uniqueClientIp } from '../../../../test/support/throttle-fixtures.js';
import { VerificationLinkInvalidError } from '../domain/errors.js';
import { IdentityModule } from '../identity.module.js';
import { RequestVerificationEmail } from './request-verification-email.js';
import { VerifyEmail } from './verify-email.js';

const START = new Date('2026-03-10T12:00:00.000Z');
const DAY = 86_400_000;
const WEB_ORIGIN = new URL(process.env.WEB_BASE_URL ?? 'http://localhost:3000')
  .origin;
const sha256 = (value: string) =>
  createHash('sha256').update(value).digest('hex');

describe('VerificationEmailRequestedHandler through the outbox (integration, US-01-14-api AC-6)', () => {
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

  const requestResend = (userId: string, locale: unknown) =>
    app.moduleRef
      .get(RequestVerificationEmail, { strict: false })
      .execute({ userId, clientKey: uniqueClientIp(), locale });
  const lines = (message: string) =>
    logs.entries().filter((entry) => entry.message === message);

  it('mails a new uk link, invalidates the earlier unused token and makes the earlier link answer verification_link_invalid (AC-6)', async () => {
    const user = await createUser({ verified: false });
    const earlierToken = randomBytes(32).toString('base64url');
    await insertVerificationToken({
      userId: user.id,
      tokenHash: sha256(earlierToken),
      expiresAt: new Date(START.getTime() + DAY),
    });
    await requestResend(user.id, 'uk');

    await app.processor.processDueEvents();

    expect((await rowForUser(user.id)).status).toBe('DELIVERED');
    const messages = await findMessagesTo(user.email);
    expect(messages).toHaveLength(1);
    const link = new RegExp(
      `${WEB_ORIGIN.replaceAll('.', '\\.')}/uk/verify-email\\?token=([A-Za-z0-9_-]{43})`,
    ).exec(messages[0]!.Text);
    expect(link, 'the email must carry a /uk/verify-email link').not.toBeNull();
    const rows = await verificationTokenRows(user.id);
    expect(rows).toHaveLength(2);
    expect(rows[0]!.invalidated_at).toEqual(START);
    expect(rows[1]).toMatchObject({
      token_hash: sha256(link![1]!),
      consumed_at: null,
      invalidated_at: null,
    });
    await expect(
      app.moduleRef
        .get(VerifyEmail, { strict: false })
        .execute({ token: earlierToken }),
    ).rejects.toBeInstanceOf(VerificationLinkInvalidError);
    expect(lines('verification email sent')).toHaveLength(1);
  });

  it('sends nothing and logs skipped when the user was verified before dispatch (AC-6)', async () => {
    const user = await createUser({ verified: false });
    await requestResend(user.id, 'en');
    await db().query(
      'UPDATE app.users SET email_verified_at = $2 WHERE id = $1',
      [user.id, START],
    );
    logs.clear();

    await app.processor.processDueEvents();

    expect((await rowForUser(user.id)).status).toBe('DELIVERED');
    expect(await verificationTokenRows(user.id)).toEqual([]);
    expect(await findMessagesTo(user.email, { waitMs: 1_000 })).toEqual([]);
    const skipped = lines('verification email skipped');
    expect(skipped).toHaveLength(1);
    expect(skipped[0]).toMatchObject({ userId: user.id });
  });
});
