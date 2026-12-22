import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import { insertGoal } from './support/goal-fixtures.js';
import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from './support/identity-fixtures.js';
import { captureLogs, type LogCapture } from './support/log-capture.js';
import { insertProject } from './support/project-fixtures.js';
import { getWith, weekCaller, type WeekCaller } from './support/week-e2e.js';
import { planRowsOf } from './support/weekly-plan-fixtures.js';

const PATH = '/api/v1/focus/expected-attention';
const PLANS = '/api/v1/focus/plans';
const START = new Date('2026-03-18T12:00:00.000Z');
const W = '2026-03-16';

describe('GET /api/v1/focus/expected-attention (e2e, US-06-05-api)', () => {
  let app: INestApplication;
  let clock: FakeClock;
  let logs: LogCapture | undefined;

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
  afterEach(async () => {
    logs?.restore();
    logs = undefined;
    await cleanIdentity();
  });

  /** `?goalId=a&goalId=b`: the repeated form, never `goalId[0]=` that a query helper writes. */
  const read = (token: string | undefined, goalIds: string[]) =>
    getWith(
      app,
      `${PATH}?${goalIds.map((id) => `goalId=${id}`).join('&')}`,
      token,
    );
  const confirm = (
    token: string,
    goals: { goalId: string; plannedAttention: number }[],
  ) =>
    request(app.getHttpServer())
      .post(`${PLANS}/${W}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ version: 0, goals });

  /** One Goal per (Project, Goal) priority pair, each in its own Project, in the order given. */
  async function seeded(
    pairs: [number, number][],
    options: { projectArchived?: boolean; goalArchived?: boolean } = {},
  ): Promise<WeekCaller & { goalIds: string[]; projectIds: string[] }> {
    const user = await weekCaller(app);
    const goalIds: string[] = [];
    const projectIds: string[] = [];
    for (const [index, [project, goal]] of pairs.entries()) {
      const projectId = await insertProject({
        workspaceId: user.workspaceId,
        name: `Project ${index}`,
        nameKey: `project ${index}`,
        priority: project,
        archived: options.projectArchived,
      });
      projectIds.push(projectId);
      goalIds.push(
        await insertGoal({
          workspaceId: user.workspaceId,
          projectId,
          name: `Goal ${index}`,
          nameKey: `goal ${index}`,
          priority: goal,
          archived: options.goalArchived,
        }),
      );
    }
    return { ...user, goalIds, projectIds };
  }
  const EXAMPLE: [number, number][] = [
    [1, 1],
    [2, 3],
    [3, 2],
  ];

  describe('the recommendation (AC-1, AC-2)', () => {
    it('answers 200 with exactly its keys, no-store and 50, 23, 27 in request order for the BR-023 example (AC-1, AC-6)', async () => {
      const user = await seeded(EXAMPLE);
      const [a, b, c] = user.goalIds as [string, string, string];

      const response = await read(user.token, [a, b, c]);

      expect(response.status).toBe(200);
      expect(response.headers['cache-control']).toBe('no-store');
      expect(response.body).toEqual({
        items: [
          { goalId: a, expectedAttention: 50 },
          { goalId: b, expectedAttention: 23 },
          { goalId: c, expectedAttention: 27 },
        ],
      });
      expect(Object.keys(response.body)).toEqual(['items']);
      expect(Object.keys(response.body.items[0]).sort()).toEqual([
        'expectedAttention',
        'goalId',
      ]);
    });

    it('answers 27, 23, 50 for the same Goals in reverse order (AC-2)', async () => {
      const user = await seeded(EXAMPLE);
      const [a, b, c] = user.goalIds as [string, string, string];

      const response = await read(user.token, [c, b, a]);

      expect(response.status).toBe(200);
      expect(response.body.items).toEqual([
        { goalId: c, expectedAttention: 27 },
        { goalId: b, expectedAttention: 23 },
        { goalId: a, expectedAttention: 50 },
      ]);
    });

    it('answers 100 for one Goal (AC-2)', async () => {
      const user = await seeded([[3, 3]]);

      const response = await read(user.token, user.goalIds);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        items: [{ goalId: user.goalIds[0], expectedAttention: 100 }],
      });
    });

    it('sums to 100 for five equal Goals, 20 each (AC-2)', async () => {
      const user = await seeded(
        Array.from({ length: 5 }, (): [number, number] => [2, 2]),
      );

      const response = await read(user.token, user.goalIds);

      expect(response.status).toBe(200);
      expect(
        response.body.items.map(
          (item: { expectedAttention: number }) => item.expectedAttention,
        ),
      ).toEqual([20, 20, 20, 20, 20]);
    });

    it('answers the Goal ID lower-cased for an upper-case goalId (AC-4)', async () => {
      const user = await seeded([[1, 1]]);

      const response = await read(user.token, [user.goalIds[0]!.toUpperCase()]);

      expect(response.status).toBe(200);
      expect(response.body.items).toEqual([
        { goalId: user.goalIds[0], expectedAttention: 100 },
      ]);
    });

    it('counts a Goal of an archived Project like any other (AC-2)', async () => {
      const user = await seeded(EXAMPLE, { projectArchived: true });

      const response = await read(user.token, user.goalIds);

      expect(response.status).toBe(200);
      expect(
        response.body.items.map(
          (item: { expectedAttention: number }) => item.expectedAttention,
        ),
      ).toEqual([50, 23, 27]);
    });

    it('counts an archived Goal like any other (AC-2)', async () => {
      const user = await seeded(EXAMPLE, { goalArchived: true });

      const response = await read(user.token, user.goalIds);

      expect(response.status).toBe(200);
      expect(
        response.body.items.map(
          (item: { expectedAttention: number }) => item.expectedAttention,
        ),
      ).toEqual([50, 23, 27]);
    });

    it('counts a Completed Goal like any other (AC-2)', async () => {
      const user = await seeded(EXAMPLE);
      await db().query(
        `UPDATE app.goals SET status = 'completed'::app.goal_status, progress = 100 WHERE id = $1`,
        [user.goalIds[1]],
      );

      const response = await read(user.token, user.goalIds);

      expect(response.status).toBe(200);
      expect(
        response.body.items.map(
          (item: { expectedAttention: number }) => item.expectedAttention,
        ),
      ).toEqual([50, 23, 27]);
    });
  });

  describe('a plan confirmed earlier (AC-3)', () => {
    it('follows a changed Project and Goal priority and leaves the plan as it was', async () => {
      const user = await seeded([
        [1, 2],
        [1, 2],
      ]);
      const [a, b] = user.goalIds as [string, string];
      expect(
        (
          await confirm(user.token, [
            { goalId: a, plannedAttention: 60 },
            { goalId: b, plannedAttention: 40 },
          ])
        ).status,
      ).toBe(201);
      const planBefore = await getWith(app, `${PLANS}/${W}`, user.token);
      const rowsBefore = await planRowsOf(user.workspaceId);
      expect(planBefore.status).toBe(200);
      const first = await read(user.token, [a, b]);
      expect(first.body.items).toEqual([
        { goalId: a, expectedAttention: 50 },
        { goalId: b, expectedAttention: 50 },
      ]);

      await db().query(`UPDATE app.projects SET priority = 3 WHERE id = $1`, [
        user.projectIds[0],
      ]);
      await db().query(`UPDATE app.goals SET priority = 1 WHERE id = $1`, [a]);
      const second = await read(user.token, [a, b]);

      expect(second.status).toBe(200);
      expect(second.body.items).toEqual([
        { goalId: a, expectedAttention: 48 },
        { goalId: b, expectedAttention: 52 },
      ]);
      const planAfter = await getWith(app, `${PLANS}/${W}`, user.token);
      expect(planAfter.body).toEqual(planBefore.body);
      expect(await planRowsOf(user.workspaceId)).toEqual(rowsBefore);
    });
  });

  describe('an invalid goalId (AC-4)', () => {
    it('answers 400 validation_failed on `goalId` with is_array for no goalId key', async () => {
      const user = await seeded([[1, 1]]);

      const response = await getWith(app, PATH, user.token);

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('validation_failed');
      expect(Object.keys(response.body.fieldErrors)).toEqual(['goalId']);
      expect(response.body.fieldErrors.goalId).toContain('is_array');
    });

    it('answers 200 with 100 items in request order for 100 Goals (US-06-26-api AC-4)', async () => {
      const user = await seeded(Array.from({ length: 100 }, () => [1, 1]));
      const requested = [...user.goalIds].reverse();

      const response = await read(user.token, requested);

      expect(response.status).toBe(200);
      expect(
        response.body.items.map((item: { goalId: string }) => item.goalId),
      ).toEqual(requested);
      expect(
        response.body.items.every(
          (item: { expectedAttention: number }) => item.expectedAttention === 1,
        ),
      ).toBe(true);
    });

    it('answers 400 with array_unique for a repeated Goal in another letter case', async () => {
      const user = await seeded([[1, 1]]);
      const id = user.goalIds[0]!;

      const response = await read(user.token, [id, id.toUpperCase()]);

      expect(response.status).toBe(400);
      expect(Object.keys(response.body.fieldErrors)).toEqual(['goalId']);
      expect(response.body.fieldErrors.goalId).toContain('array_unique');
    });

    it('answers 400 with is_uuid for a malformed ID', async () => {
      const user = await seeded([[1, 1]]);

      const response = await read(user.token, ['not-a-uuid']);

      expect(response.status).toBe(400);
      expect(Object.keys(response.body.fieldErrors)).toEqual(['goalId']);
      expect(response.body.fieldErrors.goalId).toContain('is_uuid');
    });
  });

  describe('session (AC-6)', () => {
    it.each([
      ['no token', undefined],
      ['a garbage token', 'garbage'],
    ])('answers 401 session_invalid with %s', async (_name, token) => {
      const user = await seeded([[1, 1]]);

      const response = await read(token, user.goalIds);

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ code: 'session_invalid' });
    });
  });

  describe('Goals of the Workspace (AC-5)', () => {
    it('answers 404 goal_not_found for an unknown Goal', async () => {
      const user = await seeded([[1, 1]]);

      const response = await read(user.token, [user.goalIds[0]!, randomUUID()]);

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ code: 'goal_not_found' });
    });

    it('answers 403 forbidden with no detail for a Goal of another Workspace and writes one warn line', async () => {
      const user = await seeded([[1, 1]]);
      const stranger = await seeded([[2, 2]]);
      logs = captureLogs();
      logs.clear();

      const response = await read(user.token, [
        user.goalIds[0]!,
        stranger.goalIds[0]!,
      ]);

      expect(response.status).toBe(403);
      expect(response.body).toEqual({ code: 'forbidden' });
      const warnings = logs.entries().filter((entry) => entry.level === 'warn');
      expect(warnings).toHaveLength(1);
      expect(warnings[0]).toMatchObject({
        message: 'workspace resource access refused',
        userId: user.id,
        resourceType: 'goal',
        resourceId: stranger.goalIds[0],
      });
    });

    it.each([
      [
        'a foreign Goal then an unknown one answers 403',
        true,
        403,
        'forbidden',
      ],
      [
        'an unknown Goal then a foreign one answers 404',
        false,
        404,
        'goal_not_found',
      ],
    ])(
      'lets the first refused Goal decide: %s',
      async (_name, foreignFirst, status, code) => {
        const user = await seeded([[1, 1]]);
        const stranger = await seeded([[2, 2]]);
        const foreign = stranger.goalIds[0]!;
        const unknown = randomUUID();

        const response = await read(
          user.token,
          foreignFirst ? [foreign, unknown] : [unknown, foreign],
        );

        expect(response.status).toBe(status);
        expect(response.body).toEqual({ code });
      },
    );
  });
});
