import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { insertContribution } from './support/contribution-fixtures.js';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import { insertGoal, insertProgressEvent } from './support/goal-fixtures.js';
import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from './support/identity-fixtures.js';
import { insertProject } from './support/project-fixtures.js';
import { insertKeptGoals } from './support/reflection-goals-fixtures.js';
import {
  confirmIn as confirmInWeek,
  getWith,
  weekCaller,
  type WeekCaller,
} from './support/week-e2e.js';
import {
  finalizeWeek,
  insertWeek,
  weekRowsOf,
} from './support/week-fixtures.js';
import {
  insertPlanVersion,
  seedGoals,
} from './support/weekly-plan-fixtures.js';

// Wednesday: the current week starts on 2026-03-16.
const START = new Date('2026-03-18T12:00:00.123Z');
const CURRENT = '2026-03-16';
const PREVIOUS = '2026-03-09';
const PAST = '2026-03-02';
const PAST_END = '2026-03-08';
const IN_PAST = '2026-03-03';
const FINALIZED_AT = '2026-03-09T08:30:15.123Z';
const PAST_DAYS = [
  '2026-03-02',
  '2026-03-03',
  '2026-03-04',
  '2026-03-05',
  '2026-03-06',
  '2026-03-07',
  '2026-03-08',
];
/** The seven cells of the PAST week, from the minutes of Monday to Sunday. */
const cells = (...minutes: number[]) =>
  PAST_DAYS.map((date, index) => ({ date, minutes: minutes[index] ?? 0 }));

type Entry = { goalId: string; plannedAttention: number };
const entry = (goalId: string, plannedAttention: number): Entry => ({
  goalId,
  plannedAttention,
});
const share = (minutes: number, tracked: number) => (100 * minutes) / tracked;

const PENDING_PAST = {
  weekStart: PAST,
  weekEnd: PAST_END,
  timeZone: 'UTC',
  status: 'pending',
  finalizedAt: null,
  reviewVersion: expect.stringMatching(/^[0-9a-f]{64}$/) as unknown,
};

interface GoalFigures {
  goalId: string;
  actual: number | null;
  deviation: number | null;
}
interface VersionFigures {
  focus: number | null;
  unplanned: number | null;
  goals: GoalFigures[];
}

describe('GET /api/v1/reflections/weeks/{week} (e2e, US-08-02-api)', () => {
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

  const read = (token: string | undefined, week: string) =>
    getWith(app, `/api/v1/reflections/weeks/${week}`, token);

  async function reviewOf(user: WeekCaller, week: string) {
    const response = await read(user.token, week);
    expect(response.status).toBe(200);
    return response.body;
  }

  async function seeded(
    count = 1,
    entries?: { timeZone: string; effectiveFromWeek: string }[],
  ) {
    const user = await weekCaller(app, entries);
    const { goalIds, projectId } = await seedGoals(user.workspaceId, count);
    return { ...user, goalIds, projectId };
  }
  type Seeded = Awaited<ReturnType<typeof seeded>>;

  const send = (
    token: string,
    method: 'post' | 'patch' | 'delete',
    path: string,
    body?: object,
  ) =>
    request(app.getHttpServer())
      [method](`/api/v1${path}`)
      .set('Authorization', `Bearer ${token}`)
      .send(body);

  const confirmIn = (token: string, week: string, goals: Entry[]) =>
    confirmInWeek(app, clock, token, week, goals);

  const secondVersion = (user: Seeded, week: string, goals: Entry[]) =>
    insertPlanVersion({
      workspaceId: user.workspaceId,
      weekStart: week,
      number: 2,
      confirmedAt: START,
      goals,
    });

  const track = (
    user: Seeded,
    goalId: string,
    durationMinutes: number,
    date = IN_PAST,
  ) =>
    insertContribution({
      workspaceId: user.workspaceId,
      goalId,
      date,
      durationMinutes,
    });

  /** One Progress Event of a Goal; the two values must differ. */
  const progressed = (
    user: Seeded,
    goalId: string,
    previousProgress: number,
    newProgress: number,
    occurredAt: string,
  ) =>
    insertProgressEvent({
      workspaceId: user.workspaceId,
      goalId,
      previousProgress,
      newProgress,
      occurredAt: new Date(occurredAt),
    });

  /** The live fields of a Goal of `seeded`: active, in the active Project. */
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

  describe('the figures of a week (AC-1)', () => {
    it('answers the whole review, Original and Current with unrounded shares and deviations (AC-1)', async () => {
      const user = await seeded(4);
      const [a, b, c, d] = user.goalIds as [string, string, string, string];
      await confirmIn(user.token, PAST, [
        entry(a, 40),
        entry(b, 30),
        entry(d, 20),
      ]);
      await secondVersion(user, PAST, [entry(a, 60), entry(d, 20)]);
      await db().query(
        `UPDATE app.goals SET status = 'completed' WHERE id = $1`,
        [b],
      );
      await db().query(
        'UPDATE app.goals SET archived_at = now() WHERE id = $1',
        [d],
      );
      await track(user, a, 10);
      await track(user, b, 20);
      await track(user, c, 15);
      await progressed(user, a, 0, 20, '2026-02-25T12:00:00.000Z');
      await progressed(user, a, 20, 35, '2026-03-04T12:00:00.000Z');
      await progressed(user, a, 35, 80, '2026-03-10T12:00:00.000Z');
      await db().query('UPDATE app.goals SET progress = 90 WHERE id = $1', [a]);
      await progressed(user, b, 0, 60, '2026-02-25T12:00:00.000Z');
      await progressed(user, b, 60, 45, '2026-03-04T12:00:00.000Z');
      await progressed(user, c, 0, 10, '2026-03-04T12:00:00.000Z');
      await progressed(user, d, 0, 55, '2026-02-25T12:00:00.000Z');
      const live = await liveRowsOf(user);
      const goalA = { ...live(a), minutes: 10 };
      const goalB = { ...live(b), completed: true, minutes: 20 };
      const goalC = { ...live(c), minutes: 15 };
      const goalD = { ...live(d), archived: true, minutes: 0 };
      const planned = (
        goal: typeof goalA,
        plannedAttention: number,
        actual: number,
      ) => ({
        ...goal,
        plannedAttention,
        actual,
        deviation: actual - plannedAttention,
      });
      const outside = (goal: typeof goalA) => ({
        ...goal,
        actual: share(goal.minutes, 45),
      });

      const body = await reviewOf(user, PAST);

      expect(body).toEqual({
        ...PENDING_PAST,
        attention: {
          trackedMinutes: 45,
          goals: [goalB, goalC, goalA],
          original: {
            version: 1,
            focusMinutes: 30,
            unplannedMinutes: 15,
            focus: share(30, 45),
            unplanned: share(15, 45),
            goals: [
              planned(goalA, 40, share(10, 45)),
              planned(goalB, 30, share(20, 45)),
              planned(goalD, 20, 0),
            ],
            unplannedGoals: [outside(goalC)],
          },
          current: {
            version: 2,
            focusMinutes: 10,
            unplannedMinutes: 35,
            focus: share(10, 45),
            unplanned: share(35, 45),
            goals: [planned(goalA, 60, share(10, 45)), planned(goalD, 20, 0)],
            unplannedGoals: [outside(goalB), outside(goalC)],
          },
        },
        progress: [
          { ...live(a), start: 20, end: 35, change: 15 },
          { ...live(d), archived: true, start: 55, end: 55, change: 0 },
          { ...live(b), completed: true, start: 60, end: 45, change: -15 },
          { ...live(c), start: 0, end: 10, change: 10 },
        ],
        weeklyAttention: [
          { ...live(a), days: cells(0, 10) },
          { ...live(b), completed: true, days: cells(0, 20) },
          { ...live(c), days: cells(0, 15) },
        ],
      });
    });

    it('answers the same numbers as the Dashboard for the Previous Week (AC-1)', async () => {
      const user = await seeded(3);
      const [a, b, c] = user.goalIds as [string, string, string];
      await confirmIn(user.token, PREVIOUS, [entry(a, 40), entry(b, 30)]);
      await secondVersion(user, PREVIOUS, [entry(a, 70)]);
      await track(user, a, 10, '2026-03-10');
      await track(user, b, 25, '2026-03-12');
      await track(user, c, 40, '2026-03-15');
      const dashboard = await getWith(
        app,
        '/api/v1/analytics/dashboard?period=previous',
        user.token,
      );
      expect(dashboard.status).toBe(200);
      const figures = (version: VersionFigures) => ({
        focus: version.focus,
        unplanned: version.unplanned,
        goals: version.goals.map(({ goalId, actual, deviation }) => ({
          goalId,
          actual,
          deviation,
        })),
      });

      const { attention } = await reviewOf(user, PREVIOUS);

      expect(attention.trackedMinutes).toBe(dashboard.body.trackedMinutes);
      expect(attention.trackedMinutes).toBe(75);
      for (const name of ['original', 'current'] as const) {
        const expected = figures(dashboard.body[name]);
        expect(expected.focus).toEqual(expect.any(Number));
        expect(expected.goals[0]?.deviation).toEqual(expect.any(Number));
        expect(figures(attention[name])).toEqual(expected);
      }
    });

    it('answers finalized with the instant of finalization beside the figures (AC-1)', async () => {
      const user = await seeded(1);
      const [a] = user.goalIds as [string];
      await confirmIn(user.token, PAST, [entry(a, 40)]);
      await track(user, a, 30);
      await finalizeWeek(user.workspaceId, PAST, new Date(FINALIZED_AT));
      await insertKeptGoals({ ...user, weekStart: PAST, goalIds: [a] });

      const body = await reviewOf(user, PAST);

      expect(body).toMatchObject({
        weekStart: PAST,
        status: 'finalized',
        finalizedAt: FINALIZED_AT,
        attention: {
          trackedMinutes: 30,
          current: { focus: 100, goals: [{ goalId: a, deviation: 60 }] },
        },
      });
    });

    it('sets Cache-Control: no-store on the 200 (AC-1)', async () => {
      const user = await weekCaller(app);

      const response = await read(user.token, PAST);

      expect(response.status).toBe(200);
      expect(response.headers['cache-control']).toBe('no-store');
    });
  });

  describe('values that do not exist (AC-2)', () => {
    it('answers null versions with the Tracked Time and Goals for a week without a plan (AC-2)', async () => {
      const user = await seeded(1);
      const [a] = user.goalIds as [string];
      await track(user, a, 25);
      const live = await liveRowsOf(user);

      const body = await reviewOf(user, PAST);

      expect(body.attention).toEqual({
        trackedMinutes: 25,
        goals: [{ ...live(a), minutes: 25 }],
        original: null,
        current: null,
      });
    });

    it('answers Planned with null Actual, deviation, Focus and Unplanned for a plan without time (AC-2)', async () => {
      const user = await seeded(1);
      const [a] = user.goalIds as [string];
      await confirmIn(user.token, PAST, [entry(a, 40)]);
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
            plannedAttention: 40,
            actual: null,
            deviation: null,
          },
        ],
        unplannedGoals: [],
      };

      const body = await reviewOf(user, PAST);

      expect(body.attention).toEqual({
        trackedMinutes: 0,
        goals: [],
        original: version,
        current: version,
      });
    });

    it('answers zero Tracked Time and null versions without a plan or time, and writes no week row (AC-2)', async () => {
      const user = await weekCaller(app);

      const body = await reviewOf(user, PAST);

      expect(body).toEqual({
        ...PENDING_PAST,
        attention: {
          trackedMinutes: 0,
          goals: [],
          original: null,
          current: null,
        },
        progress: [],
        weeklyAttention: [],
      });
      expect(await weekRowsOf(user.workspaceId)).toEqual([]);
    });
  });

  it('shows the new Actual after a Contribution of a pending week is added, edited and deleted (AC-3)', async () => {
    const user = await seeded(2);
    const [a, b] = user.goalIds as [string, string];
    await confirmIn(user.token, PAST, [entry(a, 40)]);
    await track(user, a, 10);
    await track(user, b, 30);
    const figures = async () => {
      const { attention } = await reviewOf(user, PAST);
      const of = (version: VersionFigures | null) => ({
        actual: version?.goals[0]?.actual,
        deviation: version?.goals[0]?.deviation,
        focus: version?.focus,
        unplanned: version?.unplanned,
      });
      return {
        trackedMinutes: attention.trackedMinutes,
        original: of(attention.original),
        current: of(attention.current),
      };
    };
    const expected = (
      trackedMinutes: number,
      actual: number,
      deviation: number,
    ) => {
      const version = {
        actual,
        deviation,
        focus: actual,
        unplanned: 100 - actual,
      };
      return { trackedMinutes, original: version, current: version };
    };
    expect(await figures()).toEqual(expected(40, 25, -15));

    const created = await send(user.token, 'post', '/contributions', {
      goalId: a,
      date: IN_PAST,
      durationMinutes: 20,
      requestId: randomUUID(),
    });
    expect(created.status).toBe(201);
    expect(await figures()).toEqual(expected(60, 50, 10));

    const path = `/contributions/${created.body.id}`;
    const edited = await send(user.token, 'patch', path, {
      date: IN_PAST,
      durationMinutes: 80,
      note: null,
      version: 1,
    });
    expect(edited.status).toBe(200);
    expect(await figures()).toEqual(expected(120, 75, 35));

    const deleted = await send(user.token, 'delete', path);
    expect(deleted.status).toBe(204);
    expect(await figures()).toEqual(expected(40, 25, -15));
  });

  describe('a week that is refused (AC-4)', () => {
    it.each([
      ['a value that is not a date', 'tomorrow', 'calendar_date'],
      ['a Tuesday of a reviewable week', IN_PAST, 'monday'],
      ['the current Monday', CURRENT, 'week_not_reviewable'],
    ])('answers 400 for %s (AC-4)', async (_name, week, rule) => {
      const user = await weekCaller(app);

      const response = await read(user.token, week);

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        code: 'validation_failed',
        fieldErrors: { week: [rule] },
      });
    });

    it('refuses a week before the first one, despite a Contribution and a finalized row there (AC-4)', async () => {
      const user = await seeded(1, [
        { timeZone: 'UTC', effectiveFromWeek: PAST },
      ]);
      const [a] = user.goalIds as [string];
      await track(user, a, 30, '2026-02-24');
      await insertWeek(user.workspaceId, '2026-02-23', true);

      const response = await read(user.token, '2026-02-23');

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        code: 'validation_failed',
        fieldErrors: { week: ['week_not_reviewable'] },
      });
    });
  });

  describe('the timezone and the Workspace of a week (AC-5)', () => {
    it('keeps the timezone and dates fixed for the week on each side of a timezone change (AC-5)', async () => {
      const user = await seeded(2, [
        { timeZone: 'UTC', effectiveFromWeek: '2000-01-03' },
        { timeZone: 'Europe/Kyiv', effectiveFromWeek: PREVIOUS },
      ]);
      const [a, b] = user.goalIds as [string, string];
      await track(user, a, 10, PAST_END);
      await track(user, b, 20, PREVIOUS);

      const before = await reviewOf(user, PAST);
      const after = await reviewOf(user, PREVIOUS);

      expect(before).toMatchObject({
        weekStart: PAST,
        weekEnd: PAST_END,
        timeZone: 'UTC',
        attention: { trackedMinutes: 10, goals: [{ goalId: a }] },
      });
      expect(after).toMatchObject({
        weekStart: PREVIOUS,
        weekEnd: '2026-03-15',
        timeZone: 'Europe/Kyiv',
        attention: { trackedMinutes: 20, goals: [{ goalId: b }] },
      });
    });

    it('takes no plan, Contribution or finalized state from another Workspace (AC-5)', async () => {
      const other = await seeded(1);
      const [a] = other.goalIds as [string];
      await confirmIn(other.token, PAST, [entry(a, 40)]);
      await track(other, a, 25);
      await finalizeWeek(other.workspaceId, PAST);
      await insertKeptGoals({ ...other, weekStart: PAST, goalIds: [a] });
      await progressed(other, a, 0, 30, '2026-03-04T12:00:00.000Z');
      const user = await weekCaller(app);

      const own = await reviewOf(other, PAST);
      const body = await reviewOf(user, PAST);

      expect(own).toMatchObject({
        status: 'finalized',
        attention: { trackedMinutes: 25, current: { version: 1 } },
        progress: [{ goalId: a, start: 0, end: 30, change: 30 }],
      });
      expect(body).toEqual({
        ...PENDING_PAST,
        attention: {
          trackedMinutes: 0,
          goals: [],
          original: null,
          current: null,
        },
        progress: [],
        weeklyAttention: [],
      });
    });
  });

  describe('the progress of the Goals (US-08-03-api)', () => {
    it('carries the Start of a Goal without an Event in the week to its End, and 0 without any Event (AC-2)', async () => {
      const user = await seeded(2);
      const [a, b] = user.goalIds as [string, string];
      await confirmIn(user.token, PAST, [entry(a, 40), entry(b, 30)]);
      await progressed(user, a, 0, 40, '2026-02-25T12:00:00.000Z');
      const live = await liveRowsOf(user);

      const body = await reviewOf(user, PAST);

      expect(body.progress).toEqual([
        { ...live(a), start: 40, end: 40, change: 0 },
        { ...live(b), start: 0, end: 0, change: 0 },
      ]);
    });

    it('lists without a plan the Goals with time, then those with only an Event, with their live state (AC-4)', async () => {
      const user = await seeded(4);
      const [completed, archived, outside, timed] = user.goalIds as [
        string,
        string,
        string,
        string,
      ];
      await track(user, timed, 10);
      await progressed(user, completed, 0, 10, '2026-02-25T12:00:00.000Z');
      await progressed(user, completed, 10, 25, '2026-03-04T12:00:00.000Z');
      await progressed(user, archived, 0, 5, '2026-03-04T12:00:00.000Z');
      await progressed(user, outside, 0, 70, '2026-02-25T12:00:00.000Z');
      await progressed(user, outside, 70, 75, '2026-03-10T12:00:00.000Z');
      await db().query(
        `UPDATE app.goals SET status = 'completed' WHERE id = $1`,
        [completed],
      );
      await db().query(
        'UPDATE app.goals SET archived_at = now() WHERE id = $1',
        [archived],
      );
      const live = await liveRowsOf(user);

      const body = await reviewOf(user, PAST);

      expect(body.progress).toEqual([
        { ...live(timed), start: 0, end: 0, change: 0 },
        { ...live(completed), completed: true, start: 10, end: 25, change: 15 },
        { ...live(archived), archived: true, start: 0, end: 5, change: 5 },
      ]);
    });

    // Both changes take effect on 2026-03-09; Kyiv's Monday, 2026-03-08T22:00Z, is the earlier one.
    it.each([
      ['east', 'America/New_York', 'Europe/Kyiv', '2026-03-08T23:00:00.000Z'],
      ['west', 'Europe/Kyiv', 'America/New_York', '2026-03-09T00:00:00.000Z'],
    ])(
      'counts an Event at a timezone change to the %s in one week only (AC-5)',
      async (_name, before, after, instant) => {
        const user = await seeded(1, [
          { timeZone: before, effectiveFromWeek: '2000-01-03' },
          { timeZone: after, effectiveFromWeek: PREVIOUS },
        ]);
        const [a] = user.goalIds as [string];
        await progressed(user, a, 0, 30, instant);

        const owner = await reviewOf(user, PREVIOUS);
        const neighbour = await reviewOf(user, PAST);

        expect(owner.progress).toMatchObject([
          { goalId: a, start: 0, end: 30, change: 30 },
        ]);
        expect(neighbour.progress).toEqual([]);
      },
    );
  });

  describe('the Goals reviewed with a plan (US-08-14-api)', () => {
    const byGoalId = (a: { goalId: string }, b: { goalId: string }) =>
      a.goalId < b.goalId ? -1 : 1;

    it('lists the Current Plan, then the other Goals with time, then those with only an Event, without the untouched dropped Goal (AC-1, AC-2, AC-5)', async () => {
      const user = await seeded(8);
      // The IDs are sorted: their order differs from each order the list is expected in.
      const [p2, p1, o1, x1, x2, o2, o3, x4] = user.goalIds as [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
      ];
      const otherProjectId = await insertProject({
        workspaceId: user.workspaceId,
        name: 'Travel',
        nameKey: 'travel',
        priority: 2,
        archived: true,
      });
      const x3 = await insertGoal({
        workspaceId: user.workspaceId,
        projectId: otherProjectId,
        name: 'Pack',
        nameKey: 'pack',
        priority: 2,
        archived: true,
      });
      await confirmIn(
        user.token,
        PAST,
        [p1, p2, o1, o2, o3].map((id) => entry(id, 20)),
      );
      await secondVersion(user, PAST, [entry(p1, 20), entry(p2, 20)]);
      await db().query(
        `UPDATE app.goals SET status = 'completed' WHERE id = $1`,
        [x2],
      );
      await track(user, x1, 60);
      await track(user, o1, 30);
      await track(user, p2, 10);
      const before = '2026-02-25T12:00:00.000Z';
      const during = '2026-03-04T12:00:00.000Z';
      await progressed(user, p1, 0, 40, before);
      await progressed(user, p2, 0, 15, before);
      await progressed(user, o2, 0, 25, during);
      await progressed(user, x2, 0, 70, before);
      await progressed(user, x2, 70, 50, during);
      await progressed(user, x3, 0, 5, during);
      await progressed(user, x4, 0, 10, before);
      await progressed(user, x4, 10, 20, '2026-03-10T12:00:00.000Z');
      const live = await liveRowsOf(user);
      const liveX3 = {
        ...live(x3),
        archived: true,
        project: { id: otherProjectId, name: 'Travel', archived: true },
      };
      const figures = (goalId: string, start: number, end: number) => ({
        ...live(goalId),
        start,
        end,
        change: end - start,
      });
      const original = (goalId: string, minutes: number) => ({
        ...live(goalId),
        minutes,
        plannedAttention: 20,
        actual: share(minutes, 100),
        deviation: share(minutes, 100) - 20,
      });

      const body = await reviewOf(user, PAST);

      expect(body.attention.original.goals).toEqual(
        expect.arrayContaining([
          original(o1, 30),
          original(o2, 0),
          original(o3, 0),
        ]),
      );
      expect(body.progress).toEqual([
        figures(p1, 40, 40),
        figures(p2, 15, 15),
        figures(x1, 0, 0),
        figures(o1, 0, 0),
        ...[
          figures(o2, 0, 25),
          { ...figures(x2, 70, 50), completed: true },
          { ...liveX3, start: 0, end: 5, change: 5 },
        ].sort(byGoalId),
      ]);
    });
  });

  describe('the time by Goal and day (US-08-04-api)', () => {
    it('gives the seven cells of each Goal with time, the Current Plan order first, adding up to the Tracked Time (AC-1, AC-2, AC-3)', async () => {
      const user = await seeded(4);
      const [a, b, c, d] = user.goalIds as [string, string, string, string];
      await confirmIn(user.token, PAST, [
        entry(d, 10),
        entry(a, 20),
        entry(c, 30),
        entry(b, 40),
      ]);
      await secondVersion(user, PAST, [
        entry(d, 10),
        entry(a, 20),
        entry(c, 30),
      ]);
      await track(user, d, 10, '2026-03-02');
      await track(user, a, 10, '2026-03-03');
      await track(user, a, 15, '2026-03-03');
      await track(user, a, 5, PAST_END);
      await track(user, b, 60, '2026-03-04');
      await db().query(
        `UPDATE app.goals SET status = 'completed' WHERE id = $1`,
        [d],
      );
      await db().query(
        'UPDATE app.goals SET archived_at = now() WHERE id = $1',
        [b],
      );
      const live = await liveRowsOf(user);

      const body = await reviewOf(user, PAST);

      expect(body.weeklyAttention).toEqual([
        { ...live(d), completed: true, days: cells(10) },
        { ...live(a), days: cells(0, 25, 0, 0, 0, 0, 5) },
        { ...live(b), archived: true, days: cells(0, 0, 60) },
      ]);
      const totals = Object.fromEntries(
        (
          body.weeklyAttention as {
            goalId: string;
            days: { minutes: number }[];
          }[]
        ).map(({ goalId, days }) => [
          goalId,
          days.reduce((sum, day) => sum + day.minutes, 0),
        ]),
      );
      expect(body.attention.trackedMinutes).toBe(100);
      expect(Object.values(totals).reduce((sum, value) => sum + value, 0)).toBe(
        100,
      );
      expect(totals).toEqual(
        Object.fromEntries(
          (body.attention.goals as { goalId: string; minutes: number }[]).map(
            ({ goalId, minutes }) => [goalId, minutes],
          ),
        ),
      );
    });

    it('gives the cells of a finalized week (AC-1)', async () => {
      const user = await seeded(1);
      const [a] = user.goalIds as [string];
      await track(user, a, 30);
      await insertWeek(user.workspaceId, PAST, true);
      await insertKeptGoals({ ...user, weekStart: PAST, goalIds: [a] });
      const live = await liveRowsOf(user);

      const body = await reviewOf(user, PAST);

      expect(body.status).toBe('finalized');
      expect(body.weeklyAttention).toEqual([
        { ...live(a), days: cells(0, 30) },
      ]);
    });

    it('orders the Goals without a plan by most minutes, equal ones by Goal ID (AC-3)', async () => {
      const user = await seeded(3);
      const [a, b, c] = user.goalIds as [string, string, string];
      await track(user, b, 20);
      await track(user, c, 50);
      await track(user, a, 20);
      const live = await liveRowsOf(user);

      const body = await reviewOf(user, PAST);

      expect(body.weeklyAttention).toEqual([
        { ...live(c), days: cells(0, 50) },
        { ...live(a), days: cells(0, 20) },
        { ...live(b), days: cells(0, 20) },
      ]);
    });

    it('gives no Goal for a week with a plan and no time (AC-4)', async () => {
      const user = await seeded(1);
      const [a] = user.goalIds as [string];
      await confirmIn(user.token, PAST, [entry(a, 40)]);

      const body = await reviewOf(user, PAST);

      expect(body.weeklyAttention).toEqual([]);
    });
  });

  describe('session and server errors (E4, E5)', () => {
    it.each([
      ['no token', undefined],
      ['a garbage token', 'garbage'],
    ])(
      'answers 401 session_invalid before the week is checked, with %s (E4)',
      async (_name, token) => {
        const response = await read(token, 'tomorrow');

        expect(response.status).toBe(401);
        expect(response.body).toEqual({ code: 'session_invalid' });
      },
    );

    it('answers 500 internal_error for a Workspace without a timezone entry (E5)', async () => {
      const user = await weekCaller(app, []);

      const response = await read(user.token, PAST);

      expect(response.status).toBe(500);
      expect(response.body).toEqual({ code: 'internal_error' });
    });
  });
});
