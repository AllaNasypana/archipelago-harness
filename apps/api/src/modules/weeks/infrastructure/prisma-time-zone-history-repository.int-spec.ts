import { ConfigModule } from '@nestjs/config';
import { Test, type TestingModule } from '@nestjs/testing';
import { UnitOfWork } from '../../../common/unit-of-work.js';
import { DatabaseModule } from '../../../infrastructure/database/database.module.js';
import {
  cleanIdentity,
  closeIdentityDb,
} from '../../../../test/support/identity-fixtures.js';
import { createUserWithWorkspace } from '../../../../test/support/project-fixtures.js';
import { timeZoneRowsOf } from '../../../../test/support/registration-fixtures.js';
import type { TimeZoneEntry } from '../domain/week.js';
import { PrismaTimeZoneHistoryRepository } from './prisma-time-zone-history-repository.js';

describe('PrismaTimeZoneHistoryRepository (US-03-11-api AC-4, api-patterns §6)', () => {
  let moduleRef: TestingModule;
  let unitOfWork: UnitOfWork;
  const history = new PrismaTimeZoneHistoryRepository();

  const insert = (workspaceId: string, entry: TimeZoneEntry) =>
    unitOfWork.run((tx) => history.insert({ workspaceId, ...entry }, tx));
  const listOf = (workspaceId: string) =>
    unitOfWork.run((tx) => history.listOf(workspaceId, tx));
  const byWeek = (a: TimeZoneEntry, b: TimeZoneEntry) =>
    a.effectiveFromWeek.localeCompare(b.effectiveFromWeek);

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [ConfigModule.forRoot(), DatabaseModule],
    }).compile();
    await moduleRef.init();
    unitOfWork = moduleRef.get(UnitOfWork, { strict: false });
  });

  afterEach(cleanIdentity);

  afterAll(async () => {
    await moduleRef?.close();
    await closeIdentityDb();
  });

  it('inserts an entry and lists it back with the week as a YYYY-MM-DD string (AC-4, ADR-006)', async () => {
    const { workspaceId } = await createUserWithWorkspace({
      withTimeZone: false,
    });

    await insert(workspaceId, {
      timeZone: 'Europe/Kyiv',
      effectiveFromWeek: '2026-03-09',
    });

    const listed = await listOf(workspaceId);
    expect(listed).toEqual([
      { timeZone: 'Europe/Kyiv', effectiveFromWeek: '2026-03-09' },
    ]);
    expect(typeof listed[0]!.effectiveFromWeek).toBe('string');
    expect(await timeZoneRowsOf(workspaceId)).toEqual([
      { time_zone: 'Europe/Kyiv', effective_from_week: '2026-03-09' },
    ]);
  });

  it('lists every entry of the Workspace (AC-4)', async () => {
    const { workspaceId } = await createUserWithWorkspace({
      withTimeZone: false,
    });
    await insert(workspaceId, {
      timeZone: 'America/New_York',
      effectiveFromWeek: '2026-10-26',
    });
    await insert(workspaceId, {
      timeZone: 'Europe/Kyiv',
      effectiveFromWeek: '2026-11-02',
    });

    expect((await listOf(workspaceId)).sort(byWeek)).toEqual([
      { timeZone: 'America/New_York', effectiveFromWeek: '2026-10-26' },
      { timeZone: 'Europe/Kyiv', effectiveFromWeek: '2026-11-02' },
    ]);
  });

  it('does not list the rows of another Workspace (AC-4)', async () => {
    const mine = await createUserWithWorkspace({ withTimeZone: false });
    const other = await createUserWithWorkspace({ withTimeZone: false });
    await insert(mine.workspaceId, {
      timeZone: 'Asia/Tokyo',
      effectiveFromWeek: '2026-03-09',
    });
    await insert(other.workspaceId, {
      timeZone: 'UTC',
      effectiveFromWeek: '2026-03-09',
    });

    expect(await listOf(mine.workspaceId)).toEqual([
      { timeZone: 'Asia/Tokyo', effectiveFromWeek: '2026-03-09' },
    ]);
  });

  it('lists nothing for a Workspace without entries (AC-4)', async () => {
    const { workspaceId } = await createUserWithWorkspace({
      withTimeZone: false,
    });

    expect(await listOf(workspaceId)).toEqual([]);
  });

  it('rejects a second entry for the same Workspace and week and keeps the first (AC-4)', async () => {
    const { workspaceId } = await createUserWithWorkspace({
      withTimeZone: false,
    });
    await insert(workspaceId, {
      timeZone: 'Europe/Kyiv',
      effectiveFromWeek: '2026-03-09',
    });

    await expect(
      insert(workspaceId, {
        timeZone: 'UTC',
        effectiveFromWeek: '2026-03-09',
      }),
    ).rejects.toThrow();

    expect(await listOf(workspaceId)).toEqual([
      { timeZone: 'Europe/Kyiv', effectiveFromWeek: '2026-03-09' },
    ]);
  });

  it('rejects a week that is not a Monday and writes nothing (AC-4, ADR-014 local Monday)', async () => {
    const { workspaceId } = await createUserWithWorkspace({
      withTimeZone: false,
    });
    await insert(workspaceId, {
      timeZone: 'Europe/Kyiv',
      effectiveFromWeek: '2026-03-09',
    });

    await expect(
      insert(workspaceId, {
        timeZone: 'Europe/Kyiv',
        effectiveFromWeek: '2026-03-10',
      }),
    ).rejects.toThrow();

    expect(await listOf(workspaceId)).toEqual([
      { timeZone: 'Europe/Kyiv', effectiveFromWeek: '2026-03-09' },
    ]);
  });
});
