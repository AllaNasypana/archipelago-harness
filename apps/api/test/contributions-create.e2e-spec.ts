import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { contributionRowsOf } from './support/contribution-fixtures.js';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import { insertGoal, insertGoalTransition } from './support/goal-fixtures.js';
import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from './support/identity-fixtures.js';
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
  describe('a repeat of the same requestId (US-04-16-api)', () => {
    const STORED_FIELDS = (
      user: WeekCaller & { goalId: string; projectId: string },
    ) => ({
      id: expect.any(String),
      goalId: user.goalId,
      projectId: user.projectId,
      date: PAST,
      durationMinutes: 60,
      note: 'First',
      version: 1,
    });

    it('AC-1: answers 200 with the same body and keeps one row, with the current version and no requestId', async () => {
      const user = await seeded();
      const body = bodyOf(user, { note: 'First' });

      const first = await post(user.token, body);
      await db().query(
        'UPDATE app.contributions SET version = version + 1 WHERE id = $1',
        [first.body.id],
      );
      const repeat = await post(user.token, body);

      expect(first.status).toBe(201);
      expect(repeat.status).toBe(200);
      expect(repeat.body).toEqual({
        ...STORED_FIELDS(user),
        id: first.body.id,
        version: 2,
      });
      expect(repeat.body).not.toHaveProperty('requestId');
      expect(await rowsOf(user)).toHaveLength(1);
    });

    it('AC-1: two simultaneous first requests give one 201, one 200, one row and no 500', async () => {
      const user = await seeded();
      const body = bodyOf(user);

      const responses = await Promise.all([
        post(user.token, body),
        post(user.token, body),
      ]);

      expect(
        responses.map((response) => response.status).sort((a, b) => a - b),
      ).toEqual([200, 201]);
      expect(responses[0]!.body.id).toBe(responses[1]!.body.id);
      expect(await rowsOf(user)).toHaveLength(1);
    });

    it('AC-2: other values or another Goal with the same requestId return the stored row unchanged', async () => {
      const user = await seeded();
      const secondGoal = await insertGoal({
        workspaceId: user.workspaceId,
        projectId: user.projectId,
        name: 'Swim',
        nameKey: 'swim',
        priority: 2,
      });
      const body = bodyOf(user, { note: 'First' });
      const first = await post(user.token, body);

      const repeat = await post(user.token, {
        ...body,
        date: TODAY,
        durationMinutes: 5,
        note: 'Other',
        goalId: secondGoal,
      });

      expect(repeat.status).toBe(200);
      expect(repeat.body).toEqual(first.body);
      expect(await rowsOf(user)).toEqual([
        expect.objectContaining({
          id: first.body.id,
          goal_id: user.goalId,
          date: PAST,
          duration_minutes: 60,
          note: 'First',
          version: 1,
        }),
      ]);
    });

    it('AC-2: another requestId with the same values is 201 and a second row', async () => {
      const user = await seeded();
      const body = bodyOf(user);
      await post(user.token, body);

      const second = await post(user.token, {
        ...body,
        requestId: randomUUID(),
      });

      expect(second.status).toBe(201);
      expect(await rowsOf(user)).toHaveLength(2);
    });

    it('AC-3: the same requestId in another Workspace is its own 201 and does not touch the first row', async () => {
      const mine = await seeded();
      const theirs = await seeded();
      const requestId = randomUUID();
      const first = await post(mine.token, bodyOf(mine, { requestId }));

      const other = await post(theirs.token, bodyOf(theirs, { requestId }));

      expect(other.status).toBe(201);
      expect(other.body.id).not.toBe(first.body.id);
      expect(other.body.goalId).toBe(theirs.goalId);
      expect(await rowsOf(mine)).toHaveLength(1);
      expect(await rowsOf(theirs)).toHaveLength(1);
      expect((await rowsOf(mine))[0]!.id).toBe(first.body.id);
    });

    describe('AC-4: a repeat is not refused where Create would refuse', () => {
      const repeatAfter = async (
        change: (
          user: WeekCaller & { goalId: string; projectId: string },
        ) => Promise<void>,
        override: (user: { goalId: string }) => object = () => ({}),
      ) => {
        const user = await seeded();
        const body = bodyOf(user);
        const first = await post(user.token, body);
        expect(first.status).toBe(201);
        await change(user);
        const repeat = await post(user.token, { ...body, ...override(user) });
        expect(repeat.status).toBe(200);
        expect(repeat.body).toEqual(first.body);
        expect(await rowsOf(user)).toHaveLength(1);
      };

      it('after its week was finalized', () =>
        repeatAfter(async (user) => {
          await db().query(
            `INSERT INTO app.weeks (workspace_id, week_start, finalized_at)
             VALUES ($1, $2::date, now())
             ON CONFLICT (workspace_id, week_start) DO UPDATE SET finalized_at = now()`,
            [user.workspaceId, PAST_MONDAY],
          );
        }));

      it('after its Goal was archived', () =>
        repeatAfter(async (user) => {
          await db().query(
            'UPDATE app.goals SET archived_at = now(), version = version + 1 WHERE id = $1',
            [user.goalId],
          );
        }));

      it('after its Goal was Completed', () =>
        repeatAfter(async (user) => {
          await db().query(
            "UPDATE app.goals SET status = 'completed', progress = 100, version = version + 1 WHERE id = $1",
            [user.goalId],
          );
        }));

      it('after its Project was archived', () =>
        repeatAfter(async (user) => {
          await db().query(
            'UPDATE app.projects SET archived_at = now(), version = version + 1 WHERE id = $1',
            [user.projectId],
          );
        }));

      it('with a date in the future', () =>
        repeatAfter(
          async () => undefined,
          () => ({ date: '2026-03-19' }),
        ));

      it('with an unknown goalId', () =>
        repeatAfter(
          async () => undefined,
          () => ({ goalId: randomUUID() }),
        ));

      it('with a goalId of another Workspace', async () => {
        const owner = await seeded();
        await repeatAfter(
          async () => undefined,
          () => ({ goalId: owner.goalId }),
        );
      });

      it('creates no app.weeks row and takes no lock for the repeat', async () => {
        const user = await seeded();
        const body = bodyOf(user);
        await post(user.token, body);
        await db().query('DELETE FROM app.weeks WHERE workspace_id = $1', [
          user.workspaceId,
        ]);

        const repeat = await post(user.token, body);

        expect(repeat.status).toBe(200);
        expect(await weekRowsOf(user.workspaceId)).toEqual([]);
      });

      it('still answers 400 validation_failed for an invalid body of a known requestId', async () => {
        const user = await seeded();
        const body = bodyOf(user);
        await post(user.token, body);

        const response = await post(user.token, {
          ...body,
          durationMinutes: 0,
        });

        expect(response.status).toBe(400);
        expect(response.body.code).toBe('validation_failed');
      });

      it('still answers 401 without a session', async () => {
        const user = await seeded();
        const body = bodyOf(user);
        await post(user.token, body);

        const response = await post(undefined, body);

        expect(response.status).toBe(401);
      });
    });
  });
});
