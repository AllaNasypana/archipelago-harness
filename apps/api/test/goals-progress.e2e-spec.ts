import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import {
  goalRowsOf,
  insertGoal,
  progressEventsOf,
} from './support/goal-fixtures.js';
import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from './support/identity-fixtures.js';
import {
  createUserWithWorkspace,
  insertProject,
} from './support/project-fixtures.js';
import { uniqueClientIp } from './support/throttle-fixtures.js';
import { insertWeek, weekRowsOf } from './support/week-fixtures.js';

const GOALS = '/api/v1/goals';
const START = new Date('2026-01-07T09:30:00.123Z');
// The Monday of START in a UTC Workspace, and the one before it.
const MONDAY = '2026-01-05';
const EARLIER_MONDAY = '2025-12-29';

describe('PATCH /api/v1/goals/:id/progress (e2e, US-05-02-api)', () => {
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

  async function caller() {
    const user = await createUserWithWorkspace();
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/sign-in')
      .set('X-Client-Ip', uniqueClientIp())
      .send({ email: user.email, password: 'pw' });
    expect(response.status).toBe(200);
    const projectId = await insertProject({
      workspaceId: user.workspaceId,
      name: 'Health',
      nameKey: 'health',
      priority: 1,
    });
    return { ...user, projectId, token: response.body.accessToken as string };
  }

  const patch = (token: string | undefined, id: string, body: unknown) => {
    const call = request(app.getHttpServer()).patch(`${GOALS}/${id}/progress`);
    return (token ? call.set('Authorization', `Bearer ${token}`) : call).send(
      body as object,
    );
  };

  const seed = (
    user: { workspaceId: string; projectId: string },
    options: Partial<Parameters<typeof insertGoal>[0]> = {},
  ) =>
    insertGoal({
      workspaceId: user.workspaceId,
      projectId: user.projectId,
      name: 'Run',
      nameKey: 'run',
      priority: 2,
      progress: 40,
      ...options,
    });

  describe('save (AC-1)', () => {
    it.each([
      ['40 to 60 without a Note', 40, { progress: 60 }, 60, null, 'active'],
      ['60 to 40, a decrease', 60, { progress: 40 }, 40, null, 'active'],
      ['99 to 100 keeps it Active', 99, { progress: 100 }, 100, null, 'active'],
      ['100 to 30, leaving 100', 100, { progress: 30 }, 30, null, 'active'],
      [
        'a Note trimmed at the ends',
        40,
        { progress: 60, note: ' x ' },
        60,
        'x',
        'active',
      ],
      [
        'a blank Note stored as NULL',
        40,
        { progress: 60, note: '   ' },
        60,
        null,
        'active',
      ],
      [
        'a Note with an inner line break kept',
        40,
        { progress: 60, note: 'a\nb' },
        60,
        'a\nb',
        'active',
      ],
    ])(
      'answers 200 with the Goal details and appends one Event: %s',
      async (_name, stored, body, progress, note, status) => {
        const user = await caller();
        const id = await seed(user, { progress: stored });
        const [before] = await goalRowsOf(user.projectId);

        const response = await patch(user.token, id, { ...body, version: 1 });

        expect(response.status).toBe(200);
        expect(response.body).toEqual({
          id,
          projectId: user.projectId,
          name: 'Run',
          description: null,
          priority: 'P2',
          status,
          archived: false,
          archivedWithProject: false,
          progress,
          deadline: null,
          version: 2,
          createdAt: before!.created_at.toISOString(),
          project: { id: user.projectId, name: 'Health', archived: false },
        });
        expect(await progressEventsOf(id)).toEqual([
          {
            previous_progress: stored,
            new_progress: progress,
            note,
            occurred_at: START,
            workspace_id: user.workspaceId,
          },
        ]);
        const [after] = await goalRowsOf(user.projectId);
        expect(after).toMatchObject({ progress, version: 2, status });
      },
    );

    it('keeps the Goal Active at 100 and does not put the Event in the answer (AC-1, BR-010)', async () => {
      const user = await caller();
      const id = await seed(user, { progress: 99 });

      const response = await patch(user.token, id, {
        progress: 100,
        version: 1,
      });

      expect(response.body).toMatchObject({ progress: 100, status: 'active' });
      expect(JSON.stringify(response.body)).not.toMatch(
        /event|previous|occurred/i,
      );
    });

    it('stamps the Event with the server clock at the time of the request (AC-1)', async () => {
      const later = new Date('2026-01-09T18:45:30.456Z');
      clock.set(later);
      const user = await caller();
      const id = await seed(user);

      await patch(user.token, id, { progress: 61, version: 1 });

      expect((await progressEventsOf(id))[0]!.occurred_at).toEqual(later);
    });

    it('appends a second Event for the next save and leaves the first unchanged (AC-3)', async () => {
      const user = await caller();
      const id = await seed(user);
      await patch(user.token, id, { progress: 60, version: 1 });
      const [first] = await progressEventsOf(id);

      const response = await patch(user.token, id, {
        progress: 20,
        note: 'Setback',
        version: 2,
      });

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ progress: 20, version: 3 });
      const events = await progressEventsOf(id);
      expect(events).toHaveLength(2);
      expect(events[0]).toEqual(first);
      expect(events[1]).toMatchObject({
        previous_progress: 60,
        new_progress: 20,
        note: 'Setback',
      });
    });
  });

  describe('validation (AC-2)', () => {
    it.each([
      ['progress 101', { progress: 101, version: 1 }, 'progress', 'max'],
      ['progress -1', { progress: -1, version: 1 }, 'progress', 'min'],
      ['progress 0.5', { progress: 0.5, version: 1 }, 'progress', 'is_int'],
      ['progress "50"', { progress: '50', version: 1 }, 'progress', 'is_int'],
      ['progress null', { progress: null, version: 1 }, 'progress', 'is_int'],
      ['progress absent', { version: 1 }, 'progress', 'is_int'],
      [
        'a Note of 501 units',
        { progress: 60, note: 'a'.repeat(501), version: 1 },
        'note',
        'max_length',
      ],
      [
        'a Note with a control character',
        { progress: 60, note: 'a\u0000b', version: 1 },
        'note',
        'control_characters',
      ],
      [
        'a Note that is not a string',
        { progress: 60, note: 5, version: 1 },
        'note',
        'is_string',
      ],
      ['version absent', { progress: 60 }, 'version', 'is_int'],
      ['version 0', { progress: 60, version: 0 }, 'version', 'min'],
      [
        'an extra timestamp',
        { progress: 60, version: 1, occurredAt: '2026-01-01T00:00:00.000Z' },
        'occurredAt',
        'whitelist_validation',
      ],
    ])(
      'answers 400 validation_failed on %s and changes nothing',
      async (_name, body, field, code) => {
        const user = await caller();
        const id = await seed(user);
        const before = await goalRowsOf(user.projectId);

        const response = await patch(user.token, id, body);

        expect(response.status).toBe(400);
        expect(response.body.code).toBe('validation_failed');
        expect(response.body.fieldErrors[field]).toContain(code);
        expect(await goalRowsOf(user.projectId)).toEqual(before);
        expect(await progressEventsOf(id)).toEqual([]);
        expect(await weekRowsOf(user.workspaceId)).toEqual([]);
      },
    );
  });

  describe('unchanged value (AC-3)', () => {
    it('answers 422 goal_progress_unchanged with the field error and writes nothing, no week row', async () => {
      const user = await caller();
      const id = await seed(user, { progress: 40 });
      const before = await goalRowsOf(user.projectId);

      const response = await patch(user.token, id, {
        progress: 40,
        version: 1,
      });

      expect(response.status).toBe(422);
      expect(response.body).toEqual({
        code: 'goal_progress_unchanged',
        fieldErrors: { progress: ['goal_progress_unchanged'] },
      });
      expect(await goalRowsOf(user.projectId)).toEqual(before);
      expect(await progressEventsOf(id)).toEqual([]);
      expect(await weekRowsOf(user.workspaceId)).toEqual([]);
    });
  });

  describe('stale version (AC-4)', () => {
    it('answers 409 stale_write without fieldErrors for an older version and changes nothing', async () => {
      const user = await caller();
      const id = await seed(user);
      await patch(user.token, id, { progress: 50, version: 1 });
      const before = await goalRowsOf(user.projectId);

      const response = await patch(user.token, id, {
        progress: 70,
        version: 1,
      });

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: 'stale_write' });
      expect(await goalRowsOf(user.projectId)).toEqual(before);
      expect(await progressEventsOf(id)).toHaveLength(1);
    });

    it('answers 409 for the repeat of a successful save, never 422, and keeps one Event', async () => {
      const user = await caller();
      const id = await seed(user);
      const body = { progress: 60, version: 1 };
      expect((await patch(user.token, id, body)).status).toBe(200);

      const repeat = await patch(user.token, id, body);

      expect(repeat.status).toBe(409);
      expect(repeat.body).toEqual({ code: 'stale_write' });
      expect(await progressEventsOf(id)).toHaveLength(1);
    });

    it('answers 409 for a version ahead of the Goal', async () => {
      const user = await caller();
      const id = await seed(user);

      const response = await patch(user.token, id, {
        progress: 60,
        version: 5,
      });

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: 'stale_write' });
      expect(await progressEventsOf(id)).toEqual([]);
    });
  });

  describe('Workspace scoping and session (AC-5)', () => {
    it('answers 403 forbidden for a Goal of another Workspace and writes nothing, no week row', async () => {
      const user = await caller();
      const owner = await caller();
      const id = await seed(owner);
      const before = await goalRowsOf(owner.projectId);

      const response = await patch(user.token, id, {
        progress: 60,
        version: 1,
      });

      expect(response.status).toBe(403);
      expect(response.body).toEqual({ code: 'forbidden' });
      expect(await goalRowsOf(owner.projectId)).toEqual(before);
      expect(await progressEventsOf(id)).toEqual([]);
      expect(await weekRowsOf(owner.workspaceId)).toEqual([]);
      expect(await weekRowsOf(user.workspaceId)).toEqual([]);
    });

    it('answers 403, not a state error, for a foreign Goal with a stale version or the stored value', async () => {
      const user = await caller();
      const owner = await caller();
      const id = await seed(owner);

      for (const body of [
        { progress: 60, version: 9 },
        { progress: 40, version: 1 },
      ]) {
        const response = await patch(user.token, id, body);
        expect(response.status).toBe(403);
      }
    });

    it('answers 404 goal_not_found for an unknown ID and writes no week row', async () => {
      const user = await caller();

      const response = await patch(user.token, randomUUID(), {
        progress: 60,
        version: 1,
      });

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ code: 'goal_not_found' });
      expect(await weekRowsOf(user.workspaceId)).toEqual([]);
    });

    it.each([
      ['no token', undefined],
      ['a garbage token', 'garbage'],
    ])('answers 401 session_invalid with %s', async (_name, token) => {
      const response = await patch(token, randomUUID(), {
        progress: 60,
        version: 1,
      });

      expect(response.status).toBe(401);
      expect(response.body.code).toBe('session_invalid');
    });
  });

  describe('locked Goals and weeks (US-05-03-api)', () => {
    type User = Awaited<ReturnType<typeof caller>>;

    const archiveProjectRow = (user: User) =>
      db().query('UPDATE app.projects SET archived_at = now() WHERE id = $1', [
        user.projectId,
      ]);

    const act = (user: User, path: string) =>
      request(app.getHttpServer())
        .post(`${path}`)
        .set('Authorization', `Bearer ${user.token}`);

    const snapshotOf = async (user: User, id: string) => ({
      goal: await goalRowsOf(user.projectId),
      events: await progressEventsOf(id),
      weeks: await weekRowsOf(user.workspaceId),
    });

    async function expectRefused(
      user: User,
      id: string,
      status: number,
      code: string,
      body: object = { progress: 60, version: 1 },
    ) {
      const before = await snapshotOf(user, id);

      const response = await patch(user.token, id, body);

      expect(response.status).toBe(status);
      expect(response.body).toEqual({ code });
      expect(await snapshotOf(user, id)).toEqual(before);
    }

    it('answers 409 goal_completed for a Completed Goal, any version or value (AC-1)', async () => {
      const user = await caller();
      const id = await seed(user, { status: 'completed', progress: 100 });

      await expectRefused(user, id, 409, 'goal_completed');
      await expectRefused(user, id, 409, 'goal_completed', {
        progress: 100,
        version: 1,
      });
      await expectRefused(user, id, 409, 'goal_completed', {
        progress: 60,
        version: 9,
      });
    });

    it('answers 200 after Reopen with the re-read version, and 409 stale_write with the old one (AC-1)', async () => {
      const user = await caller();
      const id = await seed(user, { status: 'completed', progress: 100 });
      expect((await act(user, `${GOALS}/${id}/reopen`)).status).toBe(200);

      await expectRefused(user, id, 409, 'stale_write', {
        progress: 60,
        version: 1,
      });
      const response = await patch(user.token, id, {
        progress: 60,
        version: 2,
      });

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ progress: 60, version: 3 });
    });

    it('answers 409 goal_archived for an Archived Goal (AC-2)', async () => {
      const user = await caller();
      const id = await seed(user, { archived: true });

      await expectRefused(user, id, 409, 'goal_archived');
    });

    it('answers 409 project_archived for a Goal of an archived Project and leaves the Goal untouched (AC-2)', async () => {
      const user = await caller();
      const id = await seed(user);
      const [before] = await goalRowsOf(user.projectId);
      await archiveProjectRow(user);

      await expectRefused(user, id, 409, 'project_archived');

      expect((await goalRowsOf(user.projectId))[0]).toEqual(before);
    });

    it('answers 409 week_finalized for a finalized week and keeps the seeded week row (AC-3)', async () => {
      const user = await caller();
      const id = await seed(user);
      await insertWeek(user.workspaceId, MONDAY, true);

      await expectRefused(user, id, 409, 'week_finalized');

      expect(await weekRowsOf(user.workspaceId)).toEqual([
        { week_start: MONDAY, finalized: true },
      ]);
    });

    it('answers 200 with only earlier weeks finalized, the Event in the current open week (AC-3)', async () => {
      const user = await caller();
      const id = await seed(user);
      await insertWeek(user.workspaceId, EARLIER_MONDAY, true);

      const response = await patch(user.token, id, {
        progress: 60,
        version: 1,
      });

      expect(response.status).toBe(200);
      expect((await progressEventsOf(id))[0]!.occurred_at).toEqual(START);
      expect(await weekRowsOf(user.workspaceId)).toEqual([
        { week_start: EARLIER_MONDAY, finalized: true },
        { week_start: MONDAY, finalized: false },
      ]);
    });

    type State = {
      week?: boolean;
      project?: boolean;
      goal?: Partial<Parameters<typeof insertGoal>[0]>;
    };

    it.each<[string, string, State]>([
      [
        'a finalized week and an archived Project',
        'week_finalized',
        { week: true, project: true },
      ],
      [
        'an archived Project and an archived Goal',
        'project_archived',
        { project: true, goal: { archived: true } },
      ],
      [
        'an Archived and Completed Goal',
        'goal_archived',
        { goal: { archived: true, status: 'completed' as const } },
      ],
    ])('answers one code for %s: %s (AC-4)', async (_label, code, state) => {
      const user = await caller();
      const id = await seed(user, { progress: 100, ...state.goal });
      if (state.project) await archiveProjectRow(user);
      if (state.week) await insertWeek(user.workspaceId, MONDAY, true);

      await expectRefused(user, id, 409, code, { progress: 60, version: 5 });
    });

    it.each([
      ['a stale version', { progress: 60, version: 7 }],
      ['the stored value', { progress: 100, version: 1 }],
    ])(
      'answers goal_completed, not stale_write or unchanged, for a Completed Goal with %s (AC-4)',
      async (_label, body) => {
        const user = await caller();
        const id = await seed(user, { status: 'completed', progress: 100 });

        await expectRefused(user, id, 409, 'goal_completed', body);
      },
    );

    it('answers 403 and 404 and 400 before any state error (AC-4)', async () => {
      const user = await caller();
      const owner = await caller();
      const id = await seed(owner, { archived: true, status: 'completed' });
      await insertWeek(owner.workspaceId, MONDAY, true);
      const own = await seed(user, { archived: true });

      expect(
        (await patch(user.token, id, { progress: 60, version: 1 })).status,
      ).toBe(403);
      expect(
        (await patch(user.token, randomUUID(), { progress: 60, version: 1 }))
          .status,
      ).toBe(404);
      expect(
        (await patch(user.token, own, { progress: 101, version: 1 })).status,
      ).toBe(400);
    });

    it('answers 409 stale_write after the week lock and leaves no week row (AC-6)', async () => {
      const user = await caller();
      const id = await seed(user);

      await expectRefused(user, id, 409, 'stale_write', {
        progress: 60,
        version: 5,
      });

      expect(await weekRowsOf(user.workspaceId)).toEqual([]);
    });

    it('answers 200 after Restore Project then Restore Goal with the re-read version (AC-7)', async () => {
      const user = await caller();
      const id = await seed(user, { archived: true });
      await archiveProjectRow(user);
      await expectRefused(user, id, 409, 'project_archived');
      expect(
        (await act(user, `/api/v1/projects/${user.projectId}/restore`)).status,
      ).toBe(200);
      await expectRefused(user, id, 409, 'goal_archived');
      expect((await act(user, `${GOALS}/${id}/restore`)).status).toBe(200);
      const [row] = await goalRowsOf(user.projectId);

      const response = await patch(user.token, id, {
        progress: 60,
        version: row!.version,
      });

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        progress: 60,
        archived: false,
        version: row!.version + 1,
      });
    });
  });
});
