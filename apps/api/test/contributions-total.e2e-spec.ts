import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { dateRangeVectors } from '@archipelago/shared/validation-vectors';
import request from 'supertest';
import { insertContribution } from './support/contribution-fixtures.js';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import { insertGoal } from './support/goal-fixtures.js';
import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from './support/identity-fixtures.js';
import { insertProject } from './support/project-fixtures.js';
import { getWith, weekCaller } from './support/week-e2e.js';

const TOTAL = '/api/v1/contributions/total';
// 2026-03-18 is a Wednesday; the week is Monday 2026-03-16 to Sunday 2026-03-22.
const START = new Date('2026-03-18T12:00:00.000Z');
const MONDAY = '2026-03-16';
const SUNDAY = '2026-03-22';
const DAY = '2026-03-10';

describe('GET /api/v1/contributions/total (e2e, US-04-06-api)', () => {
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

  async function seeded() {
    const user = await weekCaller(app);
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
    return { ...user, projectId, goalId };
  }

  const get = (token: string | undefined, query = '') =>
    getWith(app, `${TOTAL}${query}`, token);

  const add = (
    user: { workspaceId: string; goalId: string },
    date: string,
    durationMinutes = 30,
  ) =>
    insertContribution({
      workspaceId: user.workspaceId,
      goalId: user.goalId,
      date,
      durationMinutes,
    });

  const sameCodes = (actual: string[] | undefined, expected: string[]) => {
    expect(actual).toEqual(expect.arrayContaining(expected));
    expect(actual).toHaveLength(expected.length);
  };

  describe('sums and range (AC-1)', () => {
    it('sums and counts every matching row, more than one page, and answers only the four fields', async () => {
      const user = await seeded();
      for (let n = 0; n < 30; n += 1) await add(user, DAY, 10);

      const response = await get(user.token, '?from=2026-03-01&to=2026-03-31');

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        from: '2026-03-01',
        to: '2026-03-31',
        totalMinutes: 300,
        count: 30,
      });
    });

    it('totals the current week with no date, Sunday in and the next Monday out', async () => {
      const user = await seeded();
      await add(user, '2026-03-15', 1);
      await add(user, MONDAY, 20);
      await add(user, SUNDAY, 300);
      await add(user, '2026-03-23', 1000);

      const response = await get(user.token);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        from: MONDAY,
        to: SUNDAY,
        totalMinutes: 320,
        count: 2,
      });
    });

    it('answers `to` alone as { from: null, to } and counts everything up to it', async () => {
      const user = await seeded();
      await add(user, '2025-01-01', 20);
      await add(user, '2026-03-10', 300);
      await add(user, '2026-03-11', 1000);

      const response = await get(user.token, '?to=2026-03-10');

      expect(response.body).toEqual({
        from: null,
        to: '2026-03-10',
        totalMinutes: 320,
        count: 2,
      });
    });

    it('answers `from` alone as { from, to: null } and counts everything from it', async () => {
      const user = await seeded();
      await add(user, '2026-03-09', 20);
      await add(user, '2026-03-10', 300);
      await add(user, '2030-01-01', 1000);

      const response = await get(user.token, '?from=2026-03-10');

      expect(response.body).toEqual({
        from: '2026-03-10',
        to: null,
        totalMinutes: 1300,
        count: 2,
      });
    });
  });

  describe('one day and excludeId (AC-2)', () => {
    async function twoGoalsOneDay() {
      const user = await seeded();
      const second = await insertGoal({
        workspaceId: user.workspaceId,
        projectId: user.projectId,
        name: 'Swim',
        nameKey: 'swim',
        priority: 3,
      });
      const first = await add(user, DAY, 60);
      const other = await insertContribution({
        workspaceId: user.workspaceId,
        goalId: second,
        date: DAY,
        durationMinutes: 90,
      });
      await add(user, '2026-03-11', 500);
      return { user, first, other };
    }

    it('answers the day total across all Goals when from = to', async () => {
      const { user } = await twoGoalsOneDay();

      const response = await get(user.token, `?from=${DAY}&to=${DAY}`);

      expect(response.body).toEqual({
        from: DAY,
        to: DAY,
        totalMinutes: 150,
        count: 2,
      });
    });

    it('leaves the excludeId Contribution out of minutes and count', async () => {
      const { user, first } = await twoGoalsOneDay();

      const response = await get(
        user.token,
        `?from=${DAY}&to=${DAY}&excludeId=${first}`,
      );

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ totalMinutes: 90, count: 1 });
    });

    it('leaves nothing out for an unknown, another Workspace or out-of-range excludeId, with 200', async () => {
      const { user } = await twoGoalsOneDay();
      const stranger = await seeded();
      const foreign = await add(stranger, DAY, 7);
      const outside = await add(user, '2026-05-01', 7);

      for (const excludeId of [randomUUID(), foreign, outside]) {
        const response = await get(
          user.token,
          `?from=${DAY}&to=${DAY}&excludeId=${excludeId}`,
        );

        expect(response.status).toBe(200);
        expect(response.body).toMatchObject({ totalMinutes: 150, count: 2 });
      }
    });

    it('accepts excludeId with a longer range and with no range', async () => {
      const { user, first } = await twoGoalsOneDay();

      const wide = await get(
        user.token,
        `?from=2026-03-01&to=2026-03-31&excludeId=${first}`,
      );
      const week = await get(user.token, `?excludeId=${first}`);

      expect(wide.body).toMatchObject({ totalMinutes: 590, count: 2 });
      expect(week.status).toBe(200);
    });

    it('answers 400 validation_failed with fieldErrors.excludeId for a malformed excludeId', async () => {
      const user = await seeded();

      const response = await get(user.token, '?excludeId=nope');

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('validation_failed');
      sameCodes(response.body.fieldErrors.excludeId, ['is_uuid']);
    });
  });

  describe('reflects changes with no stored aggregate (AC-3)', () => {
    it('follows a create through POST, a direct update and a direct delete', async () => {
      const user = await seeded();
      const query = `?from=${DAY}&to=${DAY}`;
      expect((await get(user.token, query)).body).toMatchObject({
        totalMinutes: 0,
        count: 0,
      });

      const created = await request(app.getHttpServer())
        .post('/api/v1/contributions')
        .set('Authorization', `Bearer ${user.token}`)
        .send({
          goalId: user.goalId,
          date: DAY,
          durationMinutes: 60,
          requestId: randomUUID(),
        });
      expect(created.status).toBe(201);
      expect((await get(user.token, query)).body).toMatchObject({
        totalMinutes: 60,
        count: 1,
      });

      await db().query(
        'UPDATE app.contributions SET duration_minutes = $2 WHERE id = $1',
        [created.body.id, 45],
      );
      expect((await get(user.token, query)).body).toMatchObject({
        totalMinutes: 45,
        count: 1,
      });

      await db().query('DELETE FROM app.contributions WHERE id = $1', [
        created.body.id,
      ]);
      expect((await get(user.token, query)).body).toMatchObject({
        totalMinutes: 0,
        count: 0,
      });
    });
  });

  describe('no match and isolation (AC-4)', () => {
    it('answers 200 0 and 0 with the applied range when nothing matches', async () => {
      const user = await seeded();

      const response = await get(user.token);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        from: MONDAY,
        to: SUNDAY,
        totalMinutes: 0,
        count: 0,
      });
    });

    it('answers 0 and 0 with the range for a goalId of another Project than projectId', async () => {
      const user = await seeded();
      const otherProject = await insertProject({
        workspaceId: user.workspaceId,
        name: 'Work',
        nameKey: 'work',
        priority: 2,
      });
      const otherGoal = await insertGoal({
        workspaceId: user.workspaceId,
        projectId: otherProject,
        name: 'Code',
        nameKey: 'code',
        priority: 1,
      });
      await add(user, MONDAY, 20);
      await insertContribution({
        workspaceId: user.workspaceId,
        goalId: otherGoal,
        date: MONDAY,
        durationMinutes: 30,
      });

      const response = await get(
        user.token,
        `?projectId=${user.projectId}&goalId=${otherGoal}`,
      );

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        from: MONDAY,
        to: SUNDAY,
        totalMinutes: 0,
        count: 0,
      });
    });

    it('narrows by projectId and by goalId', async () => {
      const user = await seeded();
      await add(user, MONDAY, 20);

      const byProject = await get(user.token, `?projectId=${user.projectId}`);
      const byGoal = await get(user.token, `?goalId=${user.goalId}`);

      expect(byProject.body).toMatchObject({ totalMinutes: 20, count: 1 });
      expect(byGoal.body).toMatchObject({ totalMinutes: 20, count: 1 });
    });

    it.each(['projectId', 'goalId'] as const)(
      "answers 200 with 0 and 0, never 403, for another Workspace's %s, and never counts their rows",
      async (key) => {
        const mine = await seeded();
        const other = await seeded();
        await add(mine, MONDAY, 20);
        await add(other, MONDAY, 300);
        const value = key === 'projectId' ? other.projectId : other.goalId;

        const own = await get(mine.token);
        const foreign = await get(mine.token, `?${key}=${value}`);
        const unknown = await get(mine.token, `?${key}=${randomUUID()}`);

        expect(own.body).toMatchObject({ totalMinutes: 20, count: 1 });
        for (const response of [foreign, unknown]) {
          expect(response.status).toBe(200);
          expect(response.body).toMatchObject({ totalMinutes: 0, count: 0 });
        }
      },
    );
  });

  describe('validation (AC-5)', () => {
    it.each(dateRangeVectors.reject)(
      'answers 400 date_range_order on from and to for $note',
      async ({ value }) => {
        const user = await seeded();
        const query = new URLSearchParams(
          Object.entries(value).filter(([, v]) => v !== null) as [
            string,
            string,
          ][],
        );

        const response = await get(user.token, `?${query.toString()}`);

        expect(response.status).toBe(400);
        expect(response.body.code).toBe('validation_failed');
        sameCodes(response.body.fieldErrors.from, ['date_range_order']);
        sameCodes(response.body.fieldErrors.to, ['date_range_order']);
      },
    );

    it.each([
      ['from', '2026-02-30', 'calendar_date'],
      ['to', 'x', 'calendar_date'],
      ['projectId', 'abc', 'is_uuid'],
      ['goalId', 'abc', 'is_uuid'],
    ])('answers 400 with fieldErrors.%s for %s', async (key, value, code) => {
      const user = await seeded();

      const response = await get(user.token, `?${key}=${value}`);

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('validation_failed');
      sameCodes(response.body.fieldErrors[key], [code]);
    });

    it.each(['limit=10', 'cursor=abc', 'offset=1'])(
      'answers 400 for the unknown key %s',
      async (query) => {
        const user = await seeded();

        const response = await get(user.token, `?${query}`);

        expect(response.status).toBe(400);
        expect(response.body.code).toBe('validation_failed');
      },
    );
  });

  describe('authentication (AC-6)', () => {
    it('answers 401 without a session and with an invalid token', async () => {
      expect((await get(undefined)).status).toBe(401);
      expect((await get('not-a-token')).status).toBe(401);
    });
  });
});
