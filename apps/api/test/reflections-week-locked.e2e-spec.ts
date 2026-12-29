import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { buildOpenApiDocument } from '../src/openapi.js';
import { accountRowsOf } from './support/account-rows.js';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import {
  progressEventFullRowsOf,
  type ProgressEventFullRow,
} from './support/goal-fixtures.js';
import { postGoalAction } from './support/goal-transition-e2e.js';
import { cleanIdentity, closeIdentityDb } from './support/identity-fixtures.js';
import { uniqueClientIp } from './support/throttle-fixtures.js';
import {
  confirmationOf,
  getWith,
  weekCaller,
  type WeekCaller,
} from './support/week-e2e.js';
import { weekRowsOf } from './support/week-fixtures.js';
import { seedGoals } from './support/weekly-plan-fixtures.js';

// Wednesdays: W0 and W are past weeks once the clock is in the current week.
const IN_W = new Date('2026-03-11T12:00:00.000Z');
const NOW = new Date('2026-03-18T12:00:00.000Z');
const W0 = '2026-03-02';
const W = '2026-03-09';
const CURRENT = '2026-03-16';
const IN_W_DATE = '2026-03-10';
const IN_CURRENT = '2026-03-17';

const PLANS = '/focus/plans';
const CONTRIBUTIONS = '/contributions';
const DASHBOARD = '/analytics/dashboard?period=previous';
const REVIEW = `/reflections/weeks/${W}`;
const ANSWERS = `${REVIEW}/answers`;

type Method = 'post' | 'put' | 'patch' | 'delete';
interface Call {
  method: Method;
  path: string;
  body?: object;
}
interface Contribution {
  id: string;
  version: number;
}
interface EventItem {
  id: string;
  weekStart: string;
  finalized: boolean;
}
interface GoalRow {
  goalId: string;
  allTimeMinutes: number;
  progress: number;
}
interface Dashboard {
  finalization: string;
  original: { version: number; goals: GoalRow[] };
  current: { version: number; goals: GoalRow[] };
}

/** W and W0 finalized through Finalize, and what was read around the finalization of W. */
interface Week {
  user: WeekCaller;
  /** The comparison Goal: in both plan versions, with time in W and in the current week. */
  goal: string;
  other: string;
  /** The Contribution of the comparison Goal in W, and the one in the current week. */
  inWeek: Contribution;
  inCurrent: Contribution;
  outdated: object;
  first: object;
  finalizedAt: string;
  before: {
    plan: unknown;
    versions: { items: unknown[] };
    events: EventItem[];
    eventRows: ProgressEventFullRow[];
    dashboard: Dashboard;
  };
  /** Read right after Finalize; never read again as a baseline. */
  kept: { review: unknown; answers: { version: number } };
}

describe('a finalized week refuses every change (e2e, US-08-11-api)', () => {
  let app: INestApplication;
  const clock = new FakeClock(IN_W);

  beforeAll(async () => {
    app = await createE2eApp({ clock, hasher: new FakePasswordHasher() });
  });

  afterAll(async () => {
    await cleanIdentity();
    await closeIdentityDb();
    await app?.close();
  });

  beforeEach(() => clock.set(IN_W));
  afterEach(cleanIdentity);

  const send = (user: WeekCaller, { method, path, body }: Call) =>
    request(app.getHttpServer())
      [method](`/api/v1${path}`)
      .set('Authorization', `Bearer ${user.token}`)
      .send(body);

  async function accepted<T>(user: WeekCaller, call: Call, status = 200) {
    const response = await send(user, call);
    expect(response.status, `${call.method} ${call.path}`).toBe(status);
    return response.body as T;
  }

  async function get<T>(user: WeekCaller, path: string): Promise<T> {
    const response = await getWith(app, `/api/v1${path}`, user.token);
    expect(response.status, `get ${path}`).toBe(200);
    return response.body as T;
  }

  const newContribution = (
    goalId: string,
    date: string,
    durationMinutes: number,
  ): Call => ({
    method: 'post',
    path: CONTRIBUTIONS,
    body: { goalId, date, durationMinutes, requestId: randomUUID() },
  });
  const editOf = (
    { id, version }: Contribution,
    date: string,
    durationMinutes: number,
  ): Call => ({
    method: 'patch',
    path: `${CONTRIBUTIONS}/${id}`,
    body: { date, durationMinutes, version },
  });
  const deleteOf = ({ id }: Contribution): Call => ({
    method: 'delete',
    path: `${CONTRIBUTIONS}/${id}`,
  });
  const finalizeOf = (week: string, confirmation: object): Call => ({
    method: 'post',
    path: `/reflections/weeks/${week}/finalize`,
    body: confirmation,
  });

  async function updateProgress(
    user: WeekCaller,
    goalId: string,
    progress: number,
  ) {
    const { version } = await get<{ version: number }>(
      user,
      `/goals/${goalId}`,
    );
    await accepted(user, {
      method: 'patch',
      path: `/goals/${goalId}/progress`,
      body: { progress, version },
    });
  }

  const eventsOf = async (user: WeekCaller, goalId: string) =>
    (
      await get<{ items: EventItem[] }>(
        user,
        `/goals/${goalId}/progress-events`,
      )
    ).items;

  async function signInAgain(user: WeekCaller): Promise<WeekCaller> {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/sign-in')
      .set('X-Client-Ip', uniqueClientIp())
      .send({ email: user.email, password: 'pw' });
    expect(response.status).toBe(200);
    return { ...user, token: response.body.accessToken as string };
  }

  /** Spec, "Order of the setup", steps 1 to 4: a fresh account with W and W0 finalized. */
  async function finalizedWeek(): Promise<Week> {
    const early = await weekCaller(app);
    const { goalIds } = await seedGoals(early.workspaceId, 2);
    const [goal, other] = goalIds as [string, string];
    const planOf = (first: number) => [
      { goalId: goal, plannedAttention: first },
      { goalId: other, plannedAttention: 100 - first },
    ];
    await accepted(
      early,
      {
        method: 'post',
        path: `${PLANS}/${W}`,
        body: { version: 0, goals: planOf(60) },
      },
      201,
    );
    await accepted(early, {
      method: 'put',
      path: `${PLANS}/${W}`,
      body: { version: 1, goals: planOf(70) },
    });
    const inWeek = await accepted<Contribution>(
      early,
      newContribution(goal, IN_W_DATE, 30),
      201,
    );
    await accepted(early, newContribution(other, IN_W_DATE, 20), 201);
    await updateProgress(early, goal, 10);
    clock.set(new Date(IN_W.getTime() + 60_000));
    await updateProgress(early, goal, 20);

    clock.set(NOW);
    const user = await signInAgain(early);
    const inCurrent = await accepted<Contribution>(
      user,
      newContribution(goal, IN_CURRENT, 15),
      201,
    );
    const outdated = await confirmationOf(app, user, W);
    await accepted(user, {
      method: 'put',
      path: ANSWERS,
      body: {
        version: 0,
        wentWell: 'Well',
        didNotGoAsPlanned: 'Late',
        willChangeNextWeek: 'Start early',
      },
    });
    await accepted(user, finalizeOf(W0, await confirmationOf(app, user, W0)));

    const before = {
      plan: await get<unknown>(user, `${PLANS}/${W}`),
      versions: await get<{ items: unknown[] }>(user, `${PLANS}/${W}/versions`),
      events: await eventsOf(user, goal),
      eventRows: await progressEventFullRowsOf(user.workspaceId),
      dashboard: await get<Dashboard>(user, DASHBOARD),
    };
    const first = await confirmationOf(app, user, W);
    expect(first).not.toEqual(outdated);
    await accepted(user, finalizeOf(W, first));

    const kept = {
      review: await get<{ status: string; finalizedAt: string }>(user, REVIEW),
      answers: await get<{ version: number }>(user, ANSWERS),
    };
    // Guards against a pass on an empty or unfinalized week.
    expect(kept.review.status).toBe('finalized');
    expect(await weekRowsOf(user.workspaceId)).toEqual([
      { week_start: W0, finalized: true },
      { week_start: W, finalized: true },
      { week_start: CURRENT, finalized: false },
    ]);
    expect(before.versions.items).toHaveLength(2);
    expect(before.events).toHaveLength(2);
    const rows = await accountRowsOf(user.workspaceId);
    for (const table of [
      'contributions',
      'goal_progress_events',
      'weekly_plan_versions',
      'reflection_answers',
    ]) {
      expect(rows[table]?.length, table).toBeGreaterThan(0);
    }

    return {
      user,
      goal,
      other,
      inWeek,
      inCurrent,
      outdated,
      first,
      finalizedAt: kept.review.finalizedAt,
      before,
      kept,
    };
  }

  /** The account rows and the Dashboard of W, to compare around a request. */
  const stateOf = async ({ user }: Week) => ({
    rows: await accountRowsOf(user.workspaceId),
    dashboard: await get<Dashboard>(user, DASHBOARD),
  });

  /** Sends the request and asserts the exact refusal, with nothing changed by it. */
  async function expectRefused(
    week: Week,
    call: Call,
    status: number,
    code: string,
  ) {
    const before = await stateOf(week);

    const response = await send(week.user, call);

    expect(response.status, `${call.method} ${call.path}`).toBe(status);
    expect(response.body).toEqual({ code });
    expect(await stateOf(week)).toEqual(before);
  }

  async function archiveAndRestore({ user, goal }: Week) {
    for (const [action, archived] of [
      ['archive', true],
      ['restore', false],
    ] as const) {
      const response = await postGoalAction(app, user.token, goal, action);
      expect(response.status, action).toBe(200);
      expect(await get(user, `/goals/${goal}`)).toMatchObject({ archived });
    }
  }

  const contributionChanges: [string, (week: Week) => Call][] = [
    ['add', ({ goal }) => newContribution(goal, IN_W_DATE, 25)],
    ['edit inside', ({ inWeek }) => editOf(inWeek, IN_W_DATE, 45)],
    ['delete', ({ inWeek }) => deleteOf(inWeek)],
    ['move out', ({ inWeek }) => editOf(inWeek, IN_CURRENT, 30)],
    ['move in', ({ inCurrent }) => editOf(inCurrent, IN_W_DATE, 15)],
  ];
  const afterRestore = contributionChanges.filter(
    ([name]) => name === 'edit inside' || name === 'delete',
  );

  const expectContributionRefused = (week: Week, call: Call) =>
    expectRefused(week, call, 409, 'week_finalized');

  async function expectPlanWritesRefused(week: Week) {
    const goals = [
      { goalId: week.goal, plannedAttention: 50 },
      { goalId: week.other, plannedAttention: 50 },
    ];
    const writes: Call[] = [
      {
        method: 'post',
        path: `${PLANS}/${W}`,
        body: { version: 0, goals },
      },
      {
        method: 'put',
        path: `${PLANS}/${W}`,
        body: { version: 2, goals },
      },
      {
        method: 'post',
        path: `${PLANS}/${W0}`,
        body: { version: 0, goals },
      },
    ];
    for (const write of writes) {
      await expectRefused(week, write, 422, 'week_in_past');
    }
    const { user, before } = week;
    expect(await get(user, `${PLANS}/${W}`)).toEqual(before.plan);
    expect(await get(user, `${PLANS}/${W}/versions`)).toEqual(before.versions);
  }

  async function expectAnswersSaveRefused(week: Week) {
    const { user, kept } = week;
    const answers = await get(user, ANSWERS);
    await expectRefused(
      week,
      {
        method: 'put',
        path: ANSWERS,
        body: {
          version: kept.answers.version,
          wentWell: 'Other',
          didNotGoAsPlanned: 'Other',
          willChangeNextWeek: 'Other',
        },
      },
      409,
      'week_finalized',
    );
    expect(await get(user, ANSWERS)).toEqual(answers);
  }

  async function expectFirstTimeOnRepeat(week: Week) {
    const { user, first, outdated, finalizedAt } = week;
    clock.set(new Date(clock.now().getTime() + 60_000));
    for (const confirmation of [first, outdated]) {
      const rows = await accountRowsOf(user.workspaceId);

      const body = await accepted(user, finalizeOf(W, confirmation));

      expect(body).toMatchObject({ status: 'finalized', finalizedAt });
      expect(await accountRowsOf(user.workspaceId)).toEqual(rows);
    }
  }

  async function expectNoDeleteRoute(week: Week) {
    for (const path of [REVIEW, ANSWERS, `${REVIEW}/finalize`]) {
      await expectRefused(
        week,
        { method: 'delete', path },
        404,
        'route_not_found',
      );
    }
  }

  it.each(contributionChanges)(
    'refuses to %s a Contribution of the finalized week (AC-1)',
    async (_name, change) => {
      const week = await finalizedWeek();

      await expectContributionRefused(week, change(week));
    },
  );

  it.each(afterRestore)(
    'refuses to %s after its Goal was archived and restored (AC-1)',
    async (_name, change) => {
      const week = await finalizedWeek();
      await archiveAndRestore(week);

      await expectContributionRefused(week, change(week));
    },
  );

  it('keeps the Progress Events and reads them as finalized (AC-2)', async () => {
    const { user, goal, before } = await finalizedWeek();

    expect(await progressEventFullRowsOf(user.workspaceId)).toEqual(
      before.eventRows,
    );
    expect(before.events).toMatchObject([
      { weekStart: W, finalized: false },
      { weekStart: W, finalized: false },
    ]);
    expect(await eventsOf(user, goal)).toEqual(
      before.events.map((item) => ({ ...item, finalized: true })),
    );
  });

  it('accepts a progress update in the current week, beside the Events of W (AC-2)', async () => {
    const { user, goal, before } = await finalizedWeek();
    const ofWeek = async () =>
      (await eventsOf(user, goal)).filter((item) => item.weekStart === W);
    const items = await ofWeek();

    await updateProgress(user, goal, 35);

    const added = (await eventsOf(user, goal)).filter(
      (item) => item.weekStart !== W,
    );
    expect(added).toMatchObject([{ weekStart: CURRENT, finalized: false }]);
    expect(await ofWeek()).toEqual(items);
    const rows = await progressEventFullRowsOf(user.workspaceId);
    expect(rows).toHaveLength(3);
    expect(rows.filter((row) => row.id !== added[0]!.id)).toEqual(
      before.eventRows,
    );
  });

  it('refuses to create or change a plan of a finalized week and keeps its versions (AC-3)', async () => {
    const week = await finalizedWeek();

    await expectPlanWritesRefused(week);
  });

  it('changes only finalization on the Dashboard across Finalize (AC-4)', async () => {
    const { user, before } = await finalizedWeek();

    const after = await get<Dashboard>(user, DASHBOARD);

    expect(before.dashboard).toMatchObject({
      finalization: 'not_finalized',
      original: { version: 1 },
      current: { version: 2 },
    });
    expect(after).toEqual({ ...before.dashboard, finalization: 'finalized' });
  });

  it('changes only allTimeMinutes and progress of a Goal after current-week activity (AC-4)', async () => {
    const { user, goal } = await finalizedWeek();
    const earlier = await get<Dashboard>(user, DASHBOARD);
    // 30 minutes in W and 15 in the current week; progress updated to 20 in W.
    for (const version of [earlier.original, earlier.current]) {
      expect(version.goals).toContainEqual(
        expect.objectContaining({
          goalId: goal,
          allTimeMinutes: 45,
          progress: 20,
        }),
      );
    }

    await accepted(user, newContribution(goal, IN_CURRENT, 25), 201);
    await updateProgress(user, goal, 35);

    const withLive = (version: Dashboard['current']) => ({
      ...version,
      goals: version.goals.map((row) =>
        row.goalId === goal
          ? { ...row, allTimeMinutes: 70, progress: 35 }
          : row,
      ),
    });
    expect(await get(user, DASHBOARD)).toEqual({
      ...earlier,
      original: withLive(earlier.original),
      current: withLive(earlier.current),
    });
  });

  it('refuses to save the answers of the finalized Reflection (AC-5)', async () => {
    const week = await finalizedWeek();

    await expectAnswersSaveRefused(week);
  });

  it('answers the first finalizedAt to Finalize repeated, also with an outdated confirmation (AC-5)', async () => {
    const week = await finalizedWeek();

    await expectFirstTimeOnRepeat(week);
  });

  it('has no DELETE of the week, its answers or finalize (AC-5)', async () => {
    const week = await finalizedWeek();

    await expectNoDeleteRoute(week);
  });

  it('offers no other operation under /reflections (AC-5)', () => {
    const operations = Object.fromEntries(
      Object.entries(buildOpenApiDocument(app).paths ?? {})
        .filter(([path]) => path.startsWith('/api/v1/reflections'))
        .map(([path, item]) => [path, Object.keys(item).sort()]),
    );

    expect(operations).toEqual({
      '/api/v1/reflections/weeks': ['get'],
      '/api/v1/reflections/weeks/{week}': ['get'],
      '/api/v1/reflections/weeks/{week}/answers': ['get', 'put'],
      '/api/v1/reflections/weeks/{week}/finalize': ['post'],
    });
  });

  it('keeps the review, the answers and finalizedAt after all requests (AC-5)', async () => {
    const week = await finalizedWeek();
    const { user, goal, kept } = week;

    for (const [, change] of contributionChanges) {
      await expectContributionRefused(week, change(week));
    }
    await archiveAndRestore(week);
    for (const [, change] of afterRestore) {
      await expectContributionRefused(week, change(week));
    }
    await expectPlanWritesRefused(week);
    await updateProgress(user, goal, 35);
    await expectAnswersSaveRefused(week);
    await expectFirstTimeOnRepeat(week);
    await expectNoDeleteRoute(week);

    expect(await get(user, REVIEW)).toEqual(kept.review);
    expect(await get(user, ANSWERS)).toEqual(kept.answers);
  });
});
