import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { buildOpenApiDocument } from '../src/openapi.js';
import { AccessTokenIssuer } from '../src/modules/identity/application/access-token-issuer.js';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import { goalRowsOf, insertGoal } from './support/goal-fixtures.js';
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

describe('POST /api/v1/goals (e2e, US-03-01-api)', () => {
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

  /** A user with a Workspace, an Active Project and a real access token from sign-in. */
  async function caller(options: { archived?: boolean } = {}) {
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
      archived: options.archived,
    });
    return { ...user, projectId, token: response.body.accessToken as string };
  }

  const post = (token: string | undefined, body: unknown) => {
    const call = request(app.getHttpServer()).post(GOALS);
    return (token ? call.set('Authorization', `Bearer ${token}`) : call).send(
      body as object,
    );
  };

  const validOf = (user: { projectId: string }) => ({
    projectId: user.projectId,
    name: 'Run',
    priority: 'P1',
  });

  describe('create (AC-1)', () => {
    it('answers 201 with the Goal, no Location, and stores one row of the caller Workspace', async () => {
      const user = await caller();

      const response = await post(user.token, {
        ...validOf(user),
        description: 'Notes',
        priority: 'P2',
        deadline: '2026-06-15',
      });

      expect(response.status).toBe(201);
      expect(response.headers.location).toBeUndefined();
      expect(response.body).toEqual({
        id: expect.any(String),
        projectId: user.projectId,
        name: 'Run',
        description: 'Notes',
        priority: 'P2',
        status: 'active',
        archived: false,
        progress: 0,
        deadline: '2026-06-15',
        version: 1,
        createdAt: expect.stringMatching(
          /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,
        ),
      });
      expect(response.body).not.toHaveProperty('nameKey');
      expect(response.body).not.toHaveProperty('workspaceId');
      const rows = await goalRowsOf(user.projectId);
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({
        id: response.body.id,
        workspace_id: user.workspaceId,
        project_id: user.projectId,
        name: 'Run',
        name_key: 'run',
        priority: 2,
        status: 'active',
        archived_at: null,
        progress: 0,
        deadline: '2026-06-15',
        version: 1,
      });
      expect(rows[0]!.updated_at).toBeInstanceOf(Date);
    });

    it('answers null for an absent description and deadline and stores the normalized name', async () => {
      const user = await caller();

      const response = await post(user.token, {
        ...validOf(user),
        name: '  Café \t  Run ',
      });

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        name: 'Café Run',
        description: null,
        deadline: null,
      });
      expect((await goalRowsOf(user.projectId))[0]).toMatchObject({
        name: 'Café Run',
        description: null,
        deadline: null,
      });
    });

    it.each([[''], ['   '], [null]])(
      'stores the description %j as null and the deadline null as null',
      async (description) => {
        const user = await caller();

        const response = await post(user.token, {
          ...validOf(user),
          description,
          deadline: null,
        });

        expect(response.status).toBe(201);
        expect(response.body.description).toBeNull();
        expect(response.body.deadline).toBeNull();
      },
    );

    it.each(['1999-12-31', '0001-01-01', '9999-12-31', '2028-02-29'])(
      'accepts and echoes the deadline %s',
      async (deadline) => {
        const user = await caller();

        const response = await post(user.token, { ...validOf(user), deadline });

        expect(response.status).toBe(201);
        expect(response.body.deadline).toBe(deadline);
        expect((await goalRowsOf(user.projectId))[0]!.deadline).toBe(deadline);
      },
    );
  });

  describe('validation (AC-2)', () => {
    it.each([
      ['name too short', { name: 'A' }, 'name', 'min_length'],
      ['name too long', { name: 'a'.repeat(101) }, 'name', 'max_length'],
      [
        'name with a control character',
        { name: 'Al\u0000' },
        'name',
        'control_characters',
      ],
      ['name not a string', { name: 5 }, 'name', 'is_string'],
      ['priority unknown', { priority: 'P4' }, 'priority', 'is_in'],
      ['priority lower case', { priority: 'p1' }, 'priority', 'is_in'],
      [
        'description too long',
        { description: 'a'.repeat(1001) },
        'description',
        'max_length',
      ],
      [
        'description with U+0000',
        { description: 'a\u0000b' },
        'description',
        'control_characters',
      ],
      [
        'description not a string',
        { description: 5 },
        'description',
        'is_string',
      ],
      [
        'deadline an impossible date',
        { deadline: '2026-02-30' },
        'deadline',
        'calendar_date',
      ],
      ['deadline empty', { deadline: '' }, 'deadline', 'calendar_date'],
      [
        'deadline a date-time',
        { deadline: '2026-01-01T00:00:00Z' },
        'deadline',
        'calendar_date',
      ],
      [
        'deadline a number',
        { deadline: 20260101 },
        'deadline',
        'calendar_date',
      ],
      ['projectId not a UUID', { projectId: 'x' }, 'projectId', 'is_uuid'],
    ])(
      'answers 400 on %s and creates nothing',
      async (_name, patch, field, code) => {
        const user = await caller();

        const response = await post(user.token, { ...validOf(user), ...patch });

        expect(response.status).toBe(400);
        expect(response.body.code).toBe('validation_failed');
        expect(response.body.fieldErrors[field]).toContain(code);
        expect(await goalRowsOf(user.projectId)).toEqual([]);
      },
    );

    it.each([
      ['name', 'is_string'],
      ['priority', 'is_in'],
      ['projectId', 'is_uuid'],
    ])('answers 400 when %s is missing', async (field, code) => {
      const user = await caller();
      const { [field]: _omitted, ...body } = validOf(user) as Record<
        string,
        unknown
      >;

      const response = await post(user.token, body);

      expect(response.status).toBe(400);
      expect(response.body.fieldErrors[field]).toContain(code);
      expect(await goalRowsOf(user.projectId)).toEqual([]);
    });

    it('reports every failing field at once', async () => {
      const user = await caller();

      const response = await post(user.token, {
        projectId: user.projectId,
        name: 'A',
        priority: 'P9',
        deadline: 'x',
      });

      expect(response.status).toBe(400);
      expect(Object.keys(response.body.fieldErrors).sort()).toEqual([
        'deadline',
        'name',
        'priority',
      ]);
    });

    it.each([
      ['workspaceId', randomUUID()],
      ['status', 'completed'],
      ['progress', 50],
      ['archived', true],
      ['version', 3],
    ])(
      'refuses the unknown field %s with whitelist_validation',
      async (key, value) => {
        const user = await caller();

        const response = await post(user.token, {
          ...validOf(user),
          [key]: value,
        });

        expect(response.status).toBe(400);
        expect(response.body.code).toBe('validation_failed');
        expect(response.body.fieldErrors[key]).toContain(
          'whitelist_validation',
        );
        expect(await goalRowsOf(user.projectId)).toEqual([]);
      },
    );

    it('answers 400 without fieldErrors when the body is not an object', async () => {
      const user = await caller();

      const response = await post(user.token, []);

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ code: 'validation_failed' });
    });
  });

  describe('name uniqueness (AC-3)', () => {
    it.each([[' run '], ['RUN'], ['Run ']])(
      'answers 409 goal_name_taken for %j after Run, and a repeat gets the same answer',
      async (name) => {
        const user = await caller();
        expect((await post(user.token, validOf(user))).status).toBe(201);

        for (const _attempt of [1, 2]) {
          const response = await post(user.token, { ...validOf(user), name });

          expect(response.status).toBe(409);
          expect(response.body).toEqual({
            code: 'goal_name_taken',
            fieldErrors: { name: ['goal_name_taken'] },
          });
        }
        expect(await goalRowsOf(user.projectId)).toHaveLength(1);
      },
    );

    it('treats NFC and NFD forms as one name', async () => {
      const user = await caller();
      expect(
        (await post(user.token, { ...validOf(user), name: 'Café' })).status,
      ).toBe(201);

      const response = await post(user.token, {
        ...validOf(user),
        name: 'Café',
      });

      expect(response.status).toBe(409);
      expect(response.body.code).toBe('goal_name_taken');
    });

    it('treats the apostrophe variants as one name', async () => {
      const user = await caller();
      expect(
        (await post(user.token, { ...validOf(user), name: "Здоров'я" })).status,
      ).toBe(201);

      for (const apostrophe of ['’', 'ʼ']) {
        const response = await post(user.token, {
          ...validOf(user),
          name: `Здоров${apostrophe}я`,
        });
        expect(response.status).toBe(409);
      }
      expect(await goalRowsOf(user.projectId)).toHaveLength(1);
    });

    it("answers 409 goal_name_taken for an archived Goal's name", async () => {
      const user = await caller();
      await insertGoal({
        workspaceId: user.workspaceId,
        projectId: user.projectId,
        name: 'Run',
        nameKey: 'run',
        priority: 1,
        archived: true,
      });

      const response = await post(user.token, validOf(user));

      expect(response.status).toBe(409);
      expect(response.body.code).toBe('goal_name_taken');
      expect(await goalRowsOf(user.projectId)).toHaveLength(1);
    });

    it('accepts the same name in another Project of the caller', async () => {
      const user = await caller();
      const other = await insertProject({
        workspaceId: user.workspaceId,
        name: 'Work',
        nameKey: 'work',
        priority: 2,
      });
      expect((await post(user.token, validOf(user))).status).toBe(201);

      const response = await post(user.token, {
        ...validOf(user),
        projectId: other,
      });

      expect(response.status).toBe(201);
      expect(response.body.projectId).toBe(other);
    });

    it('answers one 201 and one 409 for two concurrent creates of one name', async () => {
      const user = await caller();

      const responses = await Promise.all([
        post(user.token, validOf(user)),
        post(user.token, validOf(user)),
      ]);

      expect(
        responses.map((response) => response.status).sort((a, b) => a - b),
      ).toEqual([201, 409]);
      expect(await goalRowsOf(user.projectId)).toHaveLength(1);
    });
  });

  describe('the Project (AC-5)', () => {
    it('answers 404 project_not_found for an unknown Project', async () => {
      const user = await caller();

      const response = await post(user.token, {
        ...validOf(user),
        projectId: randomUUID(),
      });

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ code: 'project_not_found' });
    });

    it("answers 403 forbidden for another Workspace's Project and creates nothing", async () => {
      const user = await caller();
      const owner = await caller();

      const response = await post(user.token, {
        ...validOf(user),
        projectId: owner.projectId,
      });

      expect(response.status).toBe(403);
      expect(response.body).toEqual({ code: 'forbidden' });
      expect(await goalRowsOf(owner.projectId)).toEqual([]);
    });

    it('answers 409 project_archived without fieldErrors and creates nothing', async () => {
      const user = await caller({ archived: true });

      const response = await post(user.token, validOf(user));

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: 'project_archived' });
      expect(await goalRowsOf(user.projectId)).toEqual([]);
    });

    it('answers project_archived, not goal_name_taken, for a taken name under an Archived Project', async () => {
      const user = await caller({ archived: true });
      await insertGoal({
        workspaceId: user.workspaceId,
        projectId: user.projectId,
        name: 'Run',
        nameKey: 'run',
        priority: 1,
      });

      const response = await post(user.token, validOf(user));

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: 'project_archived' });
      expect(await goalRowsOf(user.projectId)).toHaveLength(1);
    });
  });

  describe('authentication (AC-7)', () => {
    it.each([
      ['no Authorization header', undefined],
      ['a garbage bearer token', 'not-a-jwt'],
    ])(
      'answers 401 session_invalid with %s and creates nothing',
      async (_n, token) => {
        const user = await caller();

        const response = await post(token, validOf(user));

        expect(response.status).toBe(401);
        expect(response.body).toEqual({ code: 'session_invalid' });
        expect(await goalRowsOf(user.projectId)).toEqual([]);
      },
    );

    it('answers 401 before it validates an invalid body', async () => {
      const response = await post(undefined, { name: 5, workspaceId: 'x' });

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ code: 'session_invalid' });
    });

    it('answers 401 session_expired for a session past its absolute limit and creates nothing', async () => {
      const user = await caller();
      await setSessionGeneration(user.id, 1);
      const sessionId = await insertSession({
        userId: user.id,
        generation: 1,
        createdAt: START,
        absoluteExpiresAt: new Date(START.getTime() + 600_000),
        lastActivityAt: START,
      });
      const token = (
        await app
          .get(AccessTokenIssuer, { strict: false })
          .issue({ userId: user.id, sessionId, generation: 1 }, START)
      ).token;
      clock.set(new Date(START.getTime() + 600_000));

      const response = await post(token, validOf(user));

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ code: 'session_expired' });
      expect(await goalRowsOf(user.projectId)).toEqual([]);
    });
  });

  describe('OpenAPI (AC-1)', () => {
    it('describes POST /api/v1/goals as createGoal with GoalResponseDto and ApiError bodies', () => {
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
              responses: Record<
                string,
                {
                  headers?: Record<string, unknown>;
                  content?: Record<string, { schema?: { $ref?: string } }>;
                }
              >;
            }
          >
        >;
        components: {
          schemas: Record<string, { properties?: Record<string, unknown> }>;
        };
      };

      const operation = document.paths[GOALS]?.post;
      expect(operation?.operationId).toBe('createGoal');
      expect(operation?.tags).toEqual(['goals']);
      const ref = (status: string) =>
        operation?.responses[status]?.content?.['application/json']?.schema
          ?.$ref;
      expect(ref('201')).toBe('#/components/schemas/GoalResponseDto');
      expect(operation?.responses['201']?.headers?.Location).toBeUndefined();
      for (const status of ['400', '401', '403', '404', '409']) {
        expect(ref(status)).toBe('#/components/schemas/ApiError');
      }
      expect(
        Object.keys(
          document.components.schemas.GoalResponseDto?.properties ?? {},
        ).sort(),
      ).toEqual([
        'archived',
        'createdAt',
        'deadline',
        'description',
        'id',
        'name',
        'priority',
        'progress',
        'projectId',
        'status',
        'version',
      ]);
      expect(
        Object.keys(
          document.components.schemas.CreateGoalRequestDto?.properties ?? {},
        ).sort(),
      ).toEqual(['deadline', 'description', 'name', 'priority', 'projectId']);
    });
  });
});
