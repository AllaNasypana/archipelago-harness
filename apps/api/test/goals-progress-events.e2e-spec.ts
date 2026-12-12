import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import { insertGoal, insertProgressEvent } from './support/goal-fixtures.js';
import { cleanIdentity, closeIdentityDb } from './support/identity-fixtures.js';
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
const minutesBefore = (minutes: number) =>
  new Date(START.getTime() - minutes * 60_000);

interface EventBody {
  id: string;
  previousProgress: number;
  newProgress: number;
  note: string | null;
  occurredAt: string;
  weekStart: string;
  timeZone: string;
  finalized: boolean;
}

describe('GET /api/v1/goals/:id/progress-events (e2e, US-05-04-api)', () => {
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

  async function caller(options: { projectArchived?: boolean } = {}) {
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
      archived: options.projectArchived,
    });
    return { ...user, projectId, token: response.body.accessToken as string };
  }

  const get = (token: string | undefined, id: string, query = '') => {
    const call = request(app.getHttpServer()).get(
      `${GOALS}/${id}/progress-events${query}`,
    );
    return token ? call.set('Authorization', `Bearer ${token}`) : call;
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

  const addEvent = (
    user: { workspaceId: string },
    goalId: string,
    occurredAt: Date,
    overrides: { id?: string; note?: string | null } = {},
  ) =>
    insertProgressEvent({
      workspaceId: user.workspaceId,
      goalId,
      previousProgress: 10,
      newProgress: 20,
      occurredAt,
      ...overrides,
    });

  /** Events `1..count`, event `n` written `n` minutes before START: 1 is the newest. */
  async function seedEvents(
    user: { workspaceId: string },
    goalId: string,
    count: number,
  ) {
    const ids: string[] = [];
    for (let n = count; n >= 1; n--) {
      ids[n - 1] = await addEvent(user, goalId, minutesBefore(n));
    }
    return ids;
  }

  describe('pages (AC-1)', () => {
    it('answers 200 with an empty first page for a new Goal', async () => {
      const user = await caller();
      const id = await seed(user, { progress: 0 });

      const response = await get(user.token, id);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        items: [],
        nextCursor: null,
        totalCount: 0,
      });
    });

    it('answers 25 Events as pages of 10, 10 and 5, totalCount 25 on each, every Event once, newest first', async () => {
      const user = await caller();
      const id = await seed(user);
      const ids = await seedEvents(user, id, 25);

      const first = await get(user.token, id);
      const second = await get(
        user.token,
        id,
        `?cursor=${encodeURIComponent(first.body.nextCursor)}`,
      );
      const third = await get(
        user.token,
        id,
        `?cursor=${encodeURIComponent(second.body.nextCursor)}`,
      );

      expect([first, second, third].map((page) => page.status)).toEqual([
        200, 200, 200,
      ]);
      expect(
        [first, second, third].map((page) => page.body.items.length),
      ).toEqual([10, 10, 5]);
      expect(
        [first, second, third].map((page) => page.body.totalCount),
      ).toEqual([25, 25, 25]);
      expect(first.body.nextCursor).toEqual(expect.any(String));
      expect(third.body.nextCursor).toBeNull();
      const seen = [first, second, third].flatMap((page) =>
        (page.body.items as EventBody[]).map((item) => item.id),
      );
      expect(seen).toEqual(ids);
    });

    it('answers pages of the requested limit', async () => {
      const user = await caller();
      const id = await seed(user);
      const ids = await seedEvents(user, id, 7);

      const response = await get(user.token, id, '?limit=3');

      expect(response.status).toBe(200);
      expect(
        (response.body.items as EventBody[]).map((item) => item.id),
      ).toEqual(ids.slice(0, 3));
      expect(response.body.nextCursor).toEqual(expect.any(String));
      expect(response.body.totalCount).toBe(7);
    });

    it('orders Events of the same instant by id descending and pages through them', async () => {
      const user = await caller();
      const id = await seed(user);
      const ordered = [5, 4, 3, 2, 1].map(
        (n) => `00000000-0000-4000-8000-${n.toString().padStart(12, '0')}`,
      );
      for (const eventId of [...ordered].reverse()) {
        await addEvent(user, id, minutesBefore(1), { id: eventId });
      }

      const first = await get(user.token, id, '?limit=3');
      const second = await get(
        user.token,
        id,
        `?limit=3&cursor=${encodeURIComponent(first.body.nextCursor)}`,
      );

      expect([first.status, second.status]).toEqual([200, 200]);
      const seen = [first, second].flatMap((page) =>
        (page.body.items as EventBody[]).map((item) => item.id),
      );
      expect(seen).toEqual(ordered);
      expect(second.body.nextCursor).toBeNull();
    });

    it('shows the Event of a real save first', async () => {
      const user = await caller();
      const id = await seed(user);
      await addEvent(user, id, minutesBefore(60));

      const saved = await request(app.getHttpServer())
        .patch(`${GOALS}/${id}/progress`)
        .set('Authorization', `Bearer ${user.token}`)
        .send({ progress: 60, note: 'After the run', version: 1 });
      expect(saved.status).toBe(200);
      const response = await get(user.token, id);

      expect(response.status).toBe(200);
      expect(response.body.totalCount).toBe(2);
      expect(response.body.items[0]).toMatchObject({
        previousProgress: 40,
        newProgress: 60,
        note: 'After the run',
        occurredAt: START.toISOString(),
      });
    });

    it('does not repeat or skip an Event when a save lands between two pages (C1)', async () => {
      const user = await caller();
      const id = await seed(user);
      const ids = await seedEvents(user, id, 12);

      const first = await get(user.token, id);
      const appended = await addEvent(user, id, new Date(START.getTime() + 1));
      const second = await get(
        user.token,
        id,
        `?cursor=${encodeURIComponent(first.body.nextCursor)}`,
      );

      expect(first.body.totalCount).toBe(12);
      expect(second.body.totalCount).toBe(13);
      expect(second.body.items).toHaveLength(2);
      const seen = [first, second].flatMap((page) =>
        (page.body.items as EventBody[]).map((item) => item.id),
      );
      expect(seen).toEqual(ids);
      expect(seen).not.toContain(appended);
      expect(second.body.nextCursor).toBeNull();
    });
  });

  describe('Event fields (AC-2)', () => {
    it('answers the Event with the stored fields, a Note or null, and no signed change', async () => {
      const user = await caller();
      const id = await seed(user);
      const withNote = await addEvent(user, id, minutesBefore(1), {
        note: 'After the run',
      });
      const withoutNote = await addEvent(user, id, minutesBefore(2));

      const response = await get(user.token, id);

      expect(response.status).toBe(200);
      expect(response.body.items).toEqual([
        {
          id: withNote,
          previousProgress: 10,
          newProgress: 20,
          note: 'After the run',
          occurredAt: minutesBefore(1).toISOString(),
          weekStart: MONDAY,
          timeZone: 'UTC',
          finalized: false,
        },
        {
          id: withoutNote,
          previousProgress: 10,
          newProgress: 20,
          note: null,
          occurredAt: minutesBefore(2).toISOString(),
          weekStart: MONDAY,
          timeZone: 'UTC',
          finalized: false,
        },
      ]);
      expect(JSON.stringify(response.body)).not.toMatch(
        /workspace_?id|goal_?id|change|delta/i,
      );
    });
  });

  describe('week and finalization (AC-3)', () => {
    it('marks a finalized and an open week each by its own week and creates no week row', async () => {
      const user = await caller();
      const id = await seed(user);
      await insertWeek(user.workspaceId, EARLIER_MONDAY, true);
      const open = await addEvent(user, id, minutesBefore(1));
      const closed = await addEvent(
        user,
        id,
        new Date('2025-12-31T10:00:00.000Z'),
      );

      const response = await get(user.token, id);

      expect(response.status).toBe(200);
      expect(
        (response.body.items as EventBody[]).map(
          ({ id: eventId, weekStart, timeZone, finalized }) => ({
            eventId,
            weekStart,
            timeZone,
            finalized,
          }),
        ),
      ).toEqual([
        { eventId: open, weekStart: MONDAY, timeZone: 'UTC', finalized: false },
        {
          eventId: closed,
          weekStart: EARLIER_MONDAY,
          timeZone: 'UTC',
          finalized: true,
        },
      ]);
      expect(await weekRowsOf(user.workspaceId)).toEqual([
        { week_start: EARLIER_MONDAY, finalized: true },
      ]);
    });
  });

  describe('lifecycle and access (AC-4)', () => {
    it.each([
      [
        'a Completed Goal',
        { status: 'completed' as const, progress: 100 },
        false,
      ],
      ['an Archived Goal', { archived: true }, false],
      ['a Goal under an Archived Project', {}, true],
    ])('reads the history of %s', async (_name, options, projectArchived) => {
      const user = await caller({ projectArchived });
      const id = await seed(user, options);
      await addEvent(user, id, minutesBefore(1));

      const response = await get(user.token, id);

      expect(response.status).toBe(200);
      expect(response.body.items).toHaveLength(1);
      expect(response.body.totalCount).toBe(1);
    });

    it('answers 403 forbidden for a Goal of another Workspace without any Event data', async () => {
      const owner = await caller();
      const id = await seed(owner);
      await addEvent(owner, id, minutesBefore(1), { note: 'Приватна нотатка' });
      const stranger = await caller();

      const response = await get(stranger.token, id);

      expect(response.status).toBe(403);
      expect(response.body).toEqual({ code: 'forbidden' });
    });

    it('answers 404 goal_not_found for an unknown ID', async () => {
      const user = await caller();

      const response = await get(user.token, randomUUID());

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ code: 'goal_not_found' });
    });

    it.each([
      ['no Authorization header', undefined],
      ['a garbage bearer token', 'not-a-jwt'],
    ])('answers 401 session_invalid with %s', async (_name, token) => {
      const response = await get(token, randomUUID());

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ code: 'session_invalid' });
    });

    it.each([
      ['cursor', '?cursor=!!', 'invalid_cursor'],
      ['limit', '?limit=0', 'min'],
      ['limit', '?limit=101', 'max'],
      ['limit', '?limit=x', 'is_int'],
    ])(
      'answers 400 validation_failed for %s with %s',
      async (key, query, code) => {
        const user = await caller();
        const id = await seed(user);

        const response = await get(user.token, id, query);

        expect(response.status).toBe(400);
        expect(response.body.code).toBe('validation_failed');
        expect(Object.keys(response.body.fieldErrors)).toEqual([key]);
        expect(response.body.fieldErrors[key]).toContain(code);
      },
    );
  });
});
