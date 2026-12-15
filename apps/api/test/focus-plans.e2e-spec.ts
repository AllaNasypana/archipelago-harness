import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import { cleanIdentity, closeIdentityDb } from './support/identity-fixtures.js';
import { planRowsOf, seedGoals } from './support/weekly-plan-fixtures.js';
import { weekCaller, type WeekCaller } from './support/week-e2e.js';

const PATH = '/api/v1/focus/plans';
const START = new Date('2026-03-18T12:00:00.000Z');
const W = '2026-03-16';
const KEYS = ['plan', 'timeZone', 'weekStart'];
const PLAN_KEYS = [
  'confirmedAt',
  'goals',
  'needsReview',
  'originalVersion',
  'totalPlannedAttention',
  'unallocated',
  'version',
];
const ROW_KEYS = [
  'archived',
  'completed',
  'goalId',
  'name',
  'plannedAttention',
  'project',
];
const NOTHING = { plans: [], versions: [], versionGoals: [], positions: [] };

describe('POST /api/v1/focus/plans/{week} (e2e, US-06-02-api)', () => {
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

  const confirm = (token: string | undefined, week: string, body: unknown) => {
    const call = request(app.getHttpServer()).post(`${PATH}/${week}`);
    return (token ? call.set('Authorization', `Bearer ${token}`) : call).send(
      body as object,
    );
  };
  const plan = (goals: { goalId: string; plannedAttention: unknown }[]) => ({
    version: 0,
    goals,
  });

  /** A signed-in user whose Workspace has `count` Goals, IDs sorted ascending. */
  async function seeded(
    count = 3,
  ): Promise<WeekCaller & { goalIds: string[]; projectId: string }> {
    const user = await weekCaller(app);
    const { goalIds, projectId } = await seedGoals(user.workspaceId, count);
    return { ...user, goalIds, projectId };
  }

  describe('the stored plan (AC-1, AC-3)', () => {
    it('answers 201 with exactly the plan, the Goals in request order [c, a, b], and stores it (AC-1, AC-3)', async () => {
      const user = await seeded();
      const [a, b, c] = user.goalIds as [string, string, string];
      const goals = [
        { goalId: c, plannedAttention: 40 },
        { goalId: a, plannedAttention: 30 },
        { goalId: b, plannedAttention: 20 },
      ];

      const response = await confirm(user.token, W, plan(goals));

      expect(response.status).toBe(201);
      expect(response.body).toEqual({
        weekStart: W,
        timeZone: 'UTC',
        plan: {
          version: 1,
          originalVersion: 1,
          confirmedAt: START.toISOString(),
          goals: goals.map((goal) => ({
            ...goal,
            name: expect.stringMatching(/^Goal \d$/) as unknown,
            completed: false,
            archived: false,
            project: {
              id: user.projectId,
              name: 'Health',
              archived: false,
            },
          })),
          totalPlannedAttention: 90,
          unallocated: 10,
          needsReview: true,
        },
      });
      expect(Object.keys(response.body).sort()).toEqual(KEYS);
      expect(Object.keys(response.body.plan).sort()).toEqual(PLAN_KEYS);
      expect(Object.keys(response.body.plan.goals[0]).sort()).toEqual(ROW_KEYS);
      expect(await planRowsOf(user.workspaceId)).toEqual({
        plans: [{ week_start: W, version: 1 }],
        versions: [
          { week_start: W, number: 1, confirmed_at: START.toISOString() },
        ],
        versionGoals: [
          { week_start: W, number: 1, goal_id: a, planned_attention: 30 },
          { week_start: W, number: 1, goal_id: b, planned_attention: 20 },
          { week_start: W, number: 1, goal_id: c, planned_attention: 40 },
        ],
        positions: [
          { week_start: W, goal_id: c, position: 1 },
          { week_start: W, goal_id: a, position: 2 },
          { week_start: W, goal_id: b, position: 3 },
        ],
      });
    });

    it('answers a total of 100 with unallocated 0 and no Needs Review (AC-3)', async () => {
      const user = await seeded(1);
      const goals = [{ goalId: user.goalIds[0]!, plannedAttention: 100 }];

      const response = await confirm(user.token, W, plan(goals));

      expect(response.status).toBe(201);
      expect(response.body.plan).toMatchObject({
        goals: [expect.objectContaining(goals[0]!)],
        totalPlannedAttention: 100,
        unallocated: 0,
        needsReview: false,
      });
    });

    it('stamps confirmedAt with the clock time, ISO UTC with milliseconds (AC-1, ADR-006)', async () => {
      clock.set(new Date('2026-03-18T12:34:56.789Z'));
      const user = await seeded(1);

      const response = await confirm(
        user.token,
        W,
        plan([{ goalId: user.goalIds[0]!, plannedAttention: 10 }]),
      );

      expect(response.status).toBe(201);
      expect(response.body.plan.confirmedAt).toBe('2026-03-18T12:34:56.789Z');
    });
  });

  describe('validation (AC-2, AC-6)', () => {
    const goalOf = (plannedAttention: unknown) => ({
      goalId: randomUUID(),
      plannedAttention,
    });
    const sameGoal = randomUUID();

    it.each<[string, unknown, string, string]>([
      ['no Goal', plan([]), 'goals', 'array_min_size'],
      [
        'six Goals',
        plan([1, 1, 1, 1, 1, 1].map(goalOf)),
        'goals',
        'array_max_size',
      ],
      [
        'one Goal twice',
        plan([
          { goalId: sameGoal, plannedAttention: 10 },
          { goalId: sameGoal.toUpperCase(), plannedAttention: 10 },
        ]),
        'goals',
        'array_unique',
      ],
      ['a total of 101', plan([goalOf(60), goalOf(41)]), 'goals', 'max_total'],
      [
        'an attention of 0',
        plan([goalOf(0)]),
        'goals.0.plannedAttention',
        'min',
      ],
      [
        'an attention of 101',
        plan([goalOf(101)]),
        'goals.0.plannedAttention',
        'max',
      ],
      [
        'a fractional attention',
        plan([goalOf(0.5)]),
        'goals.0.plannedAttention',
        'is_int',
      ],
      [
        'a string attention',
        plan([goalOf('50')]),
        'goals.0.plannedAttention',
        'is_int',
      ],
      [
        'a version of 1',
        { ...plan([goalOf(10)]), version: 1 },
        'version',
        'max',
      ],
      ['a missing version', { goals: [goalOf(10)] }, 'version', 'is_int'],
      ['no goals key', { version: 0 }, 'goals', 'is_array'],
    ])(
      'answers 400 for %s and stores nothing (AC-2)',
      async (_name, body, key, code) => {
        const user = await seeded(1);

        const response = await confirm(user.token, W, body);

        expect(response.status).toBe(400);
        expect(response.body.code).toBe('validation_failed');
        expect(Object.keys(response.body.fieldErrors)).toEqual([key]);
        expect(response.body.fieldErrors[key]).toContain(code);
        expect(await planRowsOf(user.workspaceId)).toEqual(NOTHING);
      },
    );

    it('answers 400 whitelist_validation for an unknown key, never trusting a workspaceId (AC-2, ADR-011)', async () => {
      const user = await seeded(1);

      const response = await confirm(user.token, W, {
        ...plan([{ goalId: user.goalIds[0]!, plannedAttention: 10 }]),
        workspaceId: user.workspaceId,
      });

      expect(response.status).toBe(400);
      expect(response.body.fieldErrors).toEqual({
        workspaceId: ['whitelist_validation'],
      });
      expect(await planRowsOf(user.workspaceId)).toEqual(NOTHING);
    });

    it('answers 400 validation_failed without fieldErrors for a body that is not an object (AC-2)', async () => {
      const user = await seeded(1);

      const response = await confirm(user.token, W, []);

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ code: 'validation_failed' });
      expect(await planRowsOf(user.workspaceId)).toEqual(NOTHING);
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

        const response = await confirm(
          user.token,
          week,
          plan([{ goalId: user.goalIds[0]!, plannedAttention: 10 }]),
        );

        expect(response.status).toBe(400);
        expect(response.body.code).toBe('validation_failed');
        expect(response.body.fieldErrors).toEqual({ week: [code] });
        expect(await planRowsOf(user.workspaceId)).toEqual(NOTHING);
      },
    );
  });

  describe('session (AC-6)', () => {
    it.each([
      ['no token', undefined],
      ['a garbage token', 'garbage'],
    ])(
      'answers 401 session_invalid with %s and stores nothing (AC-6)',
      async (_name, token) => {
        const user = await seeded(1);

        const response = await confirm(
          token,
          W,
          plan([{ goalId: user.goalIds[0]!, plannedAttention: 10 }]),
        );

        expect(response.status).toBe(401);
        expect(response.body).toEqual({ code: 'session_invalid' });
        expect(await planRowsOf(user.workspaceId)).toEqual(NOTHING);
      },
    );
  });

  describe('Goals of the Workspace (AC-5)', () => {
    it('answers 404 goal_not_found for an unknown Goal and stores nothing (AC-5)', async () => {
      const user = await seeded(1);

      const response = await confirm(
        user.token,
        W,
        plan([
          { goalId: user.goalIds[0]!, plannedAttention: 10 },
          { goalId: randomUUID(), plannedAttention: 10 },
        ]),
      );

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ code: 'goal_not_found' });
      expect(await planRowsOf(user.workspaceId)).toEqual(NOTHING);
    });

    it('answers 403 forbidden, with no detail, for a Goal of another Workspace and stores nothing (AC-5, ADR-011)', async () => {
      const user = await seeded(1);
      const stranger = await seeded(1);

      const response = await confirm(
        user.token,
        W,
        plan([
          { goalId: user.goalIds[0]!, plannedAttention: 10 },
          { goalId: stranger.goalIds[0]!, plannedAttention: 10 },
        ]),
      );

      expect(response.status).toBe(403);
      expect(response.body).toEqual({ code: 'forbidden' });
      expect(await planRowsOf(user.workspaceId)).toEqual(NOTHING);
      expect(await planRowsOf(stranger.workspaceId)).toEqual(NOTHING);
    });

    it.each([
      ['a foreign Goal then an unknown one', true, 403, 'forbidden'],
      ['an unknown Goal then a foreign one', false, 404, 'goal_not_found'],
    ])(
      'lets the first refused Goal decide: %s answers %i (AC-5, C2)',
      async (_name, foreignFirst, status, code) => {
        const user = await seeded(1);
        const stranger = await seeded(1);
        const foreign = { goalId: stranger.goalIds[0]!, plannedAttention: 10 };
        const unknown = { goalId: randomUUID(), plannedAttention: 10 };

        const response = await confirm(
          user.token,
          W,
          plan(foreignFirst ? [foreign, unknown] : [unknown, foreign]),
        );

        expect(response.status).toBe(status);
        expect(response.body).toEqual({ code });
        expect(await planRowsOf(user.workspaceId)).toEqual(NOTHING);
      },
    );
  });

  describe('a week that has a plan (AC-4)', () => {
    it('answers 409 stale_write, with no fieldErrors, to a second first confirm and changes no row (AC-4, ADR-012)', async () => {
      const user = await seeded();
      const first = await confirm(
        user.token,
        W,
        plan([{ goalId: user.goalIds[0]!, plannedAttention: 50 }]),
      );
      expect(first.status).toBe(201);
      const before = await planRowsOf(user.workspaceId);

      const second = await confirm(
        user.token,
        W,
        plan([
          { goalId: user.goalIds[1]!, plannedAttention: 20 },
          { goalId: user.goalIds[2]!, plannedAttention: 30 },
        ]),
      );

      expect(second.status).toBe(409);
      expect(second.body).toEqual({ code: 'stale_write' });
      expect(await planRowsOf(user.workspaceId)).toEqual(before);
    });

    it('answers 409 stale_write to a repeat of the confirm that succeeded (AC-4, ADR-016 §1)', async () => {
      const user = await seeded(1);
      const body = plan([{ goalId: user.goalIds[0]!, plannedAttention: 50 }]);
      expect((await confirm(user.token, W, body)).status).toBe(201);

      const repeat = await confirm(user.token, W, body);

      expect(repeat.status).toBe(409);
      expect(repeat.body).toEqual({ code: 'stale_write' });
      expect((await planRowsOf(user.workspaceId)).versions).toHaveLength(1);
    });

    it('lets exactly one of two simultaneous first confirms win (AC-4, NFR-003)', async () => {
      const user = await seeded();

      const responses = await Promise.all(
        [0, 1].map((i) =>
          confirm(
            user.token,
            W,
            plan([{ goalId: user.goalIds[i]!, plannedAttention: 50 }]),
          ),
        ),
      );

      expect(responses.map((r) => r.status).sort((a, b) => a - b)).toEqual([
        201, 409,
      ]);
      const rows = await planRowsOf(user.workspaceId);
      expect(rows.plans).toEqual([{ week_start: W, version: 1 }]);
      expect(rows.versions).toHaveLength(1);
    });

    it('does not let the plan of another Workspace stop this user, and leaves it unchanged (AC-4, ADR-011)', async () => {
      const owner = await seeded(1);
      const other = await seeded(1);
      expect(
        (
          await confirm(
            owner.token,
            W,
            plan([{ goalId: owner.goalIds[0]!, plannedAttention: 60 }]),
          )
        ).status,
      ).toBe(201);
      const ownerBefore = await planRowsOf(owner.workspaceId);

      const response = await confirm(
        other.token,
        W,
        plan([{ goalId: other.goalIds[0]!, plannedAttention: 70 }]),
      );

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        weekStart: W,
        plan: { version: 1 },
      });
      expect(await planRowsOf(owner.workspaceId)).toEqual(ownerBefore);
    });
  });
});
