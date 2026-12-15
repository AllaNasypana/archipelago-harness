import { ConfigModule } from '@nestjs/config';
import { Test, type TestingModule } from '@nestjs/testing';
import { FakeClock } from '../../../../test/support/fake-clock.js';
import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from '../../../../test/support/identity-fixtures.js';
import { createUserWithWorkspace } from '../../../../test/support/project-fixtures.js';
import {
  finalizeWeek,
  insertWeek,
  weekRowsOf,
} from '../../../../test/support/week-fixtures.js';
import { Clock } from '../../../common/clock.js';
import { UnitOfWork } from '../../../common/unit-of-work.js';
import { WeekCalendar, WeekStatus } from '../contracts/index.js';
import { WeeksModule } from '../weeks.module.js';

const W1 = '2026-03-09';
const W2 = '2026-03-16';
const at = (iso: string) => new Date(iso);

describe('WeekCalendar.weeksOfInstants on PostgreSQL (int, US-05-01-api AC-4 to AC-6)', () => {
  let moduleRef: TestingModule;
  let unitOfWork: UnitOfWork;
  let calendar: WeekCalendar;
  let status: WeekStatus;
  const clock = new FakeClock();

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [ConfigModule.forRoot(), WeeksModule],
    })
      .overrideProvider(Clock)
      .useValue(clock)
      .compile();
    await moduleRef.init();
    unitOfWork = moduleRef.get(UnitOfWork, { strict: false });
    calendar = moduleRef.get(WeekCalendar);
    status = moduleRef.get(WeekStatus);
  });

  afterEach(cleanIdentity);

  afterAll(async () => {
    await moduleRef?.close();
    await closeIdentityDb();
  });

  const weeksOf = (workspaceId: string, ...instants: Date[]) =>
    unitOfWork.run((tx) => calendar.weeksOfInstants(workspaceId, instants, tx));

  const addEntry = (workspaceId: string, timeZone: string, monday: string) =>
    db().query(
      `INSERT INTO app.workspace_time_zones (workspace_id, time_zone, effective_from_week)
       VALUES ($1, $2, $3)`,
      [workspaceId, timeZone, monday],
    );

  describe('a second timezone entry (AC-4)', () => {
    it('keeps the earlier week and zone before the new entry starts (AC-4)', async () => {
      const { workspaceId } = await createUserWithWorkspace();
      // Tokyo Monday 2026-06-01 00:00 is 2026-05-31T15:00:00Z.
      await addEntry(workspaceId, 'Asia/Tokyo', '2026-06-01');

      await expect(
        weeksOf(
          workspaceId,
          at('2026-03-18T12:00:00Z'),
          at('2026-05-31T14:59:59.999Z'),
          at('2026-05-31T15:00:00Z'),
        ),
      ).resolves.toEqual([
        { weekStart: W2, timeZone: 'UTC' },
        { weekStart: '2026-05-25', timeZone: 'UTC' },
        { weekStart: '2026-06-01', timeZone: 'Asia/Tokyo' },
      ]);
    });

    it('answers the west gap instant like currentWeek at that instant (AC-4, D-05-07)', async () => {
      const { workspaceId } = await createUserWithWorkspace();
      // New York Monday 2026-11-02 00:00 is 05:00Z; 02:00Z is already Monday in UTC.
      await addEntry(workspaceId, 'America/New_York', '2026-11-02');
      const gap = at('2026-11-02T02:00:00Z');
      clock.set(gap);

      const [ref] = await weeksOf(workspaceId, gap);
      const current = await unitOfWork.run((tx) =>
        calendar.currentWeek(workspaceId, tx),
      );

      expect(ref).toEqual({ weekStart: '2026-11-02', timeZone: 'UTC' });
      expect(current.weekStart).toBe(ref!.weekStart);
      await expect(
        weeksOf(workspaceId, at('2026-11-02T05:00:00Z')),
      ).resolves.toEqual([
        { weekStart: '2026-11-02', timeZone: 'America/New_York' },
      ]);
    });
  });

  describe('the finalized read (AC-5)', () => {
    const instants = [
      at('2026-03-10T10:00:00Z'),
      at('2026-03-17T10:00:00Z'),
      at('2026-03-24T10:00:00Z'),
    ];

    const finalizedOfInstants = (workspaceId: string) =>
      unitOfWork.run(async (tx) => {
        const refs = await calendar.weeksOfInstants(workspaceId, instants, tx);
        const finalized = await status.finalizedOf(
          { workspaceId, dates: refs.map((ref) => ref.weekStart) },
          tx,
        );
        return [...finalized].sort();
      });

    it('lists exactly the finalized Mondays; a row-less and an open week are open (AC-5)', async () => {
      const { workspaceId } = await createUserWithWorkspace();
      await insertWeek(workspaceId, W1, true);
      await insertWeek(workspaceId, W2);

      await expect(finalizedOfInstants(workspaceId)).resolves.toEqual([W1]);
    });

    it('creates no week row and leaves the answer unchanged by finalizing (AC-5)', async () => {
      const { workspaceId } = await createUserWithWorkspace();
      await insertWeek(workspaceId, W2);
      const before = await weeksOf(workspaceId, ...instants);

      await finalizedOfInstants(workspaceId);
      await finalizeWeek(workspaceId, W2);

      expect(await weekRowsOf(workspaceId)).toEqual([
        { week_start: W2, finalized: true },
      ]);
      expect(await weeksOf(workspaceId, ...instants)).toEqual(before);
      await expect(finalizedOfInstants(workspaceId)).resolves.toEqual([W2]);
    });

    it('takes no lock on the week row (AC-5)', async () => {
      const { workspaceId } = await createUserWithWorkspace();
      await insertWeek(workspaceId, W2, true);
      const other = await db().connect();
      try {
        await other.query("SET lock_timeout = '300ms'");
        await unitOfWork.run(async (tx) => {
          const refs = await calendar.weeksOfInstants(
            workspaceId,
            instants,
            tx,
          );
          await status.finalizedOf(
            { workspaceId, dates: refs.map((ref) => ref.weekStart) },
            tx,
          );
          await expect(
            other.query(
              'SELECT 1 FROM app.weeks WHERE workspace_id = $1 AND week_start = $2::date FOR UPDATE',
              [workspaceId, W2],
            ),
          ).resolves.toMatchObject({ rowCount: 1 });
        });
      } finally {
        other.release();
      }
    });
  });

  it('reads only the given Workspace, in the caller transaction (AC-6)', async () => {
    const first = await createUserWithWorkspace();
    const second = await createUserWithWorkspace();
    await addEntry(second.workspaceId, 'Asia/Tokyo', W1);
    const instant = at('2026-03-15T23:30:00Z');

    await expect(weeksOf(first.workspaceId, instant)).resolves.toEqual([
      { weekStart: W1, timeZone: 'UTC' },
    ]);
    await expect(weeksOf(second.workspaceId, instant)).resolves.toEqual([
      { weekStart: W2, timeZone: 'Asia/Tokyo' },
    ]);
  });

  it('throws the constant Error for a Workspace with no entry (AC-2)', async () => {
    const { workspaceId } = await createUserWithWorkspace({
      withTimeZone: false,
    });

    await expect(
      weeksOf(workspaceId, at('2026-03-18T00:00:00Z')),
    ).rejects.toThrow('weeks: no timezone entry for the instant');
  });
});
