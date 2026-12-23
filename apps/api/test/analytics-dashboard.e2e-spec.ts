import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { insertContribution } from './support/contribution-fixtures.js';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from './support/identity-fixtures.js';
import { getWith, weekCaller, type WeekCaller } from './support/week-e2e.js';
import { insertWeek } from './support/week-fixtures.js';
import {
  insertPlanVersion,
  seedGoals,
} from './support/weekly-plan-fixtures.js';

const DASHBOARD = '/api/v1/analytics/dashboard';
const PLANS = '/api/v1/focus/plans';
const CONTRIBUTIONS = '/api/v1/contributions';
const START = new Date('2026-03-18T12:00:00.123Z');
const IN_PREVIOUS = new Date('2026-03-11T12:00:00.000Z');
const W = '2026-03-16';
const P = '2026-03-09';
const IN_W = '2026-03-17';
const IN_P = '2026-03-10';

const CURRENT_WEEK = {
  period: 'current',
  weekStart: W,
  weekEnd: '2026-03-22',
  finalization: null,
};
const PREVIOUS_WEEK = {
  period: 'previous',
  weekStart: P,
  weekEnd: '2026-03-15',
  finalization: 'not_finalized',
};
const NO_PLAN = { original: null, current: null };

type Entry = { goalId: string; plannedAttention: number };

const entry = (goalId: string, plannedAttention: number): Entry => ({
  goalId,
  plannedAttention,
});
const share = (minutes: number, tracked: number) => (100 * minutes) / tracked;

describe('GET /api/v1/analytics/dashboard (e2e, US-07-01-api)', () => {
  let app: INestApplication;
  let clock: FakeClock;

  beforeAll(async () => {
    clock = new FakeClock(START);
    app = await createE2eApp({ clock, hasher: new FakePasswordHasher() });
  });

  afterAll(async () => {
    await cleanIdentity();
    await closeIdentityDb();
    await app?.close();
  });

  beforeEach(() => clock.set(START));
  afterEach(cleanIdentity);

  const read = (token: string | undefined, query = '') =>
    getWith(app, `${DASHBOARD}${query}`, token);

  /** Confirms version 1 with the clock at `at`, which must lie in `week` or before it. */
  async function confirmIn(
    token: string,
    week: string,
    goals: Entry[],
    at: Date = START,
  ) {
    clock.set(at);
    try {
      const response = await request(app.getHttpServer())
        .post(`${PLANS}/${week}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ version: 0, goals });
      expect(response.status).toBe(201);
    } finally {
      clock.set(START);
    }
  }

  async function seeded(
    count = 3,
    entries?: { timeZone: string; effectiveFromWeek: string }[],
  ): Promise<WeekCaller & { goalIds: string[]; projectId: string }> {
    const user = await weekCaller(app, entries);
    const { goalIds, projectId } = await seedGoals(user.workspaceId, count);
    return { ...user, goalIds, projectId };
  }
  type Seeded = Awaited<ReturnType<typeof seeded>>;

  const track = (
    user: Seeded,
    goalId: string,
    durationMinutes: number,
    date = IN_W,
  ) =>
    insertContribution({
      workspaceId: user.workspaceId,
      goalId,
      date,
      durationMinutes,
    });

  /** The live fields of a Goal row of `seeded`: active, in the active Project. */
  async function liveRowsOf(user: Seeded) {
    const goals = await db().query<{ id: string; name: string }>(
      'SELECT id, name FROM app.goals WHERE workspace_id = $1',
      [user.workspaceId],
    );
    const names = new Map(goals.rows.map((row) => [row.id, row.name]));
    return (goalId: string) => ({
      goalId,
      name: names.get(goalId),
      completed: false,
      archived: false,
      project: { id: user.projectId, name: 'Health', archived: false },
    });
  }

  it('answers 200 no-store for no period, current and previous, each naming its week and finalization (AC-1)', async () => {
    const user = await seeded(1);

    const bare = await read(user.token);
    const current = await read(user.token, '?period=current');
    const previous = await read(user.token, '?period=previous');

    for (const response of [bare, current, previous]) {
      expect(response.status).toBe(200);
      expect(response.headers['cache-control']).toBe('no-store');
    }
    expect(bare.body).toEqual(current.body);
    expect(current.body).toEqual({
      ...CURRENT_WEEK,
      trackedMinutes: 0,
      ...NO_PLAN,
    });
    expect(previous.body).toEqual({
      ...PREVIOUS_WEEK,
      trackedMinutes: 0,
      ...NO_PLAN,
    });
  });

  it('answers finalized with the Tracked Time and null versions for a finalized previous week without a plan (AC-1)', async () => {
    const user = await seeded(1);
    const [a] = user.goalIds as [string];
    await insertWeek(user.workspaceId, P, true);
    await track(user, a, 45, IN_P);

    const response = await read(user.token, '?period=previous');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      ...PREVIOUS_WEEK,
      finalization: 'finalized',
      trackedMinutes: 45,
      ...NO_PLAN,
    });
  });

  it('compares the same Tracked Time with the Original and the Current version, unrounded, with deviations (AC-2)', async () => {
    const user = await seeded(4);
    const [a, b, c, d] = user.goalIds as [string, string, string, string];
    await confirmIn(user.token, W, [entry(a, 40), entry(b, 30), entry(d, 20)]);
    await insertPlanVersion({
      workspaceId: user.workspaceId,
      weekStart: W,
      number: 2,
      confirmedAt: START,
      goals: [entry(a, 60)],
    });
    await track(user, a, 10);
    await track(user, b, 10);
    await track(user, c, 10);
    const live = await liveRowsOf(user);
    const third = share(10, 30);
    const focusRow = (
      goalId: string,
      plannedAttention: number,
      minutes: number,
    ) => ({
      ...live(goalId),
      minutes,
      actual: share(minutes, 30),
      plannedAttention,
      deviation: share(minutes, 30) - plannedAttention,
    });
    const outsideRow = (goalId: string) => ({
      ...live(goalId),
      minutes: 10,
      actual: third,
    });

    const response = await read(user.token);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      ...CURRENT_WEEK,
      trackedMinutes: 30,
      original: {
        version: 1,
        focusMinutes: 20,
        unplannedMinutes: 10,
        focus: share(20, 30),
        unplanned: third,
        goals: [focusRow(a, 40, 10), focusRow(b, 30, 10), focusRow(d, 20, 0)],
        unplannedGoals: [outsideRow(c)],
      },
      current: {
        version: 2,
        focusMinutes: 10,
        unplannedMinutes: 20,
        focus: third,
        unplanned: share(20, 30),
        goals: [focusRow(a, 60, 10)],
        unplannedGoals: [outsideRow(b), outsideRow(c)],
      },
    });
  });

  it('gives the live name, completed, archived and Project state of a Focus row and of an outside row (AC-2)', async () => {
    const user = await seeded(1);
    const [a] = user.goalIds as [string];
    const other = await seedGoals(user.workspaceId, 1, {
      projectArchived: true,
      goalStatus: 'completed',
    });
    const [b] = other.goalIds as [string];
    await confirmIn(user.token, W, [entry(a, 50)]);
    await db().query('UPDATE app.goals SET archived_at = now() WHERE id = $1', [
      a,
    ]);
    await track(user, b, 20);

    const response = await read(user.token);

    expect(response.status).toBe(200);
    expect(response.body.current.goals).toMatchObject([
      {
        goalId: a,
        name: 'Goal 1',
        completed: false,
        archived: true,
        project: { id: user.projectId, name: 'Health', archived: false },
      },
    ]);
    expect(response.body.current.unplannedGoals).toMatchObject([
      {
        goalId: b,
        name: 'Goal 1',
        completed: true,
        archived: false,
        project: { id: other.projectId, name: 'Health 1', archived: true },
      },
    ]);
  });

  it('gives the Tracked Time, null versions and no rows for a current week without a plan after a planned week (AC-3)', async () => {
    const user = await seeded(1);
    const [a] = user.goalIds as [string];
    await confirmIn(user.token, P, [entry(a, 40)], IN_PREVIOUS);
    await track(user, a, 25);

    const response = await read(user.token);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      ...CURRENT_WEEK,
      trackedMinutes: 25,
      ...NO_PLAN,
    });
  });

  it('gives each Planned value and null shares, Actual and deviations, never 0, for a plan without Contributions (AC-3)', async () => {
    const user = await seeded(1);
    const [a] = user.goalIds as [string];
    await confirmIn(user.token, W, [entry(a, 40)]);
    const live = await liveRowsOf(user);
    const version = {
      version: 1,
      focusMinutes: 0,
      unplannedMinutes: 0,
      focus: null,
      unplanned: null,
      goals: [
        {
          ...live(a),
          minutes: 0,
          actual: null,
          plannedAttention: 40,
          deviation: null,
        },
      ],
      unplannedGoals: [],
    };

    const response = await read(user.token);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      ...CURRENT_WEEK,
      trackedMinutes: 0,
      original: version,
      current: version,
    });
  });

  it('answers outside_reflection with the Tracked Time for a week before the first week of use (AC-4)', async () => {
    const user = await seeded(1, [{ timeZone: 'UTC', effectiveFromWeek: W }]);
    const [a] = user.goalIds as [string];
    await track(user, a, 30, IN_P);

    const response = await read(user.token, '?period=previous');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      ...PREVIOUS_WEEK,
      finalization: 'outside_reflection',
      trackedMinutes: 30,
      ...NO_PLAN,
    });
  });

  it('answers the new values after a Contribution of the previous week is edited (AC-5)', async () => {
    const user = await seeded(2);
    const [a, b] = user.goalIds as [string, string];
    await confirmIn(user.token, P, [entry(a, 40)], IN_PREVIOUS);
    const contributionId = await track(user, a, 10, IN_P);
    await track(user, b, 30, IN_P);
    const figures = async () => {
      const { body } = await read(user.token, '?period=previous');
      return {
        trackedMinutes: body.trackedMinutes,
        focus: body.current?.focus,
        unplanned: body.current?.unplanned,
        deviation: body.current?.goals[0].deviation,
      };
    };
    expect(await figures()).toEqual({
      trackedMinutes: 40,
      focus: 25,
      unplanned: 75,
      deviation: -15,
    });

    const edited = await request(app.getHttpServer())
      .patch(`${CONTRIBUTIONS}/${contributionId}`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ date: IN_P, durationMinutes: 30, note: null, version: 1 });
    expect(edited.status).toBe(200);

    expect(await figures()).toEqual({
      trackedMinutes: 60,
      focus: 50,
      unplanned: 50,
      deviation: 10,
    });
  });

  it('answers a second user their own empty week while the first has a plan and minutes (AC-5, NFR-002)', async () => {
    const owner = await seeded(1);
    const [a] = owner.goalIds as [string];
    await confirmIn(owner.token, W, [entry(a, 40)]);
    await track(owner, a, 25);
    const other = await seeded(1);

    const own = await read(owner.token);
    const response = await read(other.token);

    expect(own.body).toMatchObject({
      trackedMinutes: 25,
      current: { version: 1 },
    });
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      ...CURRENT_WEEK,
      trackedMinutes: 0,
      ...NO_PLAN,
    });
  });

  it.each([
    ['another value', '?period=next', 'period', 'is_in'],
    ['an empty value', '?period=', 'period', 'is_in'],
    ['a repeated key', '?period=current&period=previous', 'period', 'is_in'],
    ['an unknown key', `?week=${W}`, 'week', 'whitelist_validation'],
  ])(
    'answers 400 validation_failed for %s (AC-1)',
    async (_name, query, field, rule) => {
      const user = await seeded(1);

      const response = await read(user.token, query);

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        code: 'validation_failed',
        fieldErrors: { [field]: [rule] },
      });
    },
  );

  it.each([
    ['no token', undefined],
    ['a garbage token', 'garbage'],
  ])('answers 401 session_invalid with %s (AC-1)', async (_name, token) => {
    const response = await read(token);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ code: 'session_invalid' });
  });
});
