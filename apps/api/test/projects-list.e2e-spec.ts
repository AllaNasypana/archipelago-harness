import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { buildOpenApiDocument } from '../src/openapi.js';
import { AccessTokenIssuer } from '../src/modules/identity/application/access-token-issuer.js';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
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

const PROJECTS = '/api/v1/projects';
const START = new Date('2026-01-01T00:00:00.000Z');
const ICU_ORDER = [
  'Гра',
  'Ґанок',
  'Енергія',
  'Єдність',
  "Здоров'я",
  'здоров’я',
  'Інвестиції',
  'Їжа',
  'Якість',
  'apple',
  'Apple',
  'Banana',
];
const uuid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const cursorOf = (values: unknown[]) =>
  Buffer.from(JSON.stringify(values)).toString('base64url');

describe('GET /api/v1/projects (e2e, US-02-02-api)', () => {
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
    return { ...user, token: response.body.accessToken as string };
  }

  const get = (token: string | undefined, query = '') => {
    const call = request(app.getHttpServer()).get(`${PROJECTS}${query}`);
    return token ? call.set('Authorization', `Bearer ${token}`) : call;
  };

  const seed = (
    workspaceId: string,
    name: string,
    n: number,
    options: { priority?: number; archived?: boolean } = {},
  ) =>
    insertProject({
      workspaceId,
      name,
      nameKey: `key-${n}-${name}`,
      priority: options.priority ?? 1,
      archived: options.archived,
    });

  /** Codes are compared as sets (plan F6). */
  const expectCodes = (actual: string[] | undefined, expected: string[]) => {
    expect(actual).toEqual(expect.arrayContaining(expected));
    expect(actual).toHaveLength(expected.length);
  };

  const names = (body: { items: { name: string }[] }) =>
    body.items.map((item) => item.name);

  describe('status filter (AC-1, AC-2)', () => {
    async function withMixed() {
      const user = await caller();
      await seed(user.workspaceId, 'Live', 1);
      await seed(user.workspaceId, 'Old', 2, { archived: true });
      return user;
    }

    it('answers only Active Projects by default, in the D-02-10 shape (AC-1)', async () => {
      const user = await withMixed();

      const response = await get(user.token);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        items: [
          {
            id: expect.any(String),
            name: 'Live',
            description: null,
            priority: 'P1',
            status: 'active',
            version: 1,
            createdAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T.*Z$/),
          },
        ],
        nextCursor: null,
      });
    });

    it.each([
      ['status=active', ['Live']],
      ['status=archived', ['Old']],
      ['status=all', ['Live', 'Old']],
    ])('answers the right set for %s (AC-2)', async (query, expected) => {
      const user = await withMixed();

      const response = await get(user.token, `?${query}`);

      expect(response.status).toBe(200);
      expect(names(response.body)).toEqual(expected);
    });

    it('states the status per item for all (AC-2)', async () => {
      const user = await withMixed();

      const response = await get(user.token, '?status=all');

      expect(
        response.body.items.map((i: { status: string }) => i.status),
      ).toEqual(['active', 'archived']);
    });

    it.each([
      ['foo', '?status=foo'],
      ['Active', '?status=Active'],
      ['empty', '?status='],
      ['repeated', '?status=active&status=all'],
    ])('answers 400 is_in for status %s (AC-2)', async (_name, query) => {
      const user = await withMixed();

      const response = await get(user.token, query);

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('validation_failed');
      expectCodes(response.body.fieldErrors.status, ['is_in']);
    });
  });

  describe('order (AC-3)', () => {
    it('orders by Priority, then by uk-x-icu Name, not by insertion (AC-3)', async () => {
      const user = await caller();
      for (const [i, name] of [...ICU_ORDER].reverse().entries()) {
        await insertProject({
          workspaceId: user.workspaceId,
          name,
          nameKey: `key-${i}`,
          priority: 2,
          id: uuid(i + 1),
        });
      }
      await seed(user.workspaceId, 'Zulu', 90, { priority: 1 });
      await seed(user.workspaceId, 'Alpha', 91, { priority: 3 });

      const response = await get(user.token);

      expect(response.status).toBe(200);
      expect(names(response.body)).toEqual(['Zulu', ...ICU_ORDER, 'Alpha']);
    });
  });

  describe('Workspace scope (AC-4)', () => {
    it("never lists another Workspace's Projects, whatever the filter or cursor (AC-4)", async () => {
      const mine = await caller();
      const other = await caller();
      await seed(other.workspaceId, 'Theirs', 1);
      await seed(other.workspaceId, 'Theirs old', 2, { archived: true });
      await seed(mine.workspaceId, 'Mine', 3);
      const cursor = cursorOf([1, 'A', uuid(1)]);

      const own = await get(mine.token, `?status=all&cursor=${cursor}`);
      const theirs = await get(mine.token, '?status=archived');

      expect(names(own.body)).toEqual(['Mine']);
      expect(theirs.body).toEqual({ items: [], nextCursor: null });
    });

    it('answers 200 with an empty page for a Workspace without Projects, never 403 (AC-4)', async () => {
      const user = await caller();

      const response = await get(user.token);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ items: [], nextCursor: null });
    });
  });

  describe('paging (AC-5)', () => {
    it('follows nextCursor to null with no gap or repeat (AC-5)', async () => {
      const user = await caller();
      for (const [i, name] of ICU_ORDER.entries()) {
        await insertProject({
          workspaceId: user.workspaceId,
          name,
          nameKey: `key-${i}`,
          priority: 2,
          id: uuid(100 - i),
        });
      }
      const seen: string[] = [];
      let cursor: string | null = null;

      for (let guard = 0; guard < 20; guard++) {
        const query: string =
          `?limit=5` + (cursor ? `&cursor=${encodeURIComponent(cursor)}` : '');
        const response = await get(user.token, query);
        expect(response.status).toBe(200);
        expect(response.body.items.length).toBeLessThanOrEqual(5);
        seen.push(...names(response.body));
        cursor = response.body.nextCursor as string | null;
        if (cursor === null) break;
        expect(typeof cursor).toBe('string');
      }

      expect(cursor).toBeNull();
      expect(seen).toEqual(ICU_ORDER);
    });

    it('answers a null nextCursor on a page of exactly limit rows (AC-5)', async () => {
      const user = await caller();
      await seed(user.workspaceId, 'One', 1);
      await seed(user.workspaceId, 'Two', 2);

      const response = await get(user.token, '?limit=2');

      expect(names(response.body)).toEqual(['One', 'Two']);
      expect(response.body.nextCursor).toBeNull();
    });
  });

  describe('invalid input (AC-6)', () => {
    it.each([
      ['0', ['min']],
      ['101', ['max']],
      ['2.5', ['is_int', 'min', 'max']],
      ['abc', ['is_int', 'min', 'max']],
      ['0x10', ['is_int', 'min', 'max']],
      ['1e1', ['is_int', 'min', 'max']],
      ['', ['is_int', 'min', 'max']],
    ])('answers 400 for limit=%j (AC-6)', async (limit, codes) => {
      const user = await caller();

      const response = await get(user.token, `?limit=${limit}`);

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('validation_failed');
      expectCodes(response.body.fieldErrors.limit, codes);
    });

    it.each([
      ['empty', ''],
      ['not base64url', 'a!b'],
      ['not JSON', Buffer.from('{').toString('base64url')],
      ['wrong arity', cursorOf([1, 'a'])],
      ['priority 4', cursorOf([4, 'a', uuid(1)])],
      ['NUL in the name', cursorOf([1, 'a\u0000', uuid(1)])],
      ['non-UUID id', cursorOf([1, 'a', 'x'])],
    ])('answers 400 invalid_cursor for %s (AC-6)', async (_name, cursor) => {
      const user = await caller();

      const response = await get(user.token, `?cursor=${cursor}`);

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('validation_failed');
      expectCodes(response.body.fieldErrors.cursor, ['invalid_cursor']);
    });

    it.each(['workspaceId', 'offset', 'q'])(
      'answers 400 whitelist_validation for the unknown key %s (AC-6)',
      async (key) => {
        const user = await caller();

        const response = await get(user.token, `?${key}=1`);

        expect(response.status).toBe(400);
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

  describe('OpenAPI (AC-1, AC-5)', () => {
    it('describes listProjects with ProjectPageResponseDto, ApiError bodies and a nullable required nextCursor', () => {
      const document = JSON.parse(
        JSON.stringify(buildOpenApiDocument(app)),
      ) as {
        paths: Record<
          string,
          Record<
            string,
            {
              operationId?: string;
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
              properties?: Record<string, Record<string, unknown>>;
            }
          >;
        };
      };

      const operation = document.paths[PROJECTS]?.get;
      const ref = (status: string) =>
        operation?.responses[status]?.content?.['application/json']?.schema
          ?.$ref;
      expect(operation?.operationId).toBe('listProjects');
      expect(ref('200')).toBe('#/components/schemas/ProjectPageResponseDto');
      for (const status of ['400', '401']) {
        expect(ref(status)).toBe('#/components/schemas/ApiError');
      }
      const page = document.components.schemas.ProjectPageResponseDto;
      expect([...(page?.required ?? [])].sort()).toEqual([
        'items',
        'nextCursor',
      ]);
      expect(page?.properties?.nextCursor).toMatchObject({
        type: 'string',
        nullable: true,
      });
      expect(
        (operation?.parameters ?? [])
          .filter((parameter) => parameter.in === 'query')
          .map((parameter) => parameter.name)
          .sort(),
      ).toEqual(['cursor', 'limit', 'status']);
      expect(
        operation?.parameters?.find((p) => p.name === 'limit')?.schema,
      ).toMatchObject({ type: 'integer', minimum: 1, maximum: 100 });
    });
  });
});
