import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { contributionRowsOf } from './support/contribution-fixtures.js';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import { insertGoal, insertGoalTransition } from './support/goal-fixtures.js';
import { cleanIdentity, closeIdentityDb } from './support/identity-fixtures.js';
import { insertProject } from './support/project-fixtures.js';
import { insertWeek, weekRowsOf } from './support/week-fixtures.js';
import { weekCaller, type WeekCaller } from './support/week-e2e.js';

const CONTRIBUTIONS = '/api/v1/contributions';
// 2026-03-18 is a Wednesday; the week starts on Monday 2026-03-16.
const START = new Date('2026-03-18T12:00:00.000Z');
const TODAY = '2026-03-18';
const PAST = '2026-03-10';
const PAST_MONDAY = '2026-03-09';

describe('POST /api/v1/contributions (e2e, US-04-04-api)', () => {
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

  /** A signed-in user (UTC since 2000-01-03 unless `entries` says otherwise) with a Project and a Goal. */
  async function seeded(
    options: {
      entries?: { timeZone: string; effectiveFromWeek: string }[];
      projectArchived?: boolean;
      goalArchived?: boolean;
      goalStatus?: 'active' | 'completed';
      goalCreatedAt?: Date;
    } = {},
  ) {
    const user = await weekCaller(app, options.entries);
    const projectId = await insertProject({
      workspaceId: user.workspaceId,
      name: 'Health',
      nameKey: 'health',
      priority: 1,
      archived: options.projectArchived,
    });
    const goalId = await insertGoal({
      workspaceId: user.workspaceId,
      projectId,
      name: 'Run',
      nameKey: 'run',
      priority: 2,
      archived: options.goalArchived,
      status: options.goalStatus,
      createdAt: options.goalCreatedAt,
    });
    return { ...user, projectId, goalId };
  }

  const post = (token: string | undefined, body: unknown) => {
    const call = request(app.getHttpServer()).post(CONTRIBUTIONS);
    return (token ? call.set('Authorization', `Bearer ${token}`) : call).send(
      body as object,
    );
  };

  const bodyOf = (user: { goalId: string }, overrides: object = {}) => ({
    goalId: user.goalId,
    date: PAST,
    durationMinutes: 60,
    requestId: randomUUID(),
    ...overrides,
  });

  const rowsOf = (user: WeekCaller) => contributionRowsOf(user.workspaceId);

  describe('create (AC-1)', () => {
    it('answers 201 with exactly the seven fields, without requestId, and stores the row of the caller Workspace', async () => {
      const user = await seeded();
      const body = bodyOf(user, { note: 'Morning run' });

      const response = await post(user.token, body);

      expect(response.status).toBe(201);
      expect(response.body).toEqual({
        id: expect.any(String),
        goalId: user.goalId,
        projectId: user.projectId,
        date: PAST,
        durationMinutes: 60,
        note: 'Morning run',
        version: 1,
      });
      expect(response.body).not.toHaveProperty('requestId');
      expect(response.body).not.toHaveProperty('workspaceId');
      expect(await rowsOf(user)).toEqual([
        {
          id: response.body.id,
          workspace_id: user.workspaceId,
          goal_id: user.goalId,
          date: PAST,
          duration_minutes: 60,
          note: 'Morning run',
          version: 1,
          request_id: body.requestId,
        },
      ]);
    });

    it('stores the note trimmed at the ends only (D-04-22)', async () => {
      const user = await seeded();

      const response = await post(user.token, {
        ...bodyOf(user),
        note: ' \t Long  run\n ',
      });

      expect(response.status).toBe(201);
      expect(response.body.note).toBe('Long  run');
      expect((await rowsOf(user))[0]!.note).toBe('Long  run');
    });

    it.each([[''], ['   '], [null], [undefined]])(
      'answers and stores the note %j as null (D-04-22)',
      async (note) => {
        const user = await seeded();

        const response = await post(user.token, { ...bodyOf(user), note });

        expect(response.status).toBe(201);
        expect(response.body.note).toBeNull();
        expect((await rowsOf(user))[0]!.note).toBeNull();
      },
    );

    it.each([1, 1440])('accepts the duration %i', async (durationMinutes) => {
      const user = await seeded();

      const response = await post(user.token, {
        ...bodyOf(user),
        durationMinutes,
      });

      expect(response.status).toBe(201);
      expect(response.body.durationMinutes).toBe(durationMinutes);
    });
  });

  describe('dates (AC-2)', () => {
    it('AC-2a: a second Contribution for the same Goal and day with another requestId is 201 too', async () => {
      const user = await seeded();

      const first = await post(user.token, bodyOf(user));
      const second = await post(user.token, bodyOf(user));

      expect([first.status, second.status]).toEqual([201, 201]);
      expect(first.body.id).not.toBe(second.body.id);
      expect(await rowsOf(user)).toHaveLength(2);
    });

    it('AC-2: today itself is accepted', async () => {
      const user = await seeded();

      const response = await post(user.token, bodyOf(user, { date: TODAY }));

      expect(response.status).toBe(201);
    });

    it('AC-2b: today is judged in the timezone of the current week (Auckland is a day ahead of UTC)', async () => {
      const user = await seeded({
        entries: [
          { timeZone: 'Pacific/Auckland', effectiveFromWeek: '2000-01-03' },
        ],
      });

      const localToday = await post(
        user.token,
        bodyOf(user, { date: '2026-03-19' }),
      );
      const tomorrow = await post(
        user.token,
        bodyOf(user, { date: '2026-03-20' }),
      );

      expect(localToday.status).toBe(201);
      expect(tomorrow.status).toBe(422);
      expect(tomorrow.body).toEqual({ code: 'date_in_future' });
    });

    it('AC-2b: the same UTC clock refuses 2026-03-19 for a UTC Workspace', async () => {
      const user = await seeded();

      const response = await post(
        user.token,
        bodyOf(user, { date: '2026-03-19' }),
      );

      expect(response.status).toBe(422);
    });

    it('AC-2c: a date before the Goal was created is accepted', async () => {
      const user = await seeded({
        goalCreatedAt: new Date('2026-03-15T00:00:00Z'),
      });

      const response = await post(
        user.token,
        bodyOf(user, { date: '2026-03-02' }),
      );

      expect(response.status).toBe(201);
      expect((await rowsOf(user))[0]!.date).toBe('2026-03-02');
    });

    it('AC-2d: a date before the first timezone entry has no lower bound', async () => {
      const user = await seeded();

      const response = await post(
        user.token,
        bodyOf(user, { date: '1999-12-27' }),
      );

      expect(response.status).toBe(201);
      expect((await rowsOf(user))[0]!.date).toBe('1999-12-27');
    });
  });

  describe('validation (AC-3)', () => {
    const cases: [string, string, (user: { goalId: string }) => object][] = [
      ['goalId', 'missing', () => ({ goalId: undefined })],
      ['date', 'missing', () => ({ date: undefined })],
      ['durationMinutes', 'missing', () => ({ durationMinutes: undefined })],
      ['requestId', 'missing', () => ({ requestId: undefined })],
      ['durationMinutes', '0', () => ({ durationMinutes: 0 })],
      ['durationMinutes', '1441', () => ({ durationMinutes: 1441 })],
      ['durationMinutes', '1.5', () => ({ durationMinutes: 1.5 })],
      ['durationMinutes', 'the string "60"', () => ({ durationMinutes: '60' })],
      [
        'note',
        '501 units after trim',
        () => ({ note: ` ${'a'.repeat(501)} ` }),
      ],
      ['note', 'a NUL character', () => ({ note: 'a\u0000b' })],
      ['date', 'not a real date', () => ({ date: '2026-02-30' })],
      ['date', 'one-digit month', () => ({ date: '2026-3-1' })],
      ['goalId', 'not a UUID', () => ({ goalId: 'not-a-uuid' })],
      ['requestId', 'not a UUID', () => ({ requestId: 'not-a-uuid' })],
      ['projectId', 'an unknown field', () => ({ projectId: randomUUID() })],
    ];

    it.each(cases)(
      'answers 400 validation_failed naming %s when it is %s, and stores nothing',
      async (field, _what, overrides) => {
        const user = await seeded();

        const response = await post(user.token, {
          ...bodyOf(user),
          ...overrides(user),
        });

        expect(response.status).toBe(400);
        expect(response.body.code).toBe('validation_failed');
        expect(Object.keys(response.body.fieldErrors)).toContain(field);
        expect(await rowsOf(user)).toEqual([]);
      },
    );

    it('validates before it looks at the date or the Goal', async () => {
      const user = await seeded();

      const response = await post(user.token, {
        ...bodyOf(user, { date: '2026-03-19', goalId: randomUUID() }),
        durationMinutes: 0,
      });

      expect(response.status).toBe(400);
    });
  });

  describe('a date after today (AC-4)', () => {
    it('answers 422 date_in_future without fieldErrors, stores nothing and creates no week row', async () => {
      const user = await seeded();

      const response = await post(
        user.token,
        bodyOf(user, { date: '2026-03-19' }),
      );

      expect(response.status).toBe(422);
      expect(response.body).toEqual({ code: 'date_in_future' });
      expect(await rowsOf(user)).toEqual([]);
      expect(await weekRowsOf(user.workspaceId)).toEqual([]);
    });

    it('wins over an unknown Goal and over a foreign Goal', async () => {
      const user = await seeded();
      const owner = await seeded();

      const unknown = await post(
        user.token,
        bodyOf(user, { date: '2026-03-19', goalId: randomUUID() }),
      );
      const foreign = await post(
        user.token,
        bodyOf(user, { date: '2026-03-19', goalId: owner.goalId }),
      );

      expect([unknown.status, foreign.status]).toEqual([422, 422]);
      expect([unknown.body, foreign.body]).toEqual([
        { code: 'date_in_future' },
        { code: 'date_in_future' },
      ]);
    });
  });

  describe('a finalized week (AC-5)', () => {
    it('answers 409 week_finalized and stores nothing', async () => {
      const user = await seeded();
      await insertWeek(user.workspaceId, PAST_MONDAY, true);

      const response = await post(user.token, bodyOf(user));

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: 'week_finalized' });
      expect(await rowsOf(user)).toEqual([]);
    });

    it.each([
      ['an unknown', async () => ({ goalId: randomUUID() })],
      ['a foreign', async () => ({ goalId: (await seeded()).goalId })],
    ])('wins over %s Goal', async (_what, overrides) => {
      const user = await seeded();
      await insertWeek(user.workspaceId, PAST_MONDAY, true);

      const response = await post(user.token, bodyOf(user, await overrides()));

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: 'week_finalized' });
    });

    it('wins over an archived Goal', async () => {
      const user = await seeded({ goalArchived: true });
      await insertWeek(user.workspaceId, PAST_MONDAY, true);

      const response = await post(user.token, bodyOf(user));

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: 'week_finalized' });
    });

    it('does not refuse an open neighbouring week', async () => {
      const user = await seeded();
      await insertWeek(user.workspaceId, '2026-03-02', true);

      const response = await post(user.token, bodyOf(user));

      expect(response.status).toBe(201);
    });
  });

  describe('the Goal (AC-6)', () => {
    it('answers 409 project_archived for an archived Project', async () => {
      const user = await seeded({ projectArchived: true });

      const response = await post(user.token, bodyOf(user));

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: 'project_archived' });
      expect(await rowsOf(user)).toEqual([]);
    });

    it('answers 409 goal_archived for an archived Goal', async () => {
      const user = await seeded({ goalArchived: true });

      const response = await post(user.token, bodyOf(user));

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: 'goal_archived' });
      expect(await rowsOf(user)).toEqual([]);
    });

    it('answers project_archived when the Project and the Goal are both archived', async () => {
      const user = await seeded({ projectArchived: true, goalArchived: true });

      const response = await post(user.token, bodyOf(user));

      expect(response.body).toEqual({ code: 'project_archived' });
    });

    it('answers 409 goal_completed for a Goal that was Active on the date', async () => {
      const user = await seeded({
        goalStatus: 'completed',
        goalCreatedAt: new Date('2026-03-01T00:00:00Z'),
      });
      await insertGoalTransition({
        goalId: user.goalId,
        workspaceId: user.workspaceId,
        kind: 'completed',
        occurredAt: new Date('2026-03-12T00:00:00Z'),
      });

      const response = await post(user.token, bodyOf(user));

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: 'goal_completed' });
      expect(await rowsOf(user)).toEqual([]);
    });

    it('answers 422 goal_not_active_on_date for a date inside an archived span of an Active Goal', async () => {
      const user = await seeded({
        goalCreatedAt: new Date('2026-03-01T00:00:00Z'),
      });
      await insertGoalTransition({
        goalId: user.goalId,
        workspaceId: user.workspaceId,
        kind: 'archived',
        occurredAt: new Date('2026-03-05T00:00:00Z'),
      });
      await insertGoalTransition({
        goalId: user.goalId,
        workspaceId: user.workspaceId,
        kind: 'restored',
        occurredAt: new Date('2026-03-15T00:00:00Z'),
      });

      const response = await post(user.token, bodyOf(user));

      expect(response.status).toBe(422);
      expect(response.body).toEqual({ code: 'goal_not_active_on_date' });
      expect(await rowsOf(user)).toEqual([]);
    });

    it('answers 404 goal_not_found for an unknown Goal', async () => {
      const user = await seeded();

      const response = await post(
        user.token,
        bodyOf(user, { goalId: randomUUID() }),
      );

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ code: 'goal_not_found' });
      expect(await rowsOf(user)).toEqual([]);
    });

    it("answers 403 forbidden for another Workspace's Goal and stores nothing (ADR-011)", async () => {
      const user = await seeded();
      const owner = await seeded();

      const response = await post(
        user.token,
        bodyOf(user, { goalId: owner.goalId }),
      );

      expect(response.status).toBe(403);
      expect(response.body).toEqual({ code: 'forbidden' });
      expect(await rowsOf(user)).toEqual([]);
      expect(await rowsOf(owner)).toEqual([]);
    });

    it.each([
      ['no Authorization header', undefined],
      ['a garbage bearer token', 'not-a-jwt'],
    ])(
      'answers 401 session_invalid with %s and stores nothing',
      async (_n, token) => {
        const user = await seeded();

        const response = await post(token, bodyOf(user));

        expect(response.status).toBe(401);
        expect(response.body).toEqual({ code: 'session_invalid' });
        expect(await rowsOf(user)).toEqual([]);
      },
    );
  });
});
