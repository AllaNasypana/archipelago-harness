import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import { insertGoal, insertGoalTransition } from './support/goal-fixtures.js';
import { postGoalAction } from './support/goal-transition-e2e.js';
import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from './support/identity-fixtures.js';
import { insertProject } from './support/project-fixtures.js';
import { getWith, weekCaller, type WeekCaller } from './support/week-e2e.js';
import { weekRowsOf } from './support/week-fixtures.js';
import {
  insertPlanVersion,
  planRowsOf,
  seedGoals,
} from './support/weekly-plan-fixtures.js';

const PLANS = '/api/v1/focus/plans';
const ELIGIBLE = '/api/v1/focus/eligible-goals';
const START = new Date('2026-03-18T12:00:00.000Z');
const W = '2026-03-16';
const NOTHING = { plans: [], versions: [], versionGoals: [], positions: [] };

describe('GET /api/v1/focus/plans/{week} (e2e, US-06-03-api)', () => {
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
    getWith(app, `${PLANS}/${week}`, token);
  const confirm = (
    token: string,
    goals: { goalId: string; plannedAttention: number }[],
  ) =>
    request(app.getHttpServer())
      .post(`${PLANS}/${W}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ version: 0, goals });
  const rename = (goalId: string, name: string) =>
    db().query(`UPDATE app.goals SET name = $2 WHERE id = $1`, [goalId, name]);

  async function seeded(
    count = 3,
    entries?: { timeZone: string; effectiveFromWeek: string }[],
  ): Promise<WeekCaller & { goalIds: string[]; projectId: string }> {
    const user = await weekCaller(app, entries);
    const { goalIds, projectId } = await seedGoals(user.workspaceId, count);
    return { ...user, goalIds, projectId };
  }

  describe('a week without a confirmed plan (AC-1)', () => {
    it.each([
      ['a past Monday', '2026-03-02'],
      ['the current Monday', '2026-03-16'],
      ['a future Monday', '2026-03-30'],
      ['a far-future Monday', '2099-01-05'],
    ])(
      'answers 200 with the week, its zone and plan null for %s, no-store, and creates nothing (AC-1, WF-AC-29, 30)',
      async (_name, week) => {
        const user = await seeded();

        const response = await read(user.token, week);

        expect(response.status).toBe(200);
        expect(response.headers['cache-control']).toBe('no-store');
        expect(response.body).toEqual({
          weekStart: week,
          timeZone: 'UTC',
          plan: null,
        });
        expect(Object.keys(response.body).sort()).toEqual([
          'plan',
          'timeZone',
          'weekStart',
        ]);
        expect(await planRowsOf(user.workspaceId)).toEqual(NOTHING);
        expect(await weekRowsOf(user.workspaceId)).toEqual([]);
      },
    );

    it("answers the week's timezone of a Workspace in Europe/Kyiv, with and without a plan (AC-1, AC-2, ADR-020)", async () => {
      const user = await seeded(1, [
        { timeZone: 'Europe/Kyiv', effectiveFromWeek: '2000-01-03' },
      ]);

      const without = await read(user.token, W);
      expect(without.status).toBe(200);
      expect(without.body).toEqual({
        weekStart: W,
        timeZone: 'Europe/Kyiv',
        plan: null,
      });

      expect(
        (
          await confirm(user.token, [
            { goalId: user.goalIds[0]!, plannedAttention: 50 },
          ])
        ).status,
      ).toBe(201);
      const withPlan = await read(user.token, W);
      expect(withPlan.status).toBe(200);
      expect(withPlan.body.timeZone).toBe('Europe/Kyiv');
      expect(withPlan.body.plan).not.toBeNull();
    });

    it('answers plan null for my week when another Workspace has a plan for the same Monday, never 403 (AC-5, NFR-002)', async () => {
      const owner = await seeded(1);
      const other = await seeded(1);
      expect(
        (
          await confirm(owner.token, [
            { goalId: owner.goalIds[0]!, plannedAttention: 60 },
          ])
        ).status,
      ).toBe(201);

      const response = await read(other.token, W);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        weekStart: W,
        timeZone: 'UTC',
        plan: null,
      });
    });
  });

  describe('a confirmed plan (AC-2, AC-3)', () => {
    it('answers the Current version with exactly its keys, Goals in plan order [c, a, b], live names and stored allocations (AC-2)', async () => {
      clock.set(new Date('2026-03-18T12:34:56.789Z'));
      const user = await seeded();
      const [a, b, c] = user.goalIds as [string, string, string];
      await rename(a, 'Read');
      await rename(b, 'Swim');
      await rename(c, 'Run');
      expect(
        (
          await confirm(user.token, [
            { goalId: c, plannedAttention: 40 },
            { goalId: a, plannedAttention: 30 },
            { goalId: b, plannedAttention: 20 },
          ])
        ).status,
      ).toBe(201);
      const project = { id: user.projectId, name: 'Health', archived: false };
      const row = (goalId: string, name: string, plannedAttention: number) => ({
        goalId,
        plannedAttention,
        name,
        completed: false,
        archived: false,
        project,
        causesNeedsReview: false,
      });

      const response = await read(user.token, W);

      expect(response.status).toBe(200);
      expect(response.headers['cache-control']).toBe('no-store');
      expect(response.body).toEqual({
        weekStart: W,
        timeZone: 'UTC',
        plan: {
          version: 1,
          originalVersion: 1,
          confirmedAt: '2026-03-18T12:34:56.789Z',
          goals: [row(c, 'Run', 40), row(a, 'Read', 30), row(b, 'Swim', 20)],
          totalPlannedAttention: 90,
          unallocated: 10,
          needsReview: true,
          needsReviewReasons: ['unallocated'],
        },
      });
      expect(Object.keys(response.body.plan).sort()).toEqual([
        'confirmedAt',
        'goals',
        'needsReview',
        'needsReviewReasons',
        'originalVersion',
        'totalPlannedAttention',
        'unallocated',
        'version',
      ]);
      expect(Object.keys(response.body.plan.goals[0]).sort()).toEqual([
        'archived',
        'causesNeedsReview',
        'completed',
        'goalId',
        'name',
        'plannedAttention',
        'project',
      ]);
      expect(Object.keys(response.body.plan.goals[0].project).sort()).toEqual([
        'archived',
        'id',
        'name',
      ]);
    });

    it('reads the same body as the 201 of the confirm, and changes no row (AC-2, D-06-13)', async () => {
      const user = await seeded();
      const created = await confirm(user.token, [
        { goalId: user.goalIds[0]!, plannedAttention: 100 },
      ]);
      const before = await planRowsOf(user.workspaceId);

      const response = await read(user.token, W);

      expect(created.status).toBe(201);
      expect(response.body).toEqual(created.body);
      expect(response.body.plan).toMatchObject({
        totalPlannedAttention: 100,
        unallocated: 0,
        needsReview: false,
        needsReviewReasons: [],
      });
      expect(await planRowsOf(user.workspaceId)).toEqual(before);
    });

    it('answers the Current version only, without a Goal that version 2 dropped (AC-2, BR-020)', async () => {
      const user = await seeded();
      const [a, b, c] = user.goalIds as [string, string, string];
      await confirm(user.token, [
        { goalId: c, plannedAttention: 40 },
        { goalId: a, plannedAttention: 30 },
        { goalId: b, plannedAttention: 20 },
      ]);
      await insertPlanVersion({
        workspaceId: user.workspaceId,
        weekStart: W,
        number: 2,
        confirmedAt: new Date('2026-03-19T08:00:00.500Z'),
        goals: [
          { goalId: a, plannedAttention: 60 },
          { goalId: c, plannedAttention: 25 },
        ],
      });

      const response = await read(user.token, W);

      expect(response.status).toBe(200);
      expect(response.body.plan).toMatchObject({
        version: 2,
        originalVersion: 1,
        confirmedAt: '2026-03-19T08:00:00.500Z',
        totalPlannedAttention: 85,
        unallocated: 15,
        needsReview: true,
        needsReviewReasons: ['unallocated'],
      });
      expect(
        response.body.plan.goals.map(
          (g: { goalId: string; plannedAttention: number }) => [
            g.goalId,
            g.plannedAttention,
          ],
        ),
      ).toEqual([
        [c, 25],
        [a, 60],
      ]);
    });

    it('says a Completed, an archived and an archived-Project Goal in its row, keeping the allocation and the plan (AC-3, BR-022)', async () => {
      const user = await seeded(2);
      const [completed, archived] = user.goalIds as [string, string];
      const old = await insertProject({
        workspaceId: user.workspaceId,
        name: 'Old',
        nameKey: 'old',
        priority: 2,
      });
      const underOld = await insertGoal({
        workspaceId: user.workspaceId,
        projectId: old,
        name: 'Legacy',
        nameKey: 'legacy',
        priority: 2,
      });
      await confirm(user.token, [
        { goalId: completed, plannedAttention: 40 },
        { goalId: archived, plannedAttention: 35 },
        { goalId: underOld, plannedAttention: 25 },
      ]);
      await db().query(
        `UPDATE app.goals SET status = 'completed'::app.goal_status WHERE id = $1`,
        [completed],
      );
      await db().query(
        `UPDATE app.goals SET archived_at = now() WHERE id = $1`,
        [archived],
      );
      await db().query(
        `UPDATE app.projects SET archived_at = now() WHERE id = $1`,
        [old],
      );
      const before = await planRowsOf(user.workspaceId);

      const response = await read(user.token, W);

      expect(response.status).toBe(200);
      expect(
        response.body.plan.goals.map(
          (g: {
            goalId: string;
            plannedAttention: number;
            completed: boolean;
            archived: boolean;
            project: { archived: boolean };
          }) => [
            g.goalId,
            g.plannedAttention,
            g.completed,
            g.archived,
            g.project.archived,
          ],
        ),
      ).toEqual([
        [completed, 40, true, false, false],
        [archived, 35, false, true, false],
        [underOld, 25, false, false, true],
      ]);
      expect(response.body.plan.goals[2]).toMatchObject({
        name: 'Legacy',
        project: { id: old, name: 'Old' },
      });
      expect(response.body.plan).toMatchObject({
        version: 1,
        totalPlannedAttention: 100,
        needsReview: true,
        needsReviewReasons: ['inactive_goals'],
      });
      expect(
        response.body.plan.goals.map(
          (g: { causesNeedsReview: boolean }) => g.causesNeedsReview,
        ),
      ).toEqual([true, true, true]);
      expect(await planRowsOf(user.workspaceId)).toEqual(before);
    });
  });

  describe('a plan with an inactive Goal (US-06-20-api AC-1, AC-2, AC-3, AC-5)', () => {
    const goals = (a: string, b: string) => [
      { goalId: a, plannedAttention: 60 },
      { goalId: b, plannedAttention: 40 },
    ];
    const action = (
      token: string,
      goalId: string,
      kind: 'archive' | 'complete',
    ) => postGoalAction(app, token, goalId, kind);

    it('marks the plan and the Goal after the Goal is archived through the API, with the total at 100 (AC-1)', async () => {
      const user = await seeded(2);
      const [a, b] = user.goalIds as [string, string];
      await confirm(user.token, goals(a, b));
      expect((await action(user.token, a, 'archive')).status).toBe(200);

      const response = await read(user.token, W);

      expect(response.status).toBe(200);
      expect(response.body.plan).toMatchObject({
        totalPlannedAttention: 100,
        unallocated: 0,
        needsReview: true,
        needsReviewReasons: ['inactive_goals'],
      });
      expect(
        response.body.plan.goals.map(
          (g: { goalId: string; causesNeedsReview: boolean }) => [
            g.goalId,
            g.causesNeedsReview,
          ],
        ),
      ).toEqual([
        [a, true],
        [b, false],
      ]);
    });

    it('lists unallocated before inactive_goals when both reasons hold (AC-1)', async () => {
      const user = await seeded(2);
      const [a, b] = user.goalIds as [string, string];
      await confirm(user.token, [
        { goalId: a, plannedAttention: 50 },
        { goalId: b, plannedAttention: 30 },
      ]);
      await action(user.token, b, 'archive');

      const response = await read(user.token, W);

      expect(response.body.plan).toMatchObject({
        unallocated: 20,
        needsReview: true,
        needsReviewReasons: ['unallocated', 'inactive_goals'],
      });
    });

    it('marks the plan of a Goal of an archived Project (AC-1)', async () => {
      const user = await seeded(2);
      const [a, b] = user.goalIds as [string, string];
      await confirm(user.token, goals(a, b));
      await db().query(
        `UPDATE app.projects SET archived_at = now() WHERE id = $1`,
        [user.projectId],
      );

      const response = await read(user.token, W);

      expect(response.body.plan).toMatchObject({
        needsReview: true,
        needsReviewReasons: ['inactive_goals'],
      });
    });

    it('does not mark a Goal completed through the API inside the week, also once it is archived (AC-2)', async () => {
      const user = await seeded(2);
      const [a, b] = user.goalIds as [string, string];
      await confirm(user.token, goals(a, b));
      await db().query(`UPDATE app.goals SET progress = 100 WHERE id = $1`, [
        a,
      ]);
      expect((await action(user.token, a, 'complete')).status).toBe(200);

      const completed = await read(user.token, W);
      await db().query(
        `UPDATE app.goals SET archived_at = now() WHERE id = $1`,
        [a],
      );
      const archived = await read(user.token, W);

      for (const response of [completed, archived]) {
        expect(response.body.plan).toMatchObject({
          needsReview: false,
          needsReviewReasons: [],
        });
        expect(
          response.body.plan.goals.map(
            (g: { causesNeedsReview: boolean }) => g.causesNeedsReview,
          ),
        ).toEqual([false, false]);
      }
      expect(completed.body.plan.goals[0]).toMatchObject({ completed: true });
    });

    it('marks a Goal completed before the week began (AC-2)', async () => {
      const user = await seeded(2);
      const [a, b] = user.goalIds as [string, string];
      await confirm(user.token, goals(a, b));
      await db().query(
        `UPDATE app.goals SET status = 'completed'::app.goal_status WHERE id = $1`,
        [a],
      );
      await insertGoalTransition({
        goalId: a,
        workspaceId: user.workspaceId,
        kind: 'completed',
        occurredAt: new Date('2026-03-10T09:00:00.000Z'),
      });

      const response = await read(user.token, W);

      expect(response.body.plan).toMatchObject({
        needsReview: true,
        needsReviewReasons: ['inactive_goals'],
      });
      expect(response.body.plan.goals[0]).toMatchObject({
        goalId: a,
        causesNeedsReview: true,
      });
    });

    it('answers the total only for a past week, whatever the Goals (AC-3)', async () => {
      const user = await seeded(2);
      const [a, b] = user.goalIds as [string, string];
      clock.set(new Date('2026-03-10T12:00:00.000Z'));
      const created = await request(app.getHttpServer())
        .post(`${PLANS}/2026-03-09`)
        .set('Authorization', `Bearer ${user.token}`)
        .send({ version: 0, goals: goals(a, b) });
      clock.set(START);
      expect(created.status).toBe(201);
      await db().query(
        `UPDATE app.goals SET archived_at = now() WHERE id = $1`,
        [a],
      );

      const response = await read(user.token, '2026-03-09');

      expect(response.status).toBe(200);
      expect(response.body.plan).toMatchObject({
        needsReview: false,
        needsReviewReasons: [],
      });
      expect(
        response.body.plan.goals.map(
          (g: { causesNeedsReview: boolean }) => g.causesNeedsReview,
        ),
      ).toEqual([false, false]);
    });

    it('keeps the plan of another Workspace out of reach: plan null for the same Monday (AC-5)', async () => {
      const owner = await seeded(2);
      const other = await seeded(1);
      const [a, b] = owner.goalIds as [string, string];
      await confirm(owner.token, goals(a, b));
      await action(owner.token, a, 'archive');

      const response = await read(other.token, W);

      expect(response.status).toBe(200);
      expect(response.body.plan).toBeNull();
    });
  });

  describe('request errors (AC-6)', () => {
    it.each([
      ['no token', undefined],
      ['a garbage token', 'garbage'],
    ])('answers 401 session_invalid with %s (AC-6)', async (_name, token) => {
      const response = await read(token, W);

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ code: 'session_invalid' });
    });

    it.each([
      ['a date that is not a Monday', '2026-03-17', 'monday'],
      ['a malformed date', '2026-3-16', 'calendar_date'],
      ['a date above the bound', '9999-12-27', 'calendar_date'],
      ['text', 'tomorrow', 'calendar_date'],
    ])(
      'answers 400 with exactly week: %s for %s (AC-6)',
      async (_name, week, code) => {
        const user = await seeded(1);

        const response = await read(user.token, week);

        expect(response.status).toBe(400);
        expect(response.body.code).toBe('validation_failed');
        expect(response.body.fieldErrors).toEqual({ week: [code] });
      },
    );
  });
});

describe('GET /api/v1/focus/eligible-goals (e2e, US-06-03-api)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createE2eApp({
      clock: new FakeClock(START),
      hasher: new FakePasswordHasher(),
    });
  });

  afterAll(async () => {
    await cleanIdentity();
    await closeIdentityDb();
    await app?.close();
  });

  afterEach(cleanIdentity);

  const list = (token: string | undefined, query = '') =>
    getWith(app, `${ELIGIBLE}${query}`, token);

  async function workspace() {
    const user = await weekCaller(app);
    const project = (name: string, priority = 2, archived = false) =>
      insertProject({
        workspaceId: user.workspaceId,
        name,
        nameKey: name,
        priority,
        archived,
      });
    const goal = (
      projectId: string,
      name: string,
      options: {
        priority?: number;
        status?: 'active' | 'completed';
        archived?: boolean;
      } = {},
    ) =>
      insertGoal({
        workspaceId: user.workspaceId,
        projectId,
        name,
        nameKey: name,
        priority: options.priority ?? 2,
        status: options.status,
        archived: options.archived,
      });
    return { ...user, project, goal };
  }

  it('answers 200 no-store with only the Active, non-archived Goals of Active Projects, each with its Project and both priorities (AC-4, WF-AC-05)', async () => {
    const user = await workspace();
    const health = await user.project('Health', 1);
    const old = await user.project('Old', 3, true);
    const run = await user.goal(health, 'Run', { priority: 3 });
    await user.goal(health, 'Done', { status: 'completed' });
    await user.goal(health, 'Shelved', { archived: true });
    await user.goal(old, 'Legacy');

    const response = await list(user.token);

    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body).toEqual({
      items: [
        {
          goalId: run,
          name: 'Run',
          priority: 'P3',
          project: { id: health, name: 'Health', priority: 'P1' },
        },
      ],
      nextCursor: null,
    });
    expect(Object.keys(response.body).sort()).toEqual(['items', 'nextCursor']);
    expect(Object.keys(response.body.items[0]).sort()).toEqual([
      'goalId',
      'name',
      'priority',
      'project',
    ]);
    expect(Object.keys(response.body.items[0].project).sort()).toEqual([
      'id',
      'name',
      'priority',
    ]);
  });

  it('orders by Goal priority, then name in uk-x-icu, then id (AC-4, ADR-018)', async () => {
    const user = await workspace();
    const project = await user.project('Health');
    const second = await user.project('Work');
    for (const [name, priority] of [
      ['Яблуко', 2],
      ['Їжа', 2],
      ['Гра', 2],
      ['Banana', 2],
      ['apple', 2],
      ['Zeta', 1],
      ['Same', 3],
    ] as const) {
      await user.goal(project, name, { priority });
    }
    await user.goal(second, 'Same', { priority: 3 });

    const response = await list(user.token);

    expect(response.status).toBe(200);
    expect(
      response.body.items.map((item: { name: string }) => item.name),
    ).toEqual([
      'Zeta',
      'Гра',
      'Їжа',
      'Яблуко',
      'apple',
      'Banana',
      'Same',
      'Same',
    ]);
    const ties = response.body.items.slice(-2) as { goalId: string }[];
    expect(ties.map((item) => item.goalId)).toEqual(
      ties.map((item) => item.goalId).sort(),
    );
  });

  it('pages with limit and cursor: pages join to the unpaged list, the last has nextCursor null (AC-4, ADR-013)', async () => {
    const user = await workspace();
    const project = await user.project('Health');
    for (const name of ['a', 'b', 'c', 'd', 'e'])
      await user.goal(project, name);
    const unpaged = await list(user.token);
    expect(unpaged.status).toBe(200);
    const all = unpaged.body.items as { goalId: string }[];

    const seen: string[] = [];
    let cursor: string | null = null;
    let pages = 0;
    do {
      const query: string = `?limit=2${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`;
      const response = await list(user.token, query);
      expect(response.status).toBe(200);
      expect(response.body.items.length).toBeLessThanOrEqual(2);
      seen.push(
        ...response.body.items.map((item: { goalId: string }) => item.goalId),
      );
      cursor = response.body.nextCursor as string | null;
      pages += 1;
    } while (cursor);

    expect(pages).toBe(3);
    expect(seen).toEqual(all.map((item) => item.goalId));
  });

  it('still lists a Goal that is already in the week plan (AC-4)', async () => {
    const user = await workspace();
    const project = await user.project('Health');
    const run = await user.goal(project, 'Run');
    const confirmed = await request(app.getHttpServer())
      .post(`${PLANS}/${W}`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ version: 0, goals: [{ goalId: run, plannedAttention: 50 }] });
    expect(confirmed.status).toBe(201);

    const response = await list(user.token);

    expect(
      response.body.items.map((item: { goalId: string }) => item.goalId),
    ).toEqual([run]);
  });

  it('answers an empty list, not 403, to a user whose Workspace has no Goal while another has some (AC-5, NFR-002)', async () => {
    const owner = await workspace();
    const other = await workspace();
    await owner.goal(await owner.project('Health'), 'Run');

    const response = await list(other.token);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ items: [], nextCursor: null });
  });

  it.each([
    ['no token', undefined],
    ['a garbage token', 'garbage'],
  ])('answers 401 session_invalid with %s (AC-6)', async (_name, token) => {
    const response = await list(token);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ code: 'session_invalid' });
  });

  it.each([
    ['limit=0', 'limit', 'min'],
    ['limit=101', 'limit', 'max'],
    ['limit=1.5', 'limit', 'is_int'],
    ['limit=abc', 'limit', 'is_int'],
    ['cursor=!!!', 'cursor', 'invalid_cursor'],
  ])(
    'answers 400 validation_failed for ?%s (AC-6)',
    async (query, key, code) => {
      const user = await workspace();

      const response = await list(user.token, `?${query}`);

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('validation_failed');
      expect(Object.keys(response.body.fieldErrors)).toEqual([key]);
      expect(response.body.fieldErrors[key]).toContain(code);
    },
  );
});
