import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { buildOpenApiDocument } from '../src/openapi.js';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import { cleanIdentity, closeIdentityDb } from './support/identity-fixtures.js';
import {
  createUserWithWorkspace,
  projectRowsOf,
} from './support/project-fixtures.js';
import { uniqueClientIp } from './support/throttle-fixtures.js';

const PROJECTS = '/api/v1/projects';
const valid = { name: 'Health', priority: 'P1' };

describe('POST /api/v1/projects (e2e, US-02-01-api)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createE2eApp({
      clock: new FakeClock(),
      hasher: new FakePasswordHasher(),
    });
  });

  afterAll(async () => {
    await cleanIdentity();
    await closeIdentityDb();
    await app?.close();
  });

  afterEach(cleanIdentity);

  /** A user with a Workspace and a real access token from sign-in (FakePasswordHasher accepts `pw`). */
  async function caller() {
    const user = await createUserWithWorkspace();
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/sign-in')
      .set('X-Client-Ip', uniqueClientIp())
      .send({ email: user.email, password: 'pw' });
    expect(response.status).toBe(200);
    return { ...user, token: response.body.accessToken as string };
  }

  const post = (token: string | undefined, body: unknown) => {
    const call = request(app.getHttpServer()).post(PROJECTS);
    return (token ? call.set('Authorization', `Bearer ${token}`) : call).send(
      body as object,
    );
  };

  describe('create (AC-1)', () => {
    it('answers 201 with the Project and stores it in the caller Workspace', async () => {
      const user = await caller();

      const response = await post(user.token, {
        name: 'Health',
        description: 'Notes',
        priority: 'P2',
      });

      expect(response.status).toBe(201);
      expect(response.body).toEqual({
        id: expect.any(String),
        name: 'Health',
        description: 'Notes',
        priority: 'P2',
        status: 'active',
        version: 1,
        createdAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T.*Z$/),
      });
      const rows = await projectRowsOf(user.workspaceId);
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({
        id: response.body.id,
        name: 'Health',
        name_key: 'health',
        priority: 2,
        version: 1,
        archived_at: null,
      });
    });

    it('stores the normalized name and an absent description as null (AC-2, AC-3)', async () => {
      const user = await caller();

      const response = await post(user.token, {
        name: '  Café \t  Plan ',
        priority: 'P3',
      });

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        name: 'Café Plan',
        description: null,
        priority: 'P3',
      });
      expect((await projectRowsOf(user.workspaceId))[0]!.name).toBe(
        'Café Plan',
      );
    });

    it.each([[''], ['   '], [null]])(
      'stores the description %j as null (AC-3)',
      async (description) => {
        const user = await caller();

        const response = await post(user.token, { ...valid, description });

        expect(response.status).toBe(201);
        expect(response.body.description).toBeNull();
        expect(
          (await projectRowsOf(user.workspaceId))[0]!.description,
        ).toBeNull();
      },
    );

    it('trims the description at the ends and keeps line breaks (AC-3)', async () => {
      const user = await caller();

      const response = await post(user.token, {
        ...valid,
        description: ' one\ntwo\t ',
      });

      expect(response.status).toBe(201);
      expect(response.body.description).toBe('one\ntwo');
    });
  });

  describe('validation (AC-2, AC-3, AC-7)', () => {
    it.each([
      ['name too short', { name: 'A', priority: 'P1' }, 'name', 'min_length'],
      [
        'name too long',
        { name: 'a'.repeat(101), priority: 'P1' },
        'name',
        'max_length',
      ],
      [
        'name with a control character',
        { name: 'Al\u0000', priority: 'P1' },
        'name',
        'control_characters',
      ],
      ['name missing', { priority: 'P1' }, 'name', 'is_string'],
      ['name not a string', { name: 5, priority: 'P1' }, 'name', 'is_string'],
      ['priority missing', { name: 'Health' }, 'priority', 'is_in'],
      [
        'priority unknown',
        { name: 'Health', priority: 'P4' },
        'priority',
        'is_in',
      ],
      [
        'description too long',
        { ...valid, description: 'a'.repeat(1001) },
        'description',
        'max_length',
      ],
      [
        'description with U+0000 (AC-7)',
        { ...valid, description: 'a\u0000b' },
        'description',
        'control_characters',
      ],
      [
        'description not a string',
        { ...valid, description: 5 },
        'description',
        'is_string',
      ],
    ])(
      'answers 400 on %s and creates nothing',
      async (_name, body, field, code) => {
        const user = await caller();

        const response = await post(user.token, body);

        expect(response.status).toBe(400);
        expect(response.body.code).toBe('validation_failed');
        expect(response.body.fieldErrors[field]).toContain(code);
        expect(await projectRowsOf(user.workspaceId)).toEqual([]);
      },
    );

    it('answers 400 without fieldErrors when the body is not an object (AC-2)', async () => {
      const user = await caller();

      const response = await post(user.token, []);

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ code: 'validation_failed' });
    });
  });

  describe('name uniqueness (AC-4)', () => {
    it.each([[' health '], ['HEALTH'], ['Health ']])(
      'answers 409 project_name_taken for %j after Health',
      async (name) => {
        const user = await caller();
        expect((await post(user.token, valid)).status).toBe(201);

        const response = await post(user.token, { ...valid, name });

        expect(response.status).toBe(409);
        expect(response.body).toEqual({
          code: 'project_name_taken',
          fieldErrors: { name: ['project_name_taken'] },
        });
        expect(await projectRowsOf(user.workspaceId)).toHaveLength(1);
      },
    );

    it('treats the apostrophe variants as one name', async () => {
      const user = await caller();
      expect(
        (await post(user.token, { ...valid, name: "Здоров'я" })).status,
      ).toBe(201);

      for (const apostrophe of ['’', 'ʼ']) {
        const response = await post(user.token, {
          ...valid,
          name: `Здоров${apostrophe}я`,
        });
        expect(response.status).toBe(409);
      }
      expect(await projectRowsOf(user.workspaceId)).toHaveLength(1);
    });

    it('answers one 201 and one 409 for two concurrent creates of one name', async () => {
      const user = await caller();

      const responses = await Promise.all([
        post(user.token, valid),
        post(user.token, valid),
      ]);

      expect(
        responses.map((response) => response.status).sort((a, b) => a - b),
      ).toEqual([201, 409]);
      expect(await projectRowsOf(user.workspaceId)).toHaveLength(1);
    });

    it('accepts the same name for a user of another Workspace', async () => {
      const first = await caller();
      const second = await caller();
      expect((await post(first.token, valid)).status).toBe(201);

      const response = await post(second.token, valid);

      expect(response.status).toBe(201);
      expect(await projectRowsOf(first.workspaceId)).toHaveLength(1);
      expect(await projectRowsOf(second.workspaceId)).toHaveLength(1);
    });
  });

  describe('Workspace from the session (AC-1, AC-6)', () => {
    it('refuses a client Workspace id and creates nothing', async () => {
      const user = await caller();
      const other = await caller();

      const response = await post(user.token, {
        ...valid,
        workspaceId: other.workspaceId,
      });

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('validation_failed');
      expect(response.body.fieldErrors.workspaceId).toContain(
        'whitelist_validation',
      );
      expect(await projectRowsOf(user.workspaceId)).toEqual([]);
      expect(await projectRowsOf(other.workspaceId)).toEqual([]);
    });

    it('refuses any other unknown property', async () => {
      const user = await caller();

      const response = await post(user.token, { ...valid, status: 'archived' });

      expect(response.status).toBe(400);
      expect(response.body.fieldErrors.status).toContain(
        'whitelist_validation',
      );
      expect(await projectRowsOf(user.workspaceId)).toEqual([]);
    });
  });

  describe('authentication (AC-5)', () => {
    it.each([
      ['no Authorization header', undefined],
      ['a garbage bearer token', 'not-a-jwt'],
    ])(
      'answers 401 session_invalid with %s and creates nothing',
      async (_name, token) => {
        const user = await caller();

        const response = await post(token, valid);

        expect(response.status).toBe(401);
        expect(response.body).toEqual({ code: 'session_invalid' });
        expect(await projectRowsOf(user.workspaceId)).toEqual([]);
      },
    );
  });

  describe('OpenAPI (AC-1)', () => {
    it('describes POST /api/v1/projects with ProjectResponseDto and ApiError bodies', () => {
      const document = JSON.parse(
        JSON.stringify(buildOpenApiDocument(app)),
      ) as {
        paths: Record<
          string,
          Record<
            string,
            {
              operationId?: string;
              responses: Record<
                string,
                { content?: Record<string, { schema?: { $ref?: string } }> }
              >;
            }
          >
        >;
        components: {
          schemas: Record<string, { properties?: Record<string, unknown> }>;
        };
      };

      const operation = document.paths[PROJECTS]?.post;
      expect(operation?.operationId).toBe('createProject');
      const ref = (status: string) =>
        operation?.responses[status]?.content?.['application/json']?.schema
          ?.$ref;
      expect(ref('201')).toBe('#/components/schemas/ProjectResponseDto');
      for (const status of ['400', '401', '409']) {
        expect(ref(status)).toBe('#/components/schemas/ApiError');
      }
      expect(
        Object.keys(
          document.components.schemas.ProjectResponseDto?.properties ?? {},
        ).sort(),
      ).toEqual([
        'createdAt',
        'description',
        'id',
        'name',
        'priority',
        'status',
        'version',
      ]);
      expect(document.components.schemas.CreateProjectRequestDto).toBeDefined();
    });
  });
});
