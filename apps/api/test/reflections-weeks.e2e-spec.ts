import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { encodeCursor } from '../src/common/cursor.js';
import { insertContribution } from './support/contribution-fixtures.js';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import { insertGoal } from './support/goal-fixtures.js';
import { cleanIdentity, closeIdentityDb } from './support/identity-fixtures.js';
import { insertProject } from './support/project-fixtures.js';
import { getWith, weekCaller, type WeekCaller } from './support/week-e2e.js';
import { insertWeek } from './support/week-fixtures.js';
import { sundayAfter } from './support/week-use-case-fakes.js';

const WEEKS = '/api/v1/reflections/weeks';
// Wednesday: the current week starts on 2026-03-16.
const START = new Date('2026-03-18T12:00:00.000Z');
const CURRENT = '2026-03-16';

interface Body {
  items: { weekStart: string; status: string; finalizedAt: string | null }[];
  nextCursor: string | null;
  firstWeekEnd: string;
}

const utcFrom = (effectiveFromWeek: string) => [
  { timeZone: 'UTC', effectiveFromWeek },
];

/** The Monday `count` weeks before the current one, by plain UTC calendar arithmetic. */
function mondayBack(count: number): string {
  const date = new Date(`${CURRENT}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - 7 * count);
  return date.toISOString().slice(0, 10);
}

const pending = (weekStart: string) => ({
  weekStart,
  weekEnd: sundayAfter(weekStart),
  timeZone: 'UTC',
  status: 'pending',
  finalizedAt: null,
});

describe('GET /api/v1/reflections/weeks (e2e, US-08-01-api)', () => {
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

  async function list(user: WeekCaller, query = ''): Promise<Body> {
    const response = await getWith(app, `${WEEKS}${query}`, user.token);
    expect(response.status).toBe(200);
    return response.body as Body;
  }

  const weekStartsOf = (body: Body) => body.items.map((item) => item.weekStart);

  async function goalOf(user: WeekCaller): Promise<string> {
    const projectId = await insertProject({
      workspaceId: user.workspaceId,
      name: 'Health',
      nameKey: 'health',
      priority: 1,
    });
    return insertGoal({
      workspaceId: user.workspaceId,
      projectId,
      name: 'Run',
      nameKey: 'run',
      priority: 2,
      progress: 40,
    });
  }

  describe('the past weeks (AC-1)', () => {
    it('lists every past week, newest first, without any record, and not the current one (AC-1)', async () => {
      const user = await weekCaller(app, utcFrom('2026-02-09'));

      const body = await list(user);

      expect(weekStartsOf(body)).toEqual([
        '2026-03-09',
        '2026-03-02',
        '2026-02-23',
        '2026-02-16',
        '2026-02-09',
      ]);
      expect(body.nextCursor).toBeNull();
    });

    it('gives 25 weeks by default, then the oldest one, with the same firstWeekEnd (AC-1, AC-3)', async () => {
      const user = await weekCaller(app, utcFrom(mondayBack(26)));

      const first = await list(user);
      const second = await list(
        user,
        `?cursor=${encodeURIComponent(first.nextCursor ?? '')}`,
      );

      expect(weekStartsOf(first)).toEqual(
        Array.from({ length: 25 }, (_, index) => mondayBack(index + 1)),
      );
      expect(first.nextCursor).toEqual(expect.any(String));
      expect(weekStartsOf(second)).toEqual([mondayBack(26)]);
      expect(second.nextCursor).toBeNull();
      expect(first.firstWeekEnd).toBe(sundayAfter(mondayBack(26)));
      expect(second.firstWeekEnd).toBe(first.firstWeekEnd);
    });

    it('takes the page size from limit on the first and the next page (AC-1)', async () => {
      const user = await weekCaller(app, utcFrom('2026-02-09'));

      const first = await list(user, '?limit=2');
      const second = await list(user, `?limit=2&cursor=${first.nextCursor}`);

      expect(weekStartsOf(first)).toEqual(['2026-03-09', '2026-03-02']);
      expect(first.nextCursor).toEqual(expect.any(String));
      expect(weekStartsOf(second)).toEqual(['2026-02-23', '2026-02-16']);
    });
  });

  describe('the status of a week (AC-2)', () => {
    it('answers the whole item of a finalized, an open and a missing week row (AC-2)', async () => {
      const user = await weekCaller(app, utcFrom('2026-02-23'));
      await insertWeek(
        user.workspaceId,
        '2026-03-09',
        true,
        new Date('2026-03-16T08:30:15.123Z'),
      );
      await insertWeek(user.workspaceId, '2026-03-02');

      const body = await list(user);

      expect(body.items).toEqual([
        {
          ...pending('2026-03-09'),
          status: 'finalized',
          finalizedAt: '2026-03-16T08:30:15.123Z',
        },
        pending('2026-03-02'),
        pending('2026-02-23'),
      ]);
    });
  });

  describe('the first week of use (AC-3, AC-4)', () => {
    it('answers an empty list with the end of the first week (AC-3)', async () => {
      const user = await weekCaller(app, utcFrom(CURRENT));

      const body = await list(user);

      expect(body).toEqual({
        items: [],
        nextCursor: null,
        firstWeekEnd: '2026-03-22',
      });
    });

    it('lists no week before the first one, despite a Contribution and a finalized row there (AC-4)', async () => {
      const user = await weekCaller(app, utcFrom('2026-03-02'));
      await insertContribution({
        workspaceId: user.workspaceId,
        goalId: await goalOf(user),
        date: '2026-02-24',
      });
      await insertWeek(user.workspaceId, '2026-02-16', true);

      const body = await list(user);

      expect(weekStartsOf(body)).toEqual(['2026-03-09', '2026-03-02']);
      expect(body.nextCursor).toBeNull();
    });

    it('takes nothing from another Workspace: neither its first week nor its finalized week (AC-4)', async () => {
      const other = await weekCaller(app, utcFrom('2026-01-05'));
      await insertWeek(other.workspaceId, '2026-03-02', true);
      const user = await weekCaller(app, utcFrom('2026-02-23'));

      const body = await list(user);

      expect(body.items).toEqual([
        pending('2026-03-09'),
        pending('2026-03-02'),
        pending('2026-02-23'),
      ]);
    });
  });

  describe('pending weeks block nothing (AC-5)', () => {
    it('accepts a first plan, a Contribution and a progress update of the current week (AC-5)', async () => {
      const user = await weekCaller(app, utcFrom('2026-03-02'));
      const goalId = await goalOf(user);
      const send = (method: 'post' | 'patch', path: string, body: object) =>
        request(app.getHttpServer())
          [method](path)
          .set('Authorization', `Bearer ${user.token}`)
          .send(body);

      const before = await list(user);
      const plan = await send('post', `/api/v1/focus/plans/${CURRENT}`, {
        version: 0,
        goals: [{ goalId, plannedAttention: 40 }],
      });
      const contribution = await send('post', '/api/v1/contributions', {
        goalId,
        date: '2026-03-17',
        durationMinutes: 60,
        requestId: randomUUID(),
      });
      const progress = await send('patch', `/api/v1/goals/${goalId}/progress`, {
        progress: 60,
        version: 1,
      });

      expect(before.items[0]).toEqual(pending('2026-03-09'));
      expect(plan.status).toBe(201);
      expect(contribution.status).toBe(201);
      expect(progress.status).toBe(200);
    });
  });

  describe('the query (AC-6, AC-7)', () => {
    it.each([
      ['limit=101', { limit: ['max'] }],
      [
        `cursor=${encodeCursor(['2026-03-10'])}`,
        { cursor: ['invalid_cursor'] },
      ],
    ])('refuses %s with 400 (AC-6)', async (query, fieldErrors) => {
      const user = await weekCaller(app);

      const response = await getWith(app, `${WEEKS}?${query}`, user.token);

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        code: 'validation_failed',
        fieldErrors,
      });
    });

    it('answers the first page for the cursor of a future Monday (AC-7)', async () => {
      const user = await weekCaller(app, utcFrom('2026-03-02'));

      const body = await list(user, `?cursor=${encodeCursor(['2026-04-06'])}`);

      expect(weekStartsOf(body)).toEqual(['2026-03-09', '2026-03-02']);
    });

    it('answers an empty page for the cursor of the first Monday (AC-7)', async () => {
      const user = await weekCaller(app, utcFrom('2026-03-02'));

      const body = await list(user, `?cursor=${encodeCursor(['2026-03-02'])}`);

      expect(body).toEqual({
        items: [],
        nextCursor: null,
        firstWeekEnd: '2026-03-08',
      });
    });
  });

  describe('session, Workspace and headers (E5, E6)', () => {
    it.each([
      ['no token', undefined],
      ['a garbage token', 'garbage'],
    ])('answers 401 session_invalid with %s (E5)', async (_name, token) => {
      const response = await getWith(app, WEEKS, token);

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ code: 'session_invalid' });
    });

    it('answers 500 internal_error for a Workspace without a timezone entry (E6)', async () => {
      const user = await weekCaller(app, []);

      const response = await getWith(app, WEEKS, user.token);

      expect(response.status).toBe(500);
      expect(response.body).toEqual({ code: 'internal_error' });
    });

    it('sets Cache-Control: no-store on the 200 (AC-1)', async () => {
      const user = await weekCaller(app);

      const response = await getWith(app, WEEKS, user.token);

      expect(response.status).toBe(200);
      expect(response.headers['cache-control']).toBe('no-store');
    });
  });
});
