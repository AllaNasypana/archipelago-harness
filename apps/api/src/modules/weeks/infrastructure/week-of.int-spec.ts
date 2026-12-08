import { ConfigModule } from '@nestjs/config';
import { Test, type TestingModule } from '@nestjs/testing';
import { UnitOfWork } from '../../../common/unit-of-work.js';
import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from '../../../../test/support/identity-fixtures.js';
import { createUserWithWorkspace } from '../../../../test/support/project-fixtures.js';
import { WeekCalendar } from '../contracts/index.js';
import { WeeksModule } from '../weeks.module.js';

describe('WeekCalendar.weekOf on PostgreSQL (int, US-04-01-api AC-1, AC-7, D-04-10)', () => {
  let moduleRef: TestingModule;
  let unitOfWork: UnitOfWork;
  let calendar: WeekCalendar;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [ConfigModule.forRoot(), WeeksModule],
    }).compile();
    await moduleRef.init();
    unitOfWork = moduleRef.get(UnitOfWork, { strict: false });
    calendar = moduleRef.get(WeekCalendar);
  });

  afterEach(cleanIdentity);

  afterAll(async () => {
    await moduleRef?.close();
    await closeIdentityDb();
  });

  const weekOf = (workspaceId: string, date: string) =>
    unitOfWork.run((tx) => calendar.weekOf(workspaceId, date, tx));

  it('answers the Monday and the zone of the stored entry (AC-1)', async () => {
    const { workspaceId } = await createUserWithWorkspace();

    await expect(weekOf(workspaceId, '2026-03-18')).resolves.toEqual({
      weekStart: '2026-03-16',
      timeZone: 'UTC',
    });
  });

  it('keeps a past week in its zone after a second entry is written (AC-1, D-04-10)', async () => {
    const { workspaceId } = await createUserWithWorkspace();
    await db().query(
      `INSERT INTO app.workspace_time_zones (workspace_id, time_zone, effective_from_week)
       VALUES ($1, 'Asia/Tokyo', '2026-06-01')`,
      [workspaceId],
    );

    await expect(weekOf(workspaceId, '2026-03-18')).resolves.toEqual({
      weekStart: '2026-03-16',
      timeZone: 'UTC',
    });
    await expect(weekOf(workspaceId, '2026-06-03')).resolves.toEqual({
      weekStart: '2026-06-01',
      timeZone: 'Asia/Tokyo',
    });
  });

  it('throws when the Workspace has no timezone entry (AC-7)', async () => {
    const { workspaceId } = await createUserWithWorkspace({
      withTimeZone: false,
    });

    await expect(weekOf(workspaceId, '2026-03-18')).rejects.toThrow(
      'weeks: no timezone entry for the week',
    );
  });
});
