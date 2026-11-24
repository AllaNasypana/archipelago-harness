import { randomUUID } from 'node:crypto';
import { FakeClock } from '../../../test/support/fake-clock.js';
import { findMessagesTo } from '../../../test/support/mailpit.js';
import {
  cleanTestEvents,
  closeTestDb,
  compileOutboxTestModule,
  enqueue,
  rowForUser,
  type OutboxTestApp,
} from '../../../test/support/outbox-test-module.js';
import {
  TEST_EMAIL,
  TEST_EMAIL_TYPE,
  TEST_RECIPIENTS,
  TestEmailHandler,
} from '../../../test/support/test-email-handler.js';

describe('outbox email delivery', () => {
  let app: OutboxTestApp;

  beforeEach(async () => {
    app = await compileOutboxTestModule({
      clock: new FakeClock(),
      handlers: [TestEmailHandler],
    });
    await cleanTestEvents();
  });

  afterEach(async () => {
    await app?.close();
  });

  afterAll(closeTestDb);

  it.each<[string | undefined, 'en' | 'uk']>([
    ['uk', 'uk'],
    ['de', 'en'],
    [undefined, 'en'],
  ])(
    'enqueued with locale %j is stored and sent as %s (AC-6)',
    async (locale, expected) => {
      const userId = randomUUID();
      const to = `${randomUUID()}@example.test`;
      TEST_RECIPIENTS.set(userId, to);

      await enqueue(app, { type: TEST_EMAIL_TYPE, ids: { userId }, locale });
      expect((await rowForUser(userId)).locale).toBe(expected);
      await app.processor.processDueEvents();

      expect((await rowForUser(userId)).status).toBe('DELIVERED');
      const messages = await findMessagesTo(to);
      expect(messages).toHaveLength(1);
      expect(messages[0]?.Subject).toBe(TEST_EMAIL[expected].subject);
      expect(messages[0]?.Text).toContain(TEST_EMAIL[expected].text);
    },
  );
});
