import { type Type } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test, type TestingModule } from '@nestjs/testing';
import pg from 'pg';
import { Clock } from '../../src/common/clock.js';
import {
  Outbox,
  type NewOutboxEvent,
  type OutboxHandler,
} from '../../src/common/outbox.js';
import { UnitOfWork } from '../../src/common/unit-of-work.js';
import { parseDatabaseConfig } from '../../src/infrastructure/database/database-config.js';
import { PrismaService } from '../../src/infrastructure/database/prisma.service.js';
import { PrismaUnitOfWork } from '../../src/infrastructure/database/prisma-unit-of-work.js';
import { EmailModule } from '../../src/infrastructure/email/email.module.js';
import { JsonLogger } from '../../src/infrastructure/logging/json-logger.js';
import { OutboxPoller } from '../../src/infrastructure/outbox/outbox-poller.js';
import { OutboxProcessor } from '../../src/infrastructure/outbox/outbox-processor.js';
import {
  OUTBOX_SETTINGS,
  type OutboxSettings,
} from '../../src/infrastructure/outbox/outbox-settings.js';
import { OutboxModule } from '../../src/infrastructure/outbox/outbox.module.js';
import type { FakeClock } from './fake-clock.js';

export const TEST_SETTINGS: OutboxSettings = {
  maxAttempts: 3,
  retryDelaysMs: [1_000, 2_000],
  claimExpiryMs: 60_000,
  batchSize: 10,
  pollIntervalMs: 1_000,
};

export interface OutboxTestApp {
  moduleRef: TestingModule;
  outbox: Outbox;
  processor: OutboxProcessor;
  unitOfWork: UnitOfWork;
  close(): Promise<void>;
}

export interface CompileOptions {
  clock: FakeClock;
  settings?: Partial<OutboxSettings>;
  /** An instance is provided as a value; a class is instantiated by Nest (it may inject ports). */
  handlers?: (OutboxHandler | Type<OutboxHandler>)[];
  /** Wraps a real Unit of Work, so a test can make a later write fail. */
  wrapUnitOfWork?: (real: UnitOfWork) => UnitOfWork;
  /** Extra modules (e.g. `IdentityModule`), so a real handler runs through the real outbox. */
  imports?: Type<unknown>[];
}

/**
 * Real OutboxModule and EmailModule, with the fake clock, test settings and an inert poller so no
 * background tick races a test. `setLogger` runs before `compile()`: the default testing logger
 * would discard `log` and `warn`.
 */
export async function compileOutboxTestModule(
  options: CompileOptions,
): Promise<OutboxTestApp> {
  const providers = (options.handlers ?? []).map((handler) =>
    typeof handler === 'function'
      ? handler
      : { provide: Symbol(handler.type), useValue: handler },
  );

  let prisma: PrismaService | undefined;
  const builder = Test.createTestingModule({
    imports: [
      ConfigModule.forRoot(),
      EmailModule,
      OutboxModule,
      ...(options.imports ?? []),
    ],
    providers,
  })
    .overrideProvider(Clock)
    .useValue(options.clock)
    .overrideProvider(OUTBOX_SETTINGS)
    .useValue({ ...TEST_SETTINGS, ...options.settings })
    .overrideProvider(OutboxPoller)
    .useValue({});

  if (options.wrapUnitOfWork) {
    prisma = new PrismaService(parseDatabaseConfig(process.env));
    builder
      .overrideProvider(UnitOfWork)
      .useValue(options.wrapUnitOfWork(new PrismaUnitOfWork(prisma)));
  }

  const moduleRef = await builder.setLogger(new JsonLogger()).compile();
  await moduleRef.init();

  return {
    moduleRef,
    outbox: moduleRef.get(Outbox, { strict: false }),
    processor: moduleRef.get(OutboxProcessor, { strict: false }),
    unitOfWork: moduleRef.get(UnitOfWork, { strict: false }),
    close: async () => {
      await moduleRef.close();
      await prisma?.$disconnect();
    },
  };
}

export function enqueue(
  app: OutboxTestApp,
  event: NewOutboxEvent,
): Promise<void> {
  return app.unitOfWork.run((tx) => app.outbox.enqueue(event, tx));
}

// Observer on the test database, independent of the code under test.
let pool: pg.Pool | undefined;
const db = (): pg.Pool =>
  (pool ??= new pg.Pool({ connectionString: process.env.DATABASE_URL }));

export interface OutboxRow {
  id: string;
  type: string;
  ids: Record<string, string>;
  locale: string;
  status: 'PENDING' | 'PROCESSING' | 'DELIVERED' | 'FAILED';
  attempts: number;
  next_attempt_at: Date;
  locked_until: Date | null;
  last_error: string | null;
}

export async function rowsForUser(userId: string): Promise<OutboxRow[]> {
  const result = await db().query<OutboxRow>(
    `SELECT * FROM app.outbox_events WHERE ids->>'userId' = $1 ORDER BY created_at`,
    [userId],
  );
  return result.rows;
}

export async function rowForUser(userId: string): Promise<OutboxRow> {
  const rows = await rowsForUser(userId);
  if (rows.length !== 1)
    throw new Error(`expected one outbox row, found ${rows.length}`);
  return rows[0]!;
}

export async function countTestEvents(
  status?: OutboxRow['status'],
): Promise<number> {
  const result = status
    ? await db().query(
        `SELECT count(*)::int AS n FROM app.outbox_events WHERE type LIKE 'test.%' AND status = $1::app.outbox_status`,
        [status],
      )
    : await db().query(
        `SELECT count(*)::int AS n FROM app.outbox_events WHERE type LIKE 'test.%'`,
      );
  return (result.rows[0] as { n: number }).n;
}

export async function outboxColumns(): Promise<string[]> {
  const result = await db().query<{ column_name: string }>(
    `SELECT column_name FROM information_schema.columns
     WHERE table_schema = 'app' AND table_name = 'outbox_events' ORDER BY column_name`,
  );
  return result.rows.map((row) => row.column_name);
}

/** Touches only rows whose type starts with `test.`. */
export async function cleanTestEvents(): Promise<void> {
  await db().query(`DELETE FROM app.outbox_events WHERE type LIKE 'test.%'`);
}

export async function closeTestDb(): Promise<void> {
  await pool?.end();
  pool = undefined;
}
