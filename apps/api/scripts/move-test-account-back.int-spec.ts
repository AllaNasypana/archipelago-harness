import { randomUUID } from 'node:crypto';
import {
  accountRowsOf,
  addWeekData,
  moveBack,
  seedFullAccount,
  shiftDate,
  type Account,
  type Rows,
} from '../test/support/account-rows.js';
import {
  insertGoal,
  insertProgressEvent,
} from '../test/support/goal-fixtures.js';
import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from '../test/support/identity-fixtures.js';
import {
  createUserWithWorkspace,
  insertProject,
} from '../test/support/project-fixtures.js';
import {
  answersRowsOf,
  insertAnswers,
} from '../test/support/reflection-answers-fixtures.js';
import { finalizeWeek, insertWeek } from '../test/support/week-fixtures.js';
import { weekAfter, weekOfInstant } from '../src/modules/weeks/domain/week.js';
import { MoveRefusal } from './move-test-account-back.js';

const NOW = new Date('2026-03-18T12:00:00.000Z');
const W = '2026-03-16';

/** Spec, Moved data: written out here so that a column the command forgets fails the test. */
const MOVED: Record<string, { dates?: string[]; instants?: string[] }> = {
  workspace_time_zones: { dates: ['effective_from_week'] },
  weeks: { dates: ['week_start'] },
  reflection_answers: { dates: ['week_start'] },
  weekly_plans: { dates: ['week_start'], instants: ['created_at'] },
  weekly_plan_versions: { instants: ['confirmed_at'] },
  contributions: { dates: ['date'], instants: ['created_at', 'updated_at'] },
  projects: { instants: ['created_at', 'archived_at', 'updated_at'] },
  goals: { instants: ['created_at', 'archived_at', 'updated_at'] },
  goal_transitions: { instants: ['occurred_at', 'created_at'] },
  goal_progress_events: { instants: ['occurred_at'] },
};

/** The rows with each moved instant as epoch milliseconds, everything moved `weeks` earlier. */
function movedBy(rows: Rows, weeks: number): Rows {
  return Object.fromEntries(
    Object.entries(rows).map(([table, found]) => [
      table,
      found.map((row) => {
        const copy = { ...row };
        for (const column of MOVED[table]?.dates ?? []) {
          copy[column] = shiftDate(row[column] as string, -7 * weeks);
        }
        for (const column of MOVED[table]?.instants ?? []) {
          if (row[column] !== null) {
            copy[column] =
              Date.parse(row[column] as string) - weeks * 7 * 86_400_000;
          }
        }
        return copy;
      }),
    ]),
  );
}

const revisionOf = (rows: Rows) => Number(rows.workspaces![0]!.revision);
const withoutRevision = (rows: Rows): Rows => ({
  ...rows,
  workspaces: rows.workspaces!.map((row) => ({ ...row, revision: null })),
});

const columnOf = async (sql: string, workspaceId: string): Promise<string[]> =>
  (await db().query<{ value: string }>(sql, [workspaceId])).rows.map(
    (row) => row.value,
  );
const planWeeks = (id: string) =>
  columnOf(
    `SELECT to_char(week_start, 'YYYY-MM-DD') AS value FROM app.weekly_plans
      WHERE workspace_id = $1 ORDER BY week_start`,
    id,
  );
const weekRows = (id: string) =>
  columnOf(
    `SELECT to_char(week_start, 'YYYY-MM-DD') AS value FROM app.weeks
      WHERE workspace_id = $1 ORDER BY week_start`,
    id,
  );
const eventTimes = async (workspaceId: string): Promise<string[]> =>
  (
    await db().query<{ occurred_at: Date }>(
      `SELECT occurred_at FROM app.goal_progress_events WHERE workspace_id = $1
        ORDER BY occurred_at`,
      [workspaceId],
    )
  ).rows.map((row) => row.occurred_at.toISOString());

/** The refusal's text, and every row of the account as it was. */
async function expectRefused(
  account: Pick<Account, 'email' | 'workspaceId'>,
  email: string,
  message: string,
) {
  const before = await accountRowsOf(account.workspaceId);

  const error: unknown = await moveBack(email, 1, NOW).then(
    () => undefined,
    (failure: unknown) => failure,
  );

  expect(error).toBeInstanceOf(MoveRefusal);
  expect((error as Error).message).toBe(message);
  expect(await accountRowsOf(account.workspaceId)).toEqual(before);
}

/** A plan with no other rows, `ahead` weeks after the current one. */
async function planAhead(account: Account, ahead: number) {
  await db().query(
    `INSERT INTO app.weekly_plans (workspace_id, week_start) VALUES ($1, $2::date)`,
    [account.workspaceId, shiftDate(W, 7 * ahead)],
  );
}

/** An account whose Events lie at the given instants, its one timezone `Europe/Kyiv`. */
async function kyivEvents(firstWeek: string, instants: string[]) {
  const user = await createUserWithWorkspace({ withTimeZone: false });
  const { workspaceId } = user;
  await db().query(
    `INSERT INTO app.workspace_time_zones (workspace_id, time_zone, effective_from_week)
     VALUES ($1, 'Europe/Kyiv', $2::date)`,
    [workspaceId, firstWeek],
  );
  const projectId = await insertProject({
    workspaceId,
    name: 'Health',
    nameKey: 'health',
    priority: 1,
  });
  const goalId = await insertGoal({
    workspaceId,
    projectId,
    name: 'Run',
    nameKey: 'run',
    priority: 2,
  });
  for (const [index, instant] of instants.entries()) {
    await insertProgressEvent({
      workspaceId,
      goalId,
      previousProgress: index,
      newProgress: index + 1,
      occurredAt: new Date(instant),
    });
  }
  return user;
}

describe('moveAccountBack (integration, US-00-41-api)', () => {
  afterEach(cleanIdentity);
  afterAll(closeIdentityDb);

  describe('all columns', () => {
    it('moves every listed column N weeks earlier and leaves every other one (AC-1)', async () => {
      const account = await seedFullAccount({ firstWeek: W });
      const before = await accountRowsOf(account.workspaceId);
      for (const table of Object.keys(MOVED))
        expect(before[table] ?? []).not.toEqual([]);

      const result = await moveBack(account.email, 2, NOW);

      const after = await accountRowsOf(account.workspaceId);
      expect(withoutRevision(movedBy(after, 0))).toEqual(
        withoutRevision(movedBy(before, 2)),
      );
      expect(revisionOf(after)).toBeGreaterThan(revisionOf(before));
      expect(result).toEqual({
        firstWeekStart: '2026-03-02',
        moved: {
          projects: 2,
          goals: 2,
          goalTransitions: 1,
          progressEvents: 2,
          contributions: 1,
          plans: 1,
          planVersions: 2,
        },
      });
    });
  });

  it('moves the answers of two neighbouring weeks by one week (US-08-06-api, D-08-09)', async () => {
    const account = await seedFullAccount({ firstWeek: W });
    const { workspaceId } = account;
    // The later week's row is the older one, so a single UPDATE in heap order would collide.
    await insertAnswers({
      workspaceId,
      weekStart: '2026-03-09',
      wentWell: 'Earlier',
    });

    await moveBack(account.email, 1, NOW);

    expect(await answersRowsOf(workspaceId)).toMatchObject([
      { week_start: '2026-03-02', went_well: 'Earlier' },
      { week_start: '2026-03-09', went_well: 'Well' },
    ]);
  });

  describe('place in the week', () => {
    it('keeps weekday and local time across a clock change (AC-1)', async () => {
      // Monday 00:10 and Sunday 23:50 of the week of 2026-10-26 in Europe/Kyiv.
      const user = await kyivEvents('2026-10-26', [
        '2026-10-25T22:10:00.000Z',
        '2026-11-01T21:50:00.000Z',
      ]);

      await moveBack(user.email, 2, new Date('2026-11-11T12:00:00.000Z'));

      const times = await eventTimes(user.workspaceId);
      expect(times).toEqual([
        '2026-10-11T21:10:00.000Z',
        '2026-10-18T20:50:00.000Z',
      ]);
      const entries = await db().query<{
        timeZone: string;
        effectiveFromWeek: string;
      }>(
        `SELECT time_zone AS "timeZone",
                to_char(effective_from_week, 'YYYY-MM-DD') AS "effectiveFromWeek"
           FROM app.workspace_time_zones WHERE workspace_id = $1`,
        [user.workspaceId],
      );
      for (const time of times) {
        const { weekStart } = weekOfInstant(entries.rows, new Date(time));
        expect(weekAfter(weekStart, 2)).toBe('2026-10-26');
      }
    });

    it.each([
      [
        'a missing target time becomes one hour later',
        '2026-03-30',
        '2026-04-05T00:30:00.000Z',
        '2026-03-29T01:30:00.000Z',
      ],
      [
        'a repeated target time becomes the second of the two',
        '2026-10-26',
        '2026-11-01T01:30:00.000Z',
        '2026-10-25T01:30:00.000Z',
      ],
    ])('%s (AC-1)', async (_name, firstWeek, original, expected) => {
      const user = await kyivEvents(firstWeek, [original]);

      await moveBack(user.email, 1, new Date('2026-11-11T12:00:00.000Z'));

      expect(await eventTimes(user.workspaceId)).toEqual([expected]);
    });
  });

  it('changes no row of another account (AC-3)', async () => {
    const account = await seedFullAccount({ firstWeek: W });
    const other = await seedFullAccount({ firstWeek: W });
    const before = await accountRowsOf(other.workspaceId);

    await moveBack(account.email, 1, NOW);

    expect(await accountRowsOf(other.workspaceId)).toEqual(before);
  });

  describe('refusals', () => {
    it('refuses an unknown email (E6, AC-5)', async () => {
      const account = await seedFullAccount({ firstWeek: W });

      await expectRefused(
        account,
        `nobody-${randomUUID()}@example.com`,
        'no account has this email',
      );
    });

    it('refuses an account with a finalized week (E7, AC-5)', async () => {
      const account = await seedFullAccount({ firstWeek: W });
      await insertWeek(account.workspaceId, '2026-03-09');
      await finalizeWeek(account.workspaceId, '2026-03-09');

      await expectRefused(
        account,
        account.email,
        'the account has a finalized week',
      );
    });

    it('reports the finalized week before the plan that would stay ahead (E7 before E8, AC-5)', async () => {
      const account = await seedFullAccount({ firstWeek: W });
      await planAhead(account, 2);
      await insertWeek(account.workspaceId, '2026-03-09', true);

      await expectRefused(
        account,
        account.email,
        'the account has a finalized week',
      );
    });

    it.each([
      ['the current week', 1],
      ['a later week', 2],
    ])(
      'refuses a plan that would land in %s (E8, AC-5)',
      async (_name, ahead) => {
        const account = await seedFullAccount({ firstWeek: W });
        await planAhead(account, ahead);

        await expectRefused(
          account,
          account.email,
          'the account would keep a plan in the current or a later week',
        );
      },
    );

    it('moves a plan that lands in the week before the current one (E8 boundary, AC-5)', async () => {
      const account = await seedFullAccount({ firstWeek: W });

      await moveBack(account.email, 1, NOW);

      expect(await planWeeks(account.workspaceId)).toEqual(['2026-03-09']);
    });
  });

  it('takes the current week in the timezone of the account (E8, AC-5)', async () => {
    const account = await seedFullAccount({
      timeZone: 'Europe/Kyiv',
      firstWeek: '2026-03-23',
    });

    // Monday 00:30 in Kyiv, still Sunday in UTC.
    await moveBack(account.email, 1, new Date('2026-03-22T22:30:00.000Z'));

    expect(await planWeeks(account.workspaceId)).toEqual(['2026-03-16']);
  });

  it('moves again on a second run, and keeps the Events append-only (AC-5)', async () => {
    const account = await seedFullAccount({ firstWeek: W });
    await moveBack(account.email, 1, NOW);
    await addWeekData(account, W);

    await moveBack(account.email, 1, NOW);

    expect(await planWeeks(account.workspaceId)).toEqual([
      '2026-03-02',
      '2026-03-09',
    ]);
    expect(await weekRows(account.workspaceId)).toEqual([
      '2026-03-02',
      '2026-03-09',
    ]);
    expect(await eventTimes(account.workspaceId)).toEqual([
      '2026-03-03T09:00:00.000Z',
      '2026-03-04T09:00:00.000Z',
      '2026-03-10T09:00:00.000Z',
      '2026-03-11T09:00:00.000Z',
    ]);
    await expect(
      db().query(
        'UPDATE app.goal_progress_events SET note = note WHERE workspace_id = $1',
        [account.workspaceId],
      ),
    ).rejects.toMatchObject({ code: '23001' });
  });

  it('finds the account by an email in capitals with spaces around it (AC-5)', async () => {
    const account = await seedFullAccount({ firstWeek: W });

    const result = await moveBack(`  ${account.email.toUpperCase()} `, 1, NOW);

    expect(result.firstWeekStart).toBe('2026-03-09');
  });
});
