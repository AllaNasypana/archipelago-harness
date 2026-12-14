import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import {
  contributionRowsOf,
  insertContribution,
} from './support/contribution-fixtures.js';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import { insertGoal, insertGoalTransition } from './support/goal-fixtures.js';
import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from './support/identity-fixtures.js';
import { captureLogs, type LogCapture } from './support/log-capture.js';
import { insertProject } from './support/project-fixtures.js';
import { insertWeek } from './support/week-fixtures.js';
import { weekCaller } from './support/week-e2e.js';

const CONTRIBUTIONS = '/api/v1/contributions';
const REVISION = '/api/v1/workspace/revision';
// 2026-03-18 is a Wednesday; the week starts on Monday 2026-03-16.
const START = new Date('2026-03-18T12:00:00.000Z');
const STORED_DATE = '2026-03-10';
const STORED_MONDAY = '2026-03-09';
const OTHER_DATE = '2026-03-03';
const OTHER_MONDAY = '2026-03-02';
const FUTURE = '2026-03-19';

describe('PATCH /api/v1/contributions/:id (e2e, US-04-07-api)', () => {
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

  /** A signed-in user (UTC) with a Project, a Goal and one stored Contribution on 2026-03-10. */
  async function seeded(
    options: {
      projectArchived?: boolean;
      goalArchived?: boolean;
      goalStatus?: 'active' | 'completed';
      goalCreatedAt?: Date;
    } = {},
  ) {
    const user = await weekCaller(app);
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
    const id = await insertContribution({
      workspaceId: user.workspaceId,
      goalId,
      date: STORED_DATE,
      durationMinutes: 15,
      note: 'First',
    });
    return { ...user, projectId, goalId, contributionId: id };
  }
  type Seeded = Awaited<ReturnType<typeof seeded>>;

  /** The Goal was created 2026-03-01 and Completed 2026-03-12. */
  async function completedSeeded(options: Parameters<typeof seeded>[0] = {}) {
    const user = await seeded({
      goalStatus: 'completed',
      goalCreatedAt: new Date('2026-03-01T00:00:00Z'),
      ...options,
    });
    await insertGoalTransition({
      goalId: user.goalId,
      workspaceId: user.workspaceId,
      kind: 'completed',
      occurredAt: new Date('2026-03-12T00:00:00Z'),
    });
    return user;
  }

  const revisionOf = async (user: Seeded): Promise<string> => {
    const response = await request(app.getHttpServer())
      .get(REVISION)
      .set('Authorization', `Bearer ${user.token}`);
    return (response.body as { revision: string }).revision;
  };

  const patch = (token: string | undefined, id: string, body: unknown) => {
    const call = request(app.getHttpServer()).patch(`${CONTRIBUTIONS}/${id}`);
    return (token ? call.set('Authorization', `Bearer ${token}`) : call).send(
      body as object,
    );
  };

  const editBody = (overrides: object = {}) => ({
    date: OTHER_DATE,
    durationMinutes: 90,
    note: 'Edited',
    version: 1,
    ...overrides,
  });

  const rowsOf = (user: Seeded) => contributionRowsOf(user.workspaceId);

  const finalize = (user: Seeded, monday: string) =>
    insertWeek(user.workspaceId, monday, true);

  describe('edit (AC-1)', () => {
    it('answers 200 with exactly the seven fields, version + 1, unchanged id, goalId and projectId, and stores the row', async () => {
      const user = await seeded();
      const [before] = await rowsOf(user);

      const response = await patch(user.token, user.contributionId, editBody());

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        id: user.contributionId,
        goalId: user.goalId,
        projectId: user.projectId,
        date: OTHER_DATE,
        durationMinutes: 90,
        note: 'Edited',
        version: 2,
      });
      expect(response.body).not.toHaveProperty('requestId');
      expect(response.body).not.toHaveProperty('workspaceId');
      expect(await rowsOf(user)).toEqual([
        {
          ...before,
          date: OTHER_DATE,
          duration_minutes: 90,
          note: 'Edited',
          version: 2,
        },
      ]);
    });

    it('writes unchanged values too, with version + 1', async () => {
      const user = await seeded();

      const response = await patch(
        user.token,
        user.contributionId,
        editBody({ date: STORED_DATE, durationMinutes: 15, note: 'First' }),
      );

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        date: STORED_DATE,
        durationMinutes: 15,
        note: 'First',
        version: 2,
      });
    });

    it('answers 409 goal_completed for a Completed Goal, a Note-only edit included, and changes nothing (AC-1, D-05-16)', async () => {
      const user = await completedSeeded();
      const before = await rowsOf(user);
      const revision = await revisionOf(user);

      const noteOnly = await patch(user.token, user.contributionId, {
        date: STORED_DATE,
        durationMinutes: 15,
        note: 'Changed note',
        version: 1,
      });
      const full = await patch(user.token, user.contributionId, editBody());

      expect(noteOnly.status).toBe(409);
      expect(noteOnly.body).toEqual({ code: 'goal_completed' });
      expect(full.status).toBe(409);
      expect(full.body).toEqual({ code: 'goal_completed' });
      expect(await rowsOf(user)).toEqual(before);
      expect(await revisionOf(user)).toBe(revision);
    });

    it.each([
      ['goalId', () => randomUUID()],
      ['requestId', () => randomUUID()],
    ])(
      'answers 400 validation_failed naming %s: the Goal cannot change, and the row stays',
      async (field, value) => {
        const user = await seeded();
        const before = await rowsOf(user);

        const response = await patch(
          user.token,
          user.contributionId,
          editBody({ [field]: value() }),
        );

        expect(response.status).toBe(400);
        expect(response.body.code).toBe('validation_failed');
        expect(Object.keys(response.body.fieldErrors)).toContain(field);
        expect(await rowsOf(user)).toEqual(before);
      },
    );
  });

  describe('weeks (AC-2)', () => {
    it('moves a Contribution between two open weeks', async () => {
      const user = await seeded();
      await insertWeek(user.workspaceId, STORED_MONDAY);
      await insertWeek(user.workspaceId, OTHER_MONDAY);

      const response = await patch(user.token, user.contributionId, editBody());

      expect(response.status).toBe(200);
      expect((await rowsOf(user))[0]!.date).toBe(OTHER_DATE);
    });

    it.each([
      ['the week of the stored date', STORED_MONDAY, editBody()],
      ['the week of the new date', OTHER_MONDAY, editBody()],
      [
        'the week of both (the same week)',
        STORED_MONDAY,
        editBody({ date: '2026-03-11' }),
      ],
    ])(
      'answers 409 week_finalized without fieldErrors and leaves the row unchanged when %s is finalized',
      async (_what, monday, body) => {
        const user = await seeded();
        await finalize(user, monday);
        const before = await rowsOf(user);

        const response = await patch(user.token, user.contributionId, body);

        expect(response.status).toBe(409);
        expect(response.body).toEqual({ code: 'week_finalized' });
        expect(await rowsOf(user)).toEqual(before);
      },
    );
  });

  describe('dates and fields (AC-3)', () => {
    it('answers 422 date_in_future for a date after today and leaves the row unchanged', async () => {
      const user = await seeded();
      const before = await rowsOf(user);

      const response = await patch(
        user.token,
        user.contributionId,
        editBody({ date: FUTURE }),
      );

      expect(response.status).toBe(422);
      expect(response.body).toEqual({ code: 'date_in_future' });
      expect(await rowsOf(user)).toEqual(before);
    });

    it('accepts today itself', async () => {
      const user = await seeded();

      const response = await patch(
        user.token,
        user.contributionId,
        editBody({ date: '2026-03-18' }),
      );

      expect(response.status).toBe(200);
    });

    it('answers 422 goal_not_active_on_date for a date inside an archived span of the Goal', async () => {
      const user = await seeded({
        goalCreatedAt: new Date('2026-03-01T00:00:00Z'),
      });
      await insertGoalTransition({
        goalId: user.goalId,
        workspaceId: user.workspaceId,
        kind: 'archived',
        occurredAt: new Date('2026-03-01T12:00:00Z'),
      });
      await insertGoalTransition({
        goalId: user.goalId,
        workspaceId: user.workspaceId,
        kind: 'restored',
        occurredAt: new Date('2026-03-15T00:00:00Z'),
      });
      const before = await rowsOf(user);

      const response = await patch(
        user.token,
        user.contributionId,
        editBody({ date: '2026-03-05' }),
      );

      expect(response.status).toBe(422);
      expect(response.body).toEqual({ code: 'goal_not_active_on_date' });
      expect(await rowsOf(user)).toEqual(before);
    });

    it('accepts a date before the day the Goal was created (no lower bound)', async () => {
      const user = await seeded({
        goalCreatedAt: new Date('2026-03-15T00:00:00Z'),
      });

      const response = await patch(
        user.token,
        user.contributionId,
        editBody({ date: '2026-03-02' }),
      );

      expect(response.status).toBe(200);
      expect((await rowsOf(user))[0]!.date).toBe('2026-03-02');
    });

    const cases: [string, string, () => object][] = [
      ['durationMinutes', '0', () => ({ durationMinutes: 0 })],
      ['durationMinutes', '1441', () => ({ durationMinutes: 1441 })],
      ['durationMinutes', '1.5', () => ({ durationMinutes: 1.5 })],
      ['durationMinutes', 'missing', () => ({ durationMinutes: undefined })],
      [
        'note',
        '501 units after trim',
        () => ({ note: ` ${'a'.repeat(501)} ` }),
      ],
      ['note', 'a NUL character', () => ({ note: 'a\u0000b' })],
      ['date', 'missing', () => ({ date: undefined })],
      ['date', 'not a real date', () => ({ date: '2026-02-30' })],
      ['date', 'compact', () => ({ date: '20260310' })],
      ['version', 'missing', () => ({ version: undefined })],
      ['version', '0', () => ({ version: 0 })],
      ['version', '1.5', () => ({ version: 1.5 })],
      ['version', '2147483648', () => ({ version: 2147483648 })],
    ];

    it.each(cases)(
      'answers 400 validation_failed naming %s when it is %s, and changes nothing',
      async (field, _what, overrides) => {
        const user = await seeded();
        const before = await rowsOf(user);

        const response = await patch(
          user.token,
          user.contributionId,
          editBody(overrides()),
        );

        expect(response.status).toBe(400);
        expect(response.body.code).toBe('validation_failed');
        expect(Object.keys(response.body.fieldErrors)).toContain(field);
        expect(await rowsOf(user)).toEqual(before);
      },
    );

    it('answers 400 validation_failed naming id for a non-UUID :id', async () => {
      const user = await seeded();

      const response = await patch(user.token, 'not-a-uuid', editBody());

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('validation_failed');
      expect(Object.keys(response.body.fieldErrors)).toEqual(['id']);
    });

    it('stores the note trimmed at the ends only', async () => {
      const user = await seeded();

      const response = await patch(
        user.token,
        user.contributionId,
        editBody({ note: ' \t Long  run\n ' }),
      );

      expect(response.status).toBe(200);
      expect(response.body.note).toBe('Long  run');
      expect((await rowsOf(user))[0]!.note).toBe('Long  run');
    });

    it.each([[''], ['   '], [null], [undefined]])(
      'stores the note %j as null (D-04-22)',
      async (note) => {
        const user = await seeded();

        const response = await patch(
          user.token,
          user.contributionId,
          editBody({ note }),
        );

        expect(response.status).toBe(200);
        expect(response.body.note).toBeNull();
        expect((await rowsOf(user))[0]!.note).toBeNull();
      },
    );

    it.each([1, 1440])('accepts the duration %i', async (durationMinutes) => {
      const user = await seeded();

      const response = await patch(
        user.token,
        user.contributionId,
        editBody({ durationMinutes }),
      );

      expect(response.status).toBe(200);
      expect(response.body.durationMinutes).toBe(durationMinutes);
    });
  });

  describe('concurrency and state (AC-4)', () => {
    it('answers 409 stale_write without fieldErrors for an older version and changes nothing', async () => {
      const user = await seeded();
      await db().query(
        'UPDATE app.contributions SET version = version + 1 WHERE id = $1',
        [user.contributionId],
      );
      const before = await rowsOf(user);

      const response = await patch(
        user.token,
        user.contributionId,
        editBody({ version: 1 }),
      );

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: 'stale_write' });
      expect(await rowsOf(user)).toEqual(before);
    });

    it('answers 409 stale_write for a repeat of an applied edit', async () => {
      const user = await seeded();
      const first = await patch(user.token, user.contributionId, editBody());
      const after = await rowsOf(user);

      const repeat = await patch(user.token, user.contributionId, editBody());

      expect(first.status).toBe(200);
      expect(repeat.status).toBe(409);
      expect(repeat.body).toEqual({ code: 'stale_write' });
      expect(await rowsOf(user)).toEqual(after);
      expect(after[0]!.version).toBe(2);
    });

    it('answers 409 project_archived for an archived Project', async () => {
      const user = await seeded({ projectArchived: true });

      const response = await patch(user.token, user.contributionId, editBody());

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: 'project_archived' });
    });

    it('answers 409 goal_archived for an archived Goal', async () => {
      const user = await seeded({ goalArchived: true });
      const before = await rowsOf(user);

      const response = await patch(user.token, user.contributionId, editBody());

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: 'goal_archived' });
      expect(await rowsOf(user)).toEqual(before);
    });

    it('keeps a finalized week locked after its archived Goal is restored (CON-AC-28)', async () => {
      const user = await seeded();
      await finalize(user, STORED_MONDAY);
      await db().query(
        'UPDATE app.goals SET archived_at = now(), version = version + 1 WHERE id = $1',
        [user.goalId],
      );
      await db().query(
        'UPDATE app.goals SET archived_at = NULL, version = version + 1 WHERE id = $1',
        [user.goalId],
      );

      const response = await patch(
        user.token,
        user.contributionId,
        editBody({ date: STORED_DATE }),
      );

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: 'week_finalized' });
    });
  });

  describe('Workspace scoping and session (AC-5)', () => {
    it('answers 403 forbidden with no detail and one warn log (userId, contribution, id), leaving the row unchanged (ADR-011)', async () => {
      const user = await seeded();
      const owner = await seeded();
      const before = await rowsOf(owner);
      logs = captureLogs();
      logs.clear();

      const response = await patch(
        user.token,
        owner.contributionId,
        editBody(),
      );

      expect(response.status).toBe(403);
      expect(response.body).toEqual({ code: 'forbidden' });
      expect(logs.entries()).toHaveLength(1);
      expect(logs.entries()[0]).toMatchObject({
        level: 'warn',
        userId: user.id,
        resourceType: 'contribution',
        resourceId: owner.contributionId,
      });
      expect(await rowsOf(owner)).toEqual(before);
    });

    it('answers 404 contribution_not_found for an unknown ID', async () => {
      const user = await seeded();

      const response = await patch(user.token, randomUUID(), editBody());

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ code: 'contribution_not_found' });
    });

    it.each([
      ['no Authorization header', undefined],
      ['a garbage bearer token', 'not-a-jwt'],
    ])(
      'answers 401 session_invalid with %s and changes nothing',
      async (_n, token) => {
        const user = await seeded();
        const before = await rowsOf(user);

        const response = await patch(token, user.contributionId, editBody());

        expect(response.status).toBe(401);
        expect(response.body).toEqual({ code: 'session_invalid' });
        expect(await rowsOf(user)).toEqual(before);
      },
    );
  });

  describe('precedence of refusals (D-04-30)', () => {
    it('400 validation_failed wins over an unknown ID', async () => {
      const user = await seeded();

      const response = await patch(
        user.token,
        randomUUID(),
        editBody({ durationMinutes: 0 }),
      );

      expect(response.status).toBe(400);
    });

    it.each([
      ['an unknown ID', 404, 'contribution_not_found'],
      ['another Workspace', 403, 'forbidden'],
    ])('%s wins over date_in_future', async (_what, status, code) => {
      const user = await seeded();
      const owner = await seeded();
      const id = status === 404 ? randomUUID() : owner.contributionId;

      const response = await patch(user.token, id, editBody({ date: FUTURE }));

      expect(response.status).toBe(status);
      expect(response.body).toEqual({ code });
    });

    it('date_in_future wins over week_finalized', async () => {
      const user = await seeded();
      await finalize(user, STORED_MONDAY);

      const response = await patch(
        user.token,
        user.contributionId,
        editBody({ date: FUTURE }),
      );

      expect(response.body).toEqual({ code: 'date_in_future' });
    });

    it('week_finalized wins over project_archived', async () => {
      const user = await seeded({ projectArchived: true });
      await finalize(user, STORED_MONDAY);

      const response = await patch(user.token, user.contributionId, editBody());

      expect(response.body).toEqual({ code: 'week_finalized' });
    });

    it('project_archived wins over goal_archived', async () => {
      const user = await seeded({ projectArchived: true, goalArchived: true });

      const response = await patch(user.token, user.contributionId, editBody());

      expect(response.body).toEqual({ code: 'project_archived' });
    });

    it('goal_archived wins over goal_not_active_on_date', async () => {
      const user = await seeded({
        goalArchived: true,
        goalCreatedAt: new Date('2026-03-01T00:00:00Z'),
      });
      await insertGoalTransition({
        goalId: user.goalId,
        workspaceId: user.workspaceId,
        kind: 'archived',
        occurredAt: new Date('2026-03-05T00:00:00Z'),
      });

      const response = await patch(
        user.token,
        user.contributionId,
        editBody({ date: '2026-03-10' }),
      );

      expect(response.body).toEqual({ code: 'goal_archived' });
    });

    it('goal_not_active_on_date wins over stale_write', async () => {
      const user = await seeded({
        goalCreatedAt: new Date('2026-03-01T00:00:00Z'),
      });
      await insertGoalTransition({
        goalId: user.goalId,
        workspaceId: user.workspaceId,
        kind: 'archived',
        occurredAt: new Date('2026-03-01T12:00:00Z'),
      });
      await insertGoalTransition({
        goalId: user.goalId,
        workspaceId: user.workspaceId,
        kind: 'restored',
        occurredAt: new Date('2026-03-15T00:00:00Z'),
      });

      const response = await patch(
        user.token,
        user.contributionId,
        editBody({ date: '2026-03-05', version: 9 }),
      );

      expect(response.body).toEqual({ code: 'goal_not_active_on_date' });
    });
    describe('on a Completed Goal (D-05-26, AC-3)', () => {
      it('date_in_future wins over goal_completed', async () => {
        const user = await completedSeeded();

        const response = await patch(
          user.token,
          user.contributionId,
          editBody({ date: FUTURE }),
        );

        expect(response.body).toEqual({ code: 'date_in_future' });
      });

      it('week_finalized of the stored week wins over goal_completed', async () => {
        const user = await completedSeeded();
        await finalize(user, STORED_MONDAY);

        const response = await patch(
          user.token,
          user.contributionId,
          editBody(),
        );

        expect(response.body).toEqual({ code: 'week_finalized' });
      });

      it('week_finalized of the destination week wins over goal_completed', async () => {
        const user = await completedSeeded();
        await finalize(user, OTHER_MONDAY);

        const response = await patch(
          user.token,
          user.contributionId,
          editBody(),
        );

        expect(response.body).toEqual({ code: 'week_finalized' });
      });

      it('project_archived wins over goal_completed', async () => {
        const user = await completedSeeded({ projectArchived: true });

        const response = await patch(
          user.token,
          user.contributionId,
          editBody(),
        );

        expect(response.body).toEqual({ code: 'project_archived' });
      });

      it('goal_archived wins over goal_completed', async () => {
        const user = await completedSeeded({ goalArchived: true });

        const response = await patch(
          user.token,
          user.contributionId,
          editBody(),
        );

        expect(response.body).toEqual({ code: 'goal_archived' });
      });

      it('goal_completed wins over goal_not_active_on_date', async () => {
        const user = await completedSeeded();
        await insertGoalTransition({
          goalId: user.goalId,
          workspaceId: user.workspaceId,
          kind: 'archived',
          occurredAt: new Date('2026-03-01T12:00:00Z'),
        });
        await insertGoalTransition({
          goalId: user.goalId,
          workspaceId: user.workspaceId,
          kind: 'restored',
          occurredAt: new Date('2026-03-11T00:00:00Z'),
        });

        const response = await patch(
          user.token,
          user.contributionId,
          editBody({ date: '2026-03-05' }),
        );

        expect(response.body).toEqual({ code: 'goal_completed' });
      });

      it('goal_completed wins over stale_write', async () => {
        const user = await completedSeeded();
        const before = await rowsOf(user);

        const response = await patch(
          user.token,
          user.contributionId,
          editBody({ version: 9 }),
        );

        expect(response.body).toEqual({ code: 'goal_completed' });
        expect(await rowsOf(user)).toEqual(before);
      });

      it('answers 403 forbidden, never goal_completed, for a foreign Contribution (NFR-002)', async () => {
        const user = await seeded();
        const owner = await completedSeeded();
        const before = await rowsOf(owner);

        const response = await patch(
          user.token,
          owner.contributionId,
          editBody(),
        );

        expect(response.status).toBe(403);
        expect(response.body).toEqual({ code: 'forbidden' });
        expect(await rowsOf(owner)).toEqual(before);
      });
    });
  });
});
