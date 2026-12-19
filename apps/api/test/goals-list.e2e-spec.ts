import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { buildOpenApiDocument } from '../src/openapi.js';
import { AccessTokenIssuer } from '../src/modules/identity/application/access-token-issuer.js';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import { insertGoal } from './support/goal-fixtures.js';
import {
  cleanIdentity,
  closeIdentityDb,
  insertSession,
  setSessionGeneration,
} from './support/identity-fixtures.js';
import {
  createUserWithWorkspace,
  insertProject,
} from './support/project-fixtures.js';
import { uniqueClientIp } from './support/throttle-fixtures.js';

const GOALS = '/api/v1/goals';
const START = new Date('2026-01-01T00:00:00.000Z');
const ID = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11';
const cursorOf = (values: unknown[]) =>
  Buffer.from(JSON.stringify(values)).toString('base64url');

describe('GET /api/v1/goals (e2e, US-03-04-api)', () => {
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

  /** A user with a Workspace, an Active Project "Health" and a real access token. */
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

  const get = (token: string | undefined, query = '') => {
    const call = request(app.getHttpServer()).get(`${GOALS}${query}`);
    return token ? call.set('Authorization', `Bearer ${token}`) : call;
  };

  const seed = (
    user: { workspaceId: string; projectId: string },
    name: string,
    options: Partial<Parameters<typeof insertGoal>[0]> = {},
  ) =>
    insertGoal({
      workspaceId: user.workspaceId,
      projectId: user.projectId,
      name,
      nameKey: name.toLowerCase(),
      priority: 2,
      ...options,
    });

  /** Codes are compared as sets (plan F6). */
  const expectCodes = (actual: string[] | undefined, expected: string[]) => {
    expect(actual).toEqual(expect.arrayContaining(expected));
    expect(actual).toHaveLength(expected.length);
  };

  const names = (body: { items: { name: string }[] }) =>
    body.items.map((item) => item.name);

  describe('archived with the Project (US-06-23-api)', () => {
    it('lists a Goal archived with its Project as true/true, one archived on its own as true/false and an Active one as false/false (AC-1, AC-2)', async () => {
      const user = await caller();
      await seed(user, 'Active');
      const own = await seed(user, 'Own', { archived: true });
      const marked = await seed(user, 'Marked', {
        archived: true,
        archivedWithProject: true,
      });

      const archived = await get(user.token, '?view=archived');
      const all = await get(user.token, '?view=all');

      const flags = (body: {
        items: {
          id: string;
          archived: boolean;
          archivedWithProject: boolean;
        }[];
      }) =>
        Object.fromEntries(
          body.items.map((item) => [
            item.id,
            [item.archived, item.archivedWithProject],
          ]),
        );
      expect(archived.status).toBe(200);
      expect(flags(archived.body)).toEqual({
        [own]: [true, false],
        [marked]: [true, true],
      });
      expect(Object.values(flags(all.body))).toHaveLength(3);
      expect(flags(all.body)).toMatchObject({
        [own]: [true, false],
        [marked]: [true, true],
      });
    });
  });

  describe('default view and shape (AC-1, AC-4)', () => {
    it('answers only non-archived Goals by default, in the GoalDetails shape with the nested Project (AC-1, AC-4)', async () => {
      const user = await caller();
      const id = await seed(user, 'Run', {
        description: 'Notes',
        deadline: '2026-06-15',
      });
      await seed(user, 'Old', { archived: true });

      const response = await get(user.token);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        items: [
          {
            id,
            projectId: user.projectId,
            name: 'Run',
            description: 'Notes',
            priority: 'P2',
            status: 'active',
            archived: false,
            archivedWithProject: false,
            progress: 0,
            deadline: '2026-06-15',
            version: 1,
            createdAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T.*Z$/),
            project: { id: user.projectId, name: 'Health', archived: false },
          },
        ],
        nextCursor: null,
      });
      expect(JSON.stringify(response.body)).not.toMatch(/name_?key/i);
    });

    it('carries no overdue key on an item whose Deadline is past (US-03-12-api AC-5, D-03-34)', async () => {
      const user = await caller();
      await seed(user, 'Late', { deadline: '2025-12-31' });

      const response = await get(user.token);

      expect(response.status).toBe(200);
      expect(response.body.items).toHaveLength(1);
      expect(response.body.items[0]).not.toHaveProperty('overdue');
    });

    it.each([
      ['view=active', ['Live']],
      ['view=archived', ['Old']],
      ['view=all', ['Live', 'Old']],
    ])('answers the right set for %s (AC-1)', async (query, expected) => {
      const user = await caller();
      await seed(user, 'Live', { priority: 1 });
      await seed(user, 'Old', { priority: 2, archived: true });

      const response = await get(user.token, `?${query}`);

      expect(response.status).toBe(200);
      expect(names(response.body)).toEqual(expected);
    });

    it('lists an active Goal of an archived Project in the active view with project.archived true (AC-1)', async () => {
      const user = await caller({ projectArchived: true });
      await seed(user, 'Run');

      const response = await get(user.token);

      expect(response.status).toBe(200);
      expect(names(response.body)).toEqual(['Run']);
      expect(response.body.items[0].project).toEqual({
        id: user.projectId,
        name: 'Health',
        archived: true,
      });
    });

    it('answers every item with the name of its own Project (AC-4)', async () => {
      const user = await caller();
      const second = await insertProject({
        workspaceId: user.workspaceId,
        name: 'Career',
        nameKey: 'career',
        priority: 2,
        archived: true,
      });
      await seed(user, 'Alpha');
      await seed({ ...user, projectId: second }, 'Beta');

      const response = await get(user.token);

      expect(
        response.body.items.map(
          (item: {
            name: string;
            project: { name: string; archived: boolean };
          }) => [item.name, item.project.name, item.project.archived],
        ),
      ).toEqual([
        ['Alpha', 'Health', false],
        ['Beta', 'Career', true],
      ]);
    });
  });

  describe('filters (AC-2)', () => {
    it('ANDs view, status, priority and projectId (AC-2)', async () => {
      const user = await caller();
      const other = await insertProject({
        workspaceId: user.workspaceId,
        name: 'Career',
        nameKey: 'career',
        priority: 2,
      });
      await seed(user, 'Match', {
        priority: 1,
        status: 'completed',
        archived: true,
      });
      await seed(user, 'WrongStatus', { priority: 1, archived: true });
      await seed(user, 'WrongPriority', {
        priority: 2,
        status: 'completed',
        archived: true,
      });
      await seed(user, 'NotArchived', { priority: 1, status: 'completed' });
      await seed({ ...user, projectId: other }, 'WrongProject', {
        priority: 1,
        status: 'completed',
        archived: true,
      });

      const response = await get(
        user.token,
        `?view=archived&status=completed&priority=P1&projectId=${user.projectId}`,
      );

      expect(response.status).toBe(200);
      expect(names(response.body)).toEqual(['Match']);
    });

    it.each([
      ['status=completed', ['B']],
      ['priority=P3', ['C']],
    ])('filters by %s alone (AC-2)', async (query, expected) => {
      const user = await caller();
      await seed(user, 'A', { priority: 1 });
      await seed(user, 'B', { priority: 2, status: 'completed' });
      await seed(user, 'C', { priority: 3 });

      const response = await get(user.token, `?${query}`);

      expect(response.status).toBe(200);
      expect(names(response.body)).toEqual(expected);
    });
  });

  describe('order and paging (AC-3)', () => {
    it('orders by Priority, then name, then paginates with limit=1 to a null cursor with no gap or repeat (AC-3)', async () => {
      const user = await caller();
      await seed(user, 'Zulu', { priority: 1 });
      await seed(user, 'Здоров’я', { priority: 2 });
      await seed(user, 'Apple', { priority: 2 });
      await seed(user, 'Alpha', { priority: 3 });
      const seen: string[] = [];
      let cursor: string | null = null;

      for (let guard = 0; guard < 10; guard++) {
        const query: string =
          '?limit=1' + (cursor ? `&cursor=${encodeURIComponent(cursor)}` : '');
        const response = await get(user.token, query);
        expect(response.status).toBe(200);
        expect(response.body.items).toHaveLength(1);
        seen.push(...names(response.body));
        cursor = response.body.nextCursor as string | null;
        if (cursor === null) break;
        expect(typeof cursor).toBe('string');
      }

      expect(cursor).toBeNull();
      expect(seen).toEqual(['Zulu', 'Здоров’я', 'Apple', 'Alpha']);
    });

    it('answers a null nextCursor on a page of exactly limit rows (AC-3)', async () => {
      const user = await caller();
      await seed(user, 'One');
      await seed(user, 'Two');

      const response = await get(user.token, '?limit=2');

      expect(names(response.body)).toEqual(['One', 'Two']);
      expect(response.body.nextCursor).toBeNull();
    });
  });

  describe('Workspace scope (AC-5)', () => {
    it("never lists another user's Goals: 200 with an empty page (AC-5)", async () => {
      const mine = await caller();
      const other = await caller();
      await seed(other, 'Theirs');
      await seed(other, 'Theirs old', { archived: true });

      for (const query of ['', '?view=all', '?view=archived']) {
        const response = await get(mine.token, query);

        expect(response.status).toBe(200);
        expect(response.body).toEqual({ items: [], nextCursor: null });
      }
    });

    it("answers 200 with an empty page for another Workspace's projectId, never 403 (AC-5)", async () => {
      const mine = await caller();
      const other = await caller();
      await seed(other, 'Theirs');
      await seed(mine, 'Mine');

      const response = await get(
        mine.token,
        `?view=all&projectId=${other.projectId}`,
      );

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ items: [], nextCursor: null });
    });

    it('answers 200 with an empty page for an unknown projectId (AC-5)', async () => {
      const user = await caller();
      await seed(user, 'Mine');

      const response = await get(user.token, `?projectId=${randomUUID()}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ items: [], nextCursor: null });
    });
  });

  describe('invalid input (AC-6)', () => {
    it.each([
      ['view', '?view=deleted', ['is_in']],
      ['view', '?view=', ['is_in']],
      ['view', '?view=active&view=all', ['is_in']],
      ['status', '?status=archived', ['is_in']],
      ['status', '?status=active&status=completed', ['is_in']],
      ['priority', '?priority=1', ['is_in']],
      ['priority', '?priority=P4', ['is_in']],
      ['projectId', '?projectId=abc', ['is_uuid']],
      ['projectId', '?projectId=', ['is_uuid']],
      ['limit', '?limit=0', ['min']],
      ['limit', '?limit=101', ['max']],
      ['limit', '?limit=1.5', ['is_int', 'min', 'max']],
      ['limit', '?limit=1e2', ['is_int', 'min', 'max']],
      ['limit', '?limit=', ['is_int', 'min', 'max']],
      ['cursor', '?cursor=', ['invalid_cursor']],
      ['cursor', '?cursor=a!b', ['invalid_cursor']],
      ['cursor', `?cursor=${cursorOf([4, 'a', ID])}`, ['invalid_cursor']],
      ['cursor', `?cursor=${cursorOf([1, 'a'])}`, ['invalid_cursor']],
      ['cursor', `?cursor=${cursorOf([1, 'a', 'x'])}`, ['invalid_cursor']],
    ])(
      'answers 400 validation_failed for %s with %s (AC-6)',
      async (key, query, codes) => {
        const user = await caller();

        const response = await get(user.token, query);

        expect(response.status).toBe(400);
        expect(response.body.code).toBe('validation_failed');
        expect(Object.keys(response.body.fieldErrors)).toEqual([key]);
        expectCodes(response.body.fieldErrors[key], codes);
      },
    );

    it.each(['workspaceId', 'offset', 'q', 'name_key'])(
      'answers 400 whitelist_validation for the unknown key %s (AC-6)',
      async (key) => {
        const user = await caller();

        const response = await get(user.token, `?${key}=1`);

        expect(response.status).toBe(400);
        expect(response.body.code).toBe('validation_failed');
        expectCodes(response.body.fieldErrors[key], ['whitelist_validation']);
      },
    );
  });

  describe('authentication (AC-7)', () => {
    it.each([
      ['no Authorization header', undefined],
      ['a garbage bearer token', 'not-a-jwt'],
    ])('answers 401 session_invalid with %s', async (_name, token) => {
      const response = await get(token);

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ code: 'session_invalid' });
    });

    it('answers 401 session_expired past the absolute session deadline (AC-7)', async () => {
      const user = await createUserWithWorkspace();
      await setSessionGeneration(user.id, 1);
      const deadline = new Date(START.getTime() + 10 * 86_400_000);
      const sessionId = await insertSession({
        userId: user.id,
        generation: 1,
        createdAt: START,
        absoluteExpiresAt: deadline,
        lastActivityAt: START,
      });
      clock.set(deadline);
      const { token } = await app
        .get(AccessTokenIssuer, { strict: false })
        .issue({ userId: user.id, sessionId, generation: 1 }, clock.now());

      const response = await get(token);

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ code: 'session_expired' });
    });
  });

  describe('OpenAPI (AC-4, AC-6)', () => {
    it('describes listGoals with GoalPageResponseDto, ApiError bodies, a nullable required nextCursor and the query enums', () => {
      const document = JSON.parse(
        JSON.stringify(buildOpenApiDocument(app)),
      ) as {
        paths: Record<
          string,
          Record<
            string,
            {
              operationId?: string;
              tags?: string[];
              security?: unknown[];
              parameters?: {
                name: string;
                in: string;
                schema?: Record<string, unknown>;
              }[];
              responses: Record<
                string,
                { content?: Record<string, { schema?: { $ref?: string } }> }
              >;
            }
          >
        >;
        components: {
          schemas: Record<
            string,
            {
              required?: string[];
              properties?: Record<
                string,
                Record<string, unknown> & { items?: { $ref?: string } }
              >;
            }
          >;
        };
      };

      const operation = document.paths[GOALS]?.get;
      const ref = (status: string) =>
        operation?.responses[status]?.content?.['application/json']?.schema
          ?.$ref;
      expect(operation?.operationId).toBe('listGoals');
      expect(operation?.tags).toEqual(['goals']);
      expect(operation?.security).toEqual([{ bearer: [] }]);
      expect(ref('200')).toBe('#/components/schemas/GoalPageResponseDto');
      for (const status of ['400', '401']) {
        expect(ref(status)).toBe('#/components/schemas/ApiError');
      }
      const page = document.components.schemas.GoalPageResponseDto;
      expect([...(page?.required ?? [])].sort()).toEqual([
        'items',
        'nextCursor',
      ]);
      expect(page?.properties?.nextCursor).toMatchObject({
        type: 'string',
        nullable: true,
      });
      expect(page?.properties?.items?.items?.$ref).toBe(
        '#/components/schemas/GoalDetailsResponseDto',
      );
      const query = (operation?.parameters ?? []).filter(
        (parameter) => parameter.in === 'query',
      );
      expect(query.map((parameter) => parameter.name).sort()).toEqual([
        'cursor',
        'limit',
        'priority',
        'projectId',
        'status',
        'view',
      ]);
      const enumOf = (name: string) =>
        query.find((parameter) => parameter.name === name)?.schema?.enum;
      expect(enumOf('view')).toEqual(['active', 'archived', 'all']);
      expect(enumOf('status')).toEqual(['active', 'completed']);
      expect(enumOf('priority')).toEqual(['P1', 'P2', 'P3']);
      expect(query.find((p) => p.name === 'limit')?.schema).toMatchObject({
        type: 'integer',
        minimum: 1,
        maximum: 100,
      });
    });
  });
});
