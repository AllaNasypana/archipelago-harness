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
  insertWeek,
  weekRowsOf,
} from '../../../../test/support/week-fixtures.js';
import { Clock } from '../../../common/clock.js';
import { FocusModule } from '../focus.module.js';
import { GetWeekPlanningState } from './get-week-planning-state.js';

const PAST = '2026-03-09';
const CURRENT = '2026-03-16';
const FUTURE = '2026-04-13';

describe('GetWeekPlanningState on PostgreSQL (int, US-06-01-api AC-1, AC-4, AC-5)', () => {
  let moduleRef: TestingModule;
  let useCase: GetWeekPlanningState;
  const clock = new FakeClock(new Date('2026-03-18T12:00:00Z'));

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [ConfigModule.forRoot(), FocusModule],
    })
      .overrideProvider(Clock)
      .useValue(clock)
      .compile();
    await moduleRef.init();
    useCase = moduleRef.get(GetWeekPlanningState, { strict: false });
  });

  beforeEach(() => clock.set(new Date('2026-03-18T12:00:00Z')));
  afterEach(cleanIdentity);

  afterAll(async () => {
    await moduleRef?.close();
    await closeIdentityDb();
  });

  it('answers finalized for a past week whose row has finalized_at (AC-4)', async () => {
    const { id, workspaceId } = await createUserWithWorkspace();
    await insertWeek(workspaceId, PAST, true);

    await expect(
      useCase.execute({ userId: id, week: PAST }),
    ).resolves.toMatchObject({ kind: 'past', finalized: true });
  });

  it.each([
    ['an open row', true],
    ['no row', false],
  ])(
    'answers not finalized for a past week with %s (AC-4)',
    async (_name, seeded) => {
      const { id, workspaceId } = await createUserWithWorkspace();
      if (seeded) await insertWeek(workspaceId, PAST, false);

      await expect(
        useCase.execute({ userId: id, week: PAST }),
      ).resolves.toMatchObject({ kind: 'past', finalized: false });
    },
  );

  it('never reports a current or future week as finalized, even with a finalized row (AC-4)', async () => {
    const { id, workspaceId } = await createUserWithWorkspace();
    await insertWeek(workspaceId, CURRENT, true);
    await insertWeek(workspaceId, FUTURE, true);

    await expect(
      useCase.execute({ userId: id, week: CURRENT }),
    ).resolves.toMatchObject({ kind: 'current', finalized: false });
    await expect(
      useCase.execute({ userId: id, week: FUTURE }),
    ).resolves.toMatchObject({ kind: 'future', finalized: false });
  });

  it('does not see the finalized week of another Workspace (AC-4, NFR-002, ADR-011)', async () => {
    const other = await createUserWithWorkspace();
    await insertWeek(other.workspaceId, PAST, true);
    const caller = await createUserWithWorkspace();

    await expect(
      useCase.execute({ userId: caller.id, week: PAST }),
    ).resolves.toMatchObject({ finalized: false });
    await expect(
      useCase.execute({ userId: other.id, week: PAST }),
    ).resolves.toMatchObject({ finalized: true });
  });

  it('keeps the boundaries and zone of a week before a later timezone entry (AC-5, BR-018 D22)', async () => {
    const { id, workspaceId } = await createUserWithWorkspace();
    await db().query(
      `INSERT INTO app.workspace_time_zones (workspace_id, time_zone, effective_from_week)
       VALUES ($1, 'Asia/Tokyo', '2026-06-01')`,
      [workspaceId],
    );

    await expect(
      useCase.execute({ userId: id, week: CURRENT }),
    ).resolves.toMatchObject({
      weekStart: CURRENT,
      weekEnd: '2026-03-22',
      timeZone: 'UTC',
    });
    await expect(
      useCase.execute({ userId: id, week: '2026-06-01' }),
    ).resolves.toMatchObject({
      weekEnd: '2026-06-07',
      timeZone: 'Asia/Tokyo',
    });
  });

  it('creates no week row when it reads a past, the current and a future week (AC-1, R5)', async () => {
    const { id, workspaceId } = await createUserWithWorkspace();

    for (const week of [PAST, CURRENT, FUTURE]) {
      await useCase.execute({ userId: id, week });
    }

    expect(await weekRowsOf(workspaceId)).toEqual([]);
  });
});
