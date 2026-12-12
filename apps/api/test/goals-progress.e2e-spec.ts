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
import { cleanIdentity, closeIdentityDb } from './support/identity-fixtures.js';
import {
  createUserWithWorkspace,
  insertProject,
} from './support/project-fixtures.js';
import { uniqueClientIp } from './support/throttle-fixtures.js';
import { weekRowsOf } from './support/week-fixtures.js';

const GOALS = '/api/v1/goals';
const START = new Date('2026-01-07T09:30:00.123Z');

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
});
