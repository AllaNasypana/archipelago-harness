import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { dateRangeVectors } from '@archipelago/shared/validation-vectors';
import request from 'supertest';
import { insertContribution } from './support/contribution-fixtures.js';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import { insertGoal } from './support/goal-fixtures.js';
import { cleanIdentity, closeIdentityDb } from './support/identity-fixtures.js';
import { insertProject } from './support/project-fixtures.js';
import { getWith, weekCaller } from './support/week-e2e.js';
import { insertWeek } from './support/week-fixtures.js';

const LIST = '/api/v1/contributions';
// 2026-03-18 is a Wednesday; the week is Monday 2026-03-16 to Sunday 2026-03-22.
const START = new Date('2026-03-18T12:00:00.000Z');
const MONDAY = '2026-03-16';
const SUNDAY = '2026-03-22';
const cursorOf = (values: unknown[]) =>
  Buffer.from(JSON.stringify(values)).toString('base64url');

interface Item {
  id: string;
  date: string;
  durationMinutes: number;
  note: string | null;
  version: number;
  goal: { id: string; name: string; archived: boolean; completed: boolean };
  project: { id: string; name: string; archived: boolean };
  weekFinalized: boolean;
}
interface PageBody {
  items: Item[];
  nextCursor: string | null;
}

describe('GET /api/v1/contributions (e2e, US-04-05-api)', () => {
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

  /** A signed-in UTC user with Project "Health" and Goal "Run". */
  async function seeded(
    options: {
      projectArchived?: boolean;
      goalArchived?: boolean;
      goalStatus?: 'active' | 'completed';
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
    });
    return { ...user, projectId, goalId };
  }

  const get = (token: string | undefined, query = '') =>
    getWith(app, `${LIST}${query}`, token);

  const add = (
    user: { workspaceId: string; goalId: string },
    date: string,
    options: {
      note?: string | null;
      durationMinutes?: number;
      id?: string;
    } = {},
  ) =>
    insertContribution({
      workspaceId: user.workspaceId,
      goalId: user.goalId,
      date,
      ...options,
    });

  const dates = (body: PageBody) => body.items.map((item) => item.date);

  /** Codes are compared as sets (plan F6). */
  const expectCodes = (actual: string[] | undefined, expected: string[]) => {
    expect(actual).toEqual(expect.arrayContaining(expected));
    expect(actual).toHaveLength(expected.length);
  };

  describe('current week and paging (AC-1)', () => {
    it('lists only the current week with no date parameter, Sunday before and Monday after excluded', async () => {
      const user = await seeded();
      await add(user, '2026-03-15');
      await add(user, MONDAY);
      await add(user, '2026-03-18');
      await add(user, SUNDAY);
      await add(user, '2026-03-23');

      const response = await get(user.token);

      expect(response.status).toBe(200);
      expect(dates(response.body)).toEqual([SUNDAY, '2026-03-18', MONDAY]);
      expect(response.body.nextCursor).toBeNull();
      expect(response.body).not.toHaveProperty('totalCount');
    });

    it('follows the Workspace timezone for the current week', async () => {
      // Tokyo is UTC+9: 2026-03-22T16:00Z is Monday 2026-03-23 01:00 there.
      clock.set(new Date('2026-03-22T16:00:00.000Z'));
      const user = await weekCaller(app, [
        { timeZone: 'Asia/Tokyo', effectiveFromWeek: '2026-03-09' },
      ]);
      const projectId = await insertProject({
        workspaceId: user.workspaceId,
        name: 'Health',
        nameKey: 'health',
        priority: 1,
      });
      const goalId = await insertGoal({
        workspaceId: user.workspaceId,
        projectId,
        name: 'Run',
        nameKey: 'run',
        priority: 2,
      });
      const mine = { workspaceId: user.workspaceId, goalId };
      await add(mine, SUNDAY);
      await add(mine, '2026-03-23');

      const response = await get(user.token);

      expect(response.status).toBe(200);
      expect(dates(response.body)).toEqual(['2026-03-23']);
    });

    it('pages 25 by default: 26 rows give 25 and a nextCursor, the rest on page 2 with null', async () => {
      const user = await seeded();
      for (let n = 0; n < 26; n += 1) {
        await add(user, n % 2 ? MONDAY : '2026-03-17', {
          durationMinutes: n + 1,
        });
      }

      const first = await get(user.token);
      const second = await get(
        user.token,
        `?cursor=${encodeURIComponent(first.body.nextCursor)}`,
      );

      expect(first.status).toBe(200);
      expect(first.body.items).toHaveLength(25);
      expect(first.body.nextCursor).toEqual(expect.any(String));
      expect(second.status).toBe(200);
      expect(second.body.items).toHaveLength(1);
      expect(second.body.nextCursor).toBeNull();
      const ids = [...first.body.items, ...second.body.items].map(
        (item: Item) => item.id,
      );
      expect(new Set(ids).size).toBe(26);
    });

    it('honors limit and walks all pages with no repeat or gap, newest date first and then id descending', async () => {
      const user = await seeded();
      const wanted: string[] = [];
      for (let n = 1; n <= 7; n += 1) {
        const id = `00000000-0000-4000-8000-${n.toString().padStart(12, '0')}`;
        await add(user, n <= 4 ? '2026-03-18' : MONDAY, { id });
        wanted.push(id);
      }
      const seen: string[] = [];
      let cursor: string | null = null;

      for (let page = 0; page < 10; page += 1) {
        const query: string = cursor
          ? `?limit=3&cursor=${encodeURIComponent(cursor)}`
          : '?limit=3';
        const response = await get(user.token, query);
        expect(response.status).toBe(200);
        seen.push(...response.body.items.map((item: Item) => item.id));
        cursor = response.body.nextCursor;
        if (!cursor) break;
      }

      expect(seen).toEqual([
        wanted[3],
        wanted[2],
        wanted[1],
        wanted[0],
        wanted[6],
        wanted[5],
        wanted[4],
      ]);
    });

    it('answers nextCursor null when exactly limit rows exist', async () => {
      const user = await seeded();
      await add(user, MONDAY);
      await add(user, SUNDAY);

      const response = await get(user.token, '?limit=2');

      expect(response.body.items).toHaveLength(2);
      expect(response.body.nextCursor).toBeNull();
    });

    it('answers an empty page for a week without Contributions', async () => {
      const user = await seeded();

      const response = await get(user.token);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ items: [], nextCursor: null });
    });
  });

  describe('item shape (AC-2)', () => {
    it('carries date, duration, note, version, Goal and Project and weekFinalized, nothing else', async () => {
      const user = await seeded();
      const id = await add(user, MONDAY, {
        note: 'Morning run',
        durationMinutes: 45,
      });

      const response = await get(user.token);

      expect(response.body.items).toEqual([
        {
          id,
          date: MONDAY,
          durationMinutes: 45,
          note: 'Morning run',
          version: 1,
          goal: {
            id: user.goalId,
            name: 'Run',
            archived: false,
            completed: false,
          },
          project: { id: user.projectId, name: 'Health', archived: false },
          weekFinalized: false,
        },
      ]);
    });

    it('answers a null note as null', async () => {
      const user = await seeded();
      await add(user, MONDAY, { note: null });

      expect((await get(user.token)).body.items[0].note).toBeNull();
    });

    it('answers weekFinalized true for a finalized week, false for an open week and for a week with no row', async () => {
      const user = await seeded();
      await insertWeek(user.workspaceId, '2026-03-09', true);
      await insertWeek(user.workspaceId, MONDAY, false);
      await add(user, '2026-03-10');
      await add(user, '2026-03-18');
      await add(user, '2026-03-02');

      const response = await get(user.token, '?from=2026-03-01&to=2026-03-22');

      expect(
        response.body.items.map((item: Item) => [
          item.date,
          item.weekFinalized,
        ]),
      ).toEqual([
        ['2026-03-18', false],
        ['2026-03-10', true],
        ['2026-03-02', false],
      ]);
    });

    it('lists the Contributions of a Completed Goal, an archived Goal and an archived Project, with their flags (AC-5)', async () => {
      const completed = await seeded({ goalStatus: 'completed' });
      const archivedGoal = await seeded({ goalArchived: true });
      const archivedProject = await seeded({ projectArchived: true });
      for (const user of [completed, archivedGoal, archivedProject]) {
        await add(user, MONDAY);
      }

      const [done] = (await get(completed.token)).body.items as Item[];
      const [goal] = (await get(archivedGoal.token)).body.items as Item[];
      const [project] = (await get(archivedProject.token)).body.items as Item[];

      expect(done!.goal).toMatchObject({ archived: false, completed: true });
      expect(goal!.goal).toMatchObject({ archived: true, completed: false });
      expect(project!.goal).toMatchObject({
        archived: false,
        completed: false,
      });
      expect(project!.project).toMatchObject({
        name: 'Health',
        archived: true,
      });
    });

    it('answers completed true whatever the archive state of the Goal (AC-5)', async () => {
      const user = await seeded({
        goalArchived: true,
        goalStatus: 'completed',
      });
      await add(user, MONDAY);

      const [item] = (await get(user.token)).body.items as Item[];

      expect(item!.goal).toEqual({
        id: user.goalId,
        name: 'Run',
        archived: true,
        completed: true,
      });
    });

    it('leaks no workspaceId, requestId or goalId beside the nested Goal', async () => {
      const user = await seeded();
      await add(user, MONDAY);

      const [item] = (await get(user.token)).body.items as Item[];

      expect(Object.keys(item!).sort()).toEqual([
        'date',
        'durationMinutes',
        'goal',
        'id',
        'note',
        'project',
        'version',
        'weekFinalized',
      ]);
    });
  });

  describe('filters (AC-3)', () => {
    async function twoProjects() {
      const user = await seeded();
      const mind = await insertProject({
        workspaceId: user.workspaceId,
        name: 'Mind',
        nameKey: 'mind',
        priority: 2,
      });
      const read = await insertGoal({
        workspaceId: user.workspaceId,
        projectId: mind,
        name: 'Read',
        nameKey: 'read',
        priority: 2,
      });
      const swim = await insertGoal({
        workspaceId: user.workspaceId,
        projectId: user.projectId,
        name: 'Swim',
        nameKey: 'swim',
        priority: 2,
      });
      await add(user, '2026-02-10');
      await add({ ...user, goalId: read }, '2026-02-11');
      await add({ ...user, goalId: swim }, '2026-02-12');
      return { ...user, mind, read, swim };
    }

    it('filters by from, inclusive, and the current week no longer applies', async () => {
      const user = await seeded();
      await add(user, '2026-03-01');
      await add(user, '2026-03-02');
      await add(user, '2026-03-20');

      const response = await get(user.token, '?from=2026-03-02');

      expect(dates(response.body)).toEqual(['2026-03-20', '2026-03-02']);
    });

    it('filters by to alone: every day up to it, old rows included', async () => {
      const user = await seeded();
      await add(user, '2020-01-01');
      await add(user, '2026-03-02');
      await add(user, '2026-03-03');

      const response = await get(user.token, '?to=2026-03-02');

      expect(dates(response.body)).toEqual(['2026-03-02', '2020-01-01']);
    });

    it('takes both bounds inclusively', async () => {
      const user = await seeded();
      for (const date of [
        '2026-02-28',
        '2026-03-01',
        '2026-03-05',
        '2026-03-06',
      ]) {
        await add(user, date);
      }

      const response = await get(user.token, '?from=2026-03-01&to=2026-03-05');

      expect(dates(response.body)).toEqual(['2026-03-05', '2026-03-01']);
    });

    it('accepts a from and a to after today', async () => {
      const user = await seeded();
      await add(user, '2026-03-18');

      const response = await get(user.token, '?from=2026-04-01&to=2026-04-30');

      expect(response.status).toBe(200);
      expect(response.body.items).toEqual([]);
      expect((await get(user.token, '?to=2099-12-31')).body.items).toHaveLength(
        1,
      );
    });

    it('filters by projectId alone', async () => {
      const user = await twoProjects();

      const response = await get(
        user.token,
        `?from=2026-01-01&projectId=${user.projectId}`,
      );

      expect(
        response.body.items.map((item: Item) => item.goal.name).sort(),
      ).toEqual(['Run', 'Swim']);
    });

    it('filters by goalId alone and by goalId with its Project', async () => {
      const user = await twoProjects();

      const alone = await get(
        user.token,
        `?from=2026-01-01&goalId=${user.read}`,
      );
      const both = await get(
        user.token,
        `?from=2026-01-01&goalId=${user.read}&projectId=${user.mind}`,
      );

      expect(alone.body.items.map((item: Item) => item.goal.id)).toEqual([
        user.read,
      ]);
      expect(both.body.items.map((item: Item) => item.goal.id)).toEqual([
        user.read,
      ]);
    });

    it('combines range, project and goal as a plain AND', async () => {
      const user = await twoProjects();

      const response = await get(
        user.token,
        `?from=2026-02-11&to=2026-02-12&projectId=${user.projectId}&goalId=${user.swim}`,
      );

      expect(response.body.items.map((item: Item) => item.goal.id)).toEqual([
        user.swim,
      ]);
    });
  });

  describe('validation (AC-4)', () => {
    it.each(dateRangeVectors.reject)(
      'rejects $note with date_range_order under from and to',
      async ({ value }) => {
        const user = await seeded();

        const response = await get(
          user.token,
          `?from=${value.from}&to=${value.to}`,
        );

        expect(response.status).toBe(400);
        expect(response.body.code).toBe('validation_failed');
        expectCodes(response.body.fieldErrors.from, ['date_range_order']);
        expectCodes(response.body.fieldErrors.to, ['date_range_order']);
      },
    );

    it.each(
      dateRangeVectors.accept.filter(({ value }) => value.from || value.to),
    )('accepts $note', async ({ value }) => {
      const user = await seeded();
      const query = [
        value.from && `from=${value.from}`,
        value.to && `to=${value.to}`,
      ]
        .filter(Boolean)
        .join('&');

      expect((await get(user.token, `?${query}`)).status).toBe(200);
    });

    it.each([
      ['from=2026-02-30', 'from', 'calendar_date'],
      ['to=yesterday', 'to', 'calendar_date'],
      ['from=２０２６-01-01', 'from', 'calendar_date'],
      ['projectId=abc', 'projectId', 'is_uuid'],
      ['goalId=123', 'goalId', 'is_uuid'],
      ['limit=0', 'limit', 'min'],
      ['limit=101', 'limit', 'max'],
      ['limit=abc', 'limit', 'is_int'],
      ['limit=1.5', 'limit', 'is_int'],
      ['cursor=garbage', 'cursor', 'invalid_cursor'],
      [
        `cursor=${cursorOf(['2026-03-10', 'nope'])}`,
        'cursor',
        'invalid_cursor',
      ],
      ['workspaceId=1', 'workspaceId', 'whitelist_validation'],
    ])(
      'rejects ?%s with validation_failed naming %s (%s)',
      async (query, field, code) => {
        const user = await seeded();

        const response = await get(user.token, `?${query}`);

        expect(response.status).toBe(400);
        expect(response.body.code).toBe('validation_failed');
        expect(response.body.fieldErrors[field]).toContain(code);
      },
    );

    it('names a malformed value alone, not the pair, and normalizes nothing', async () => {
      const user = await seeded();

      const response = await get(user.token, '?from=2026-02-30&to=2026-01-01');

      expect(response.status).toBe(400);
      expect(Object.keys(response.body.fieldErrors)).toEqual(['from']);
    });

    it('rejects a repeated key', async () => {
      const user = await seeded();

      const response = await get(
        user.token,
        '?projectId=0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11&projectId=0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c12',
      );

      expect(response.status).toBe(400);
      expect(response.body.fieldErrors.projectId).toBeDefined();
    });
  });

  describe('Goal and Project mismatch (AC-5)', () => {
    it('answers 200 with an empty page for a goalId of another Project', async () => {
      const user = await seeded();
      const mind = await insertProject({
        workspaceId: user.workspaceId,
        name: 'Mind',
        nameKey: 'mind',
        priority: 2,
      });
      await add(user, MONDAY);

      const response = await get(
        user.token,
        `?projectId=${mind}&goalId=${user.goalId}`,
      );

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ items: [], nextCursor: null });
    });

    it.each(['projectId', 'goalId'])(
      'answers 200 with an empty page for an unknown %s',
      async (key) => {
        const user = await seeded();
        await add(user, MONDAY);

        const response = await get(user.token, `?${key}=${randomUUID()}`);

        expect(response.status).toBe(200);
        expect(response.body).toEqual({ items: [], nextCursor: null });
      },
    );
  });

  describe('Workspace scope and session (AC-6)', () => {
    async function twoUsers() {
      const mine = await seeded();
      const other = await seeded();
      await add(mine, MONDAY, { note: 'mine' });
      await add(other, MONDAY, { note: 'theirs' });
      return { mine, other };
    }

    it("never lists another Workspace's Contributions", async () => {
      const { mine } = await twoUsers();

      const response = await get(mine.token);

      expect(response.body.items.map((item: Item) => item.note)).toEqual([
        'mine',
      ]);
    });

    it.each(['projectId', 'goalId'] as const)(
      "answers 200 with an empty page, never 403, for another Workspace's %s",
      async (key) => {
        const { mine, other } = await twoUsers();
        const value = key === 'projectId' ? other.projectId : other.goalId;

        const response = await get(mine.token, `?${key}=${value}`);

        expect(response.status).toBe(200);
        expect(response.body).toEqual({ items: [], nextCursor: null });
      },
    );

    it('answers 401 without a session and with an invalid token', async () => {
      expect((await get(undefined)).status).toBe(401);
      expect(
        (
          await request(app.getHttpServer())
            .get(LIST)
            .set('Authorization', 'Bearer nope')
        ).status,
      ).toBe(401);
    });
  });
});
