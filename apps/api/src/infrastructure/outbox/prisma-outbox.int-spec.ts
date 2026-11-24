import { randomUUID } from 'node:crypto';
import { InvalidOutboxEventError } from '../../common/outbox.js';
import { FakeClock } from '../../../test/support/fake-clock.js';
import {
  cleanTestEvents,
  closeTestDb,
  compileOutboxTestModule,
  countTestEvents,
  enqueue,
  outboxColumns,
  rowForUser,
  type OutboxTestApp,
} from '../../../test/support/outbox-test-module.js';

describe('PrismaOutbox', () => {
  let app: OutboxTestApp;

  beforeEach(async () => {
    app = await compileOutboxTestModule({ clock: new FakeClock() });
    await cleanTestEvents();
  });

  afterEach(async () => {
    await app?.close();
  });

  afterAll(closeTestDb);

  it('rejects an email address as an id and stores nothing (AC-2)', async () => {
    const attempt = enqueue(app, {
      type: 'test.recording',
      ids: { userId: 'alice@example.com' },
    });

    await expect(attempt).rejects.toBeInstanceOf(InvalidOutboxEventError);
    expect(await countTestEvents()).toBe(0);
  });

  it('stores type, ids and locale and no other payload column (AC-2)', async () => {
    const userId = randomUUID();

    await enqueue(app, {
      type: 'test.recording',
      ids: { userId },
      locale: 'uk',
    });

    expect(await rowForUser(userId)).toMatchObject({
      type: 'test.recording',
      ids: { userId },
      locale: 'uk',
    });
    expect(await outboxColumns()).toEqual(
      [
        'attempts',
        'created_at',
        'id',
        'ids',
        'last_error',
        'locale',
        'locked_until',
        'next_attempt_at',
        'status',
        'type',
        'updated_at',
      ].sort(),
    );
  });
});
