import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import type { INestApplication } from '@nestjs/common';
import { buildOpenApiDocument } from '../src/openapi.js';
import { createE2eApp } from './support/e2e-app.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';

interface Operation {
  parameters?: { name: string; in: string; required?: boolean }[];
  responses: Record<
    string,
    {
      description?: string;
      content?: Record<string, { schema?: { $ref?: string } }>;
      headers?: Record<
        string,
        { schema?: { type?: string; minimum?: number } }
      >;
    }
  >;
}
interface Document {
  paths: Record<string, Record<string, Operation>>;
  components: { schemas: Record<string, unknown> };
}

describe('OpenAPI document (e2e, F15)', () => {
  let app: INestApplication;
  let document: Document;

  beforeAll(async () => {
    app = await createE2eApp({
      hasher: new FakePasswordHasher(),
      extraImports: [],
    });
    document = JSON.parse(
      JSON.stringify(buildOpenApiDocument(app)),
    ) as Document;
  });

  afterAll(async () => {
    await app?.close();
  });

  const schemaRef = (status: string): string | undefined =>
    document.paths['/api/v1/auth/sign-in']?.post?.responses[status]?.content?.[
      'application/json'
    ]?.schema?.$ref;

  it('describes sign-in: 200 SignInResponseDto, 400 and 401 ApiError', () => {
    expect(document.paths['/api/v1/auth/sign-in']?.post).toBeDefined();
    expect(schemaRef('200')).toBe('#/components/schemas/SignInResponseDto');
    expect(schemaRef('400')).toBe('#/components/schemas/ApiError');
    expect(schemaRef('401')).toBe('#/components/schemas/ApiError');
  });

  it('describes the sign-in 429 as ApiError with an integer Retry-After header (US-01-12-api AC-1)', () => {
    const response =
      document.paths['/api/v1/auth/sign-in']?.post?.responses['429'];

    expect(schemaRef('429')).toBe('#/components/schemas/ApiError');
    expect(response?.headers?.['Retry-After']?.schema).toMatchObject({
      type: 'integer',
    });
  });

  it('describes sign-in with an optional X-Client-Ip header parameter (US-01-12-api AC-2)', () => {
    const parameters =
      document.paths['/api/v1/auth/sign-in']?.post?.parameters ?? [];

    const header = parameters.find(
      (parameter) =>
        parameter.name === 'X-Client-Ip' && parameter.in === 'header',
    );
    expect(header).toBeDefined();
    expect(header?.required ?? false).toBe(false);
  });

  it('describes POST /api/v1/auth/refresh as refreshSession with a no-store SignInResponseDto and ApiError failures, without security or X-Client-Ip (AC-1, AC-6)', () => {
    const operation = document.paths['/api/v1/auth/refresh']?.post as
      | (Operation & {
          operationId?: string;
          security?: unknown[];
          requestBody?: {
            content?: Record<string, { schema?: { $ref?: string } }>;
          };
        })
      | undefined;
    const schemaOf = (status: string) =>
      operation?.responses[status]?.content?.['application/json']?.schema?.$ref;

    expect(operation?.operationId).toBe('refreshSession');
    expect(
      operation?.requestBody?.content?.['application/json']?.schema?.$ref,
    ).toBe('#/components/schemas/RefreshSessionRequestDto');
    expect(schemaOf('200')).toBe('#/components/schemas/SignInResponseDto');
    expect(operation?.responses['200']?.headers?.['Cache-Control']).toEqual({
      schema: { type: 'string', enum: ['no-store'] },
    });
    expect(schemaOf('400')).toBe('#/components/schemas/ApiError');
    expect(schemaOf('401')).toBe('#/components/schemas/ApiError');
    expect(operation?.security ?? []).toEqual([]);
    expect(
      (operation?.parameters ?? []).some(
        (parameter) => parameter.name === 'X-Client-Ip',
      ),
    ).toBe(false);
  });

  it('describes POST /api/v1/auth/sign-out as signOut with a RefreshSessionRequestDto body, an empty 204 and an ApiError 400, without 401, security or X-Client-Ip (US-01-05-api AC-1, AC-4)', () => {
    const operation = document.paths['/api/v1/auth/sign-out']?.post as
      | (Operation & {
          operationId?: string;
          security?: unknown[];
          requestBody?: {
            content?: Record<string, { schema?: { $ref?: string } }>;
          };
        })
      | undefined;

    expect(operation?.operationId).toBe('signOut');
    expect(
      operation?.requestBody?.content?.['application/json']?.schema?.$ref,
    ).toBe('#/components/schemas/RefreshSessionRequestDto');
    expect(operation?.responses['204']).toBeDefined();
    expect(operation?.responses['204']?.content).toBeUndefined();
    expect(
      operation?.responses['400']?.content?.['application/json']?.schema?.$ref,
    ).toBe('#/components/schemas/ApiError');
    expect(operation?.responses['401']).toBeUndefined();
    expect(operation?.security ?? []).toEqual([]);
    expect(
      (operation?.parameters ?? []).some(
        (parameter) => parameter.name === 'X-Client-Ip',
      ),
    ).toBe(false);
  });

  it('describes POST /api/v1/auth/verify-email as verifyEmail with a VerifyEmailRequestDto body, an empty 204, and ApiError 400 and 422, without security, 401 or X-Client-Ip (US-01-06-api AC-4, AC-5)', () => {
    const operation = document.paths['/api/v1/auth/verify-email']?.post as
      | (Operation & {
          operationId?: string;
          tags?: string[];
          security?: unknown[];
          requestBody?: {
            content?: Record<string, { schema?: { $ref?: string } }>;
          };
        })
      | undefined;

    expect(operation?.operationId).toBe('verifyEmail');
    expect(operation?.tags).toEqual(['auth']);
    expect(
      operation?.requestBody?.content?.['application/json']?.schema?.$ref,
    ).toBe('#/components/schemas/VerifyEmailRequestDto');
    expect(operation?.responses['204']).toBeDefined();
    expect(operation?.responses['204']?.content).toBeUndefined();
    for (const status of ['400', '422']) {
      expect(
        operation?.responses[status]?.content?.['application/json']?.schema
          ?.$ref,
      ).toBe('#/components/schemas/ApiError');
    }
    expect(operation?.responses['401']).toBeUndefined();
    expect(operation?.security ?? []).toEqual([]);
    expect(
      (operation?.parameters ?? []).some(
        (parameter) => parameter.name === 'X-Client-Ip',
      ),
    ).toBe(false);
  });

  it('publishes no GET verify-email operation (US-01-06-api AC-4)', () => {
    expect(document.paths['/api/v1/auth/verify-email']?.post).toBeDefined();
    expect(document.paths['/api/v1/auth/verify-email']?.get).toBeUndefined();
  });

  it('defines VerifyEmailRequestDto with a required token of maxLength 1024 (US-01-06-api AC-5)', () => {
    const schema = document.components.schemas['VerifyEmailRequestDto'] as {
      properties: Record<string, unknown>;
      required: string[];
    };

    expect(schema.properties['token']).toMatchObject({
      type: 'string',
      maxLength: 1024,
    });
    expect(schema.required).toEqual(['token']);
  });

  it('defines RefreshSessionRequestDto with a required refreshToken of maxLength 1024 (AC-6)', () => {
    const schema = document.components.schemas['RefreshSessionRequestDto'] as {
      properties: Record<string, unknown>;
      required: string[];
    };

    expect(schema.properties['refreshToken']).toMatchObject({
      type: 'string',
      maxLength: 1024,
    });
    expect(schema.required).toEqual(['refreshToken']);
  });

  it('describes POST /api/v1/auth/register as register: 201 RegisterResponseDto, 400, 409 and 429 ApiError with an integer Retry-After, an optional X-Client-Ip and no security (US-01-03-api AC-1, AC-3, AC-4)', () => {
    const operation = document.paths['/api/v1/auth/register']?.post as
      | (Operation & {
          operationId?: string;
          security?: unknown[];
          requestBody?: {
            content?: Record<string, { schema?: { $ref?: string } }>;
          };
        })
      | undefined;
    const schemaOf = (status: string) =>
      operation?.responses[status]?.content?.['application/json']?.schema?.$ref;

    expect(operation?.operationId).toBe('register');
    expect(
      operation?.requestBody?.content?.['application/json']?.schema?.$ref,
    ).toBe('#/components/schemas/RegisterRequestDto');
    expect(schemaOf('201')).toBe('#/components/schemas/RegisterResponseDto');
    expect(schemaOf('400')).toBe('#/components/schemas/ApiError');
    expect(schemaOf('409')).toBe('#/components/schemas/ApiError');
    expect(schemaOf('429')).toBe('#/components/schemas/ApiError');
    expect(
      operation?.responses['429']?.headers?.['Retry-After']?.schema,
    ).toMatchObject({ type: 'integer' });
    const header = (operation?.parameters ?? []).find(
      (parameter) =>
        parameter.name === 'X-Client-Ip' && parameter.in === 'header',
    );
    expect(header).toBeDefined();
    expect(header?.required ?? false).toBe(false);
    expect(operation?.security ?? []).toEqual([]);
  });

  it('defines RegisterRequestDto with the five required fields and the documented bounds (US-01-03-api AC-2)', () => {
    const schema = document.components.schemas['RegisterRequestDto'] as {
      properties: Record<string, Record<string, unknown>>;
      required: string[];
    };

    expect([...schema.required].sort()).toEqual([
      'acceptTerms',
      'email',
      'fullName',
      'password',
      'passwordConfirmation',
    ]);
    expect(schema.properties['fullName']).toMatchObject({
      type: 'string',
      minLength: 2,
      maxLength: 100,
    });
    expect(schema.properties['email']).toMatchObject({
      type: 'string',
      maxLength: 254,
    });
    expect(schema.properties['email']?.['pattern']).toEqual(expect.any(String));
    expect(schema.properties['password']).toMatchObject({
      type: 'string',
      minLength: 8,
      maxLength: 128,
    });
    expect(schema.properties['acceptTerms']).toMatchObject({
      type: 'boolean',
      enum: [true],
    });
    expect(schema.properties['timeZone']).toMatchObject({ type: 'string' });
    expect(schema.properties['locale']).toMatchObject({
      type: 'string',
      enum: ['en', 'uk'],
    });
  });

  it('defines RegisterResponseDto with the four sign-in credential fields (US-01-03-api AC-1)', () => {
    const schema = document.components.schemas['RegisterResponseDto'] as {
      required: string[];
    };

    expect([...schema.required].sort()).toEqual([
      'accessToken',
      'accessTokenExpiresAt',
      'refreshToken',
      'sessionExpiresAt',
    ]);
  });

  it('defines ApiError with a required code and string-array fieldErrors', () => {
    expect(document.components.schemas.ApiError).toMatchObject({
      type: 'object',
      required: ['code'],
      properties: {
        code: { type: 'string' },
        fieldErrors: {
          type: 'object',
          additionalProperties: { type: 'array', items: { type: 'string' } },
        },
      },
    });
  });

  it('describes GET /api/v1/account as getAccount with a no-store 200, 401 ApiError and bearer security (US-01-13-api AC-1)', () => {
    const operation = document.paths['/api/v1/account']?.get as
      | (Operation & {
          operationId?: string;
          security?: Record<string, unknown>[];
        })
      | undefined;

    expect(operation?.operationId).toBe('getAccount');
    expect(
      operation?.responses['200']?.content?.['application/json']?.schema?.$ref,
    ).toBe('#/components/schemas/AccountResponseDto');
    expect(operation?.responses['200']?.headers?.['Cache-Control']).toEqual({
      schema: { type: 'string', enum: ['no-store'] },
    });
    expect(
      operation?.responses['401']?.content?.['application/json']?.schema?.$ref,
    ).toBe('#/components/schemas/ApiError');
    expect(operation?.security?.some((entry) => 'bearer' in entry)).toBe(true);
  });

  it('describes POST /api/v1/auth/password-reset as requestPasswordReset with a RequestPasswordResetDto body, an empty 204, ApiError 400 and 429 with an integer Retry-After, an optional X-Client-Ip and no security (US-01-09-api AC-1, AC-6, AC-7)', () => {
    const operation = document.paths['/api/v1/auth/password-reset']?.post as
      | (Operation & {
          operationId?: string;
          security?: unknown[];
          requestBody?: {
            content?: Record<string, { schema?: { $ref?: string } }>;
          };
        })
      | undefined;

    expect(operation?.operationId).toBe('requestPasswordReset');
    expect(
      operation?.requestBody?.content?.['application/json']?.schema?.$ref,
    ).toBe('#/components/schemas/RequestPasswordResetDto');
    expect(operation?.responses['204']).toBeDefined();
    expect(operation?.responses['204']?.content).toBeUndefined();
    for (const status of ['400', '429']) {
      expect(
        operation?.responses[status]?.content?.['application/json']?.schema
          ?.$ref,
      ).toBe('#/components/schemas/ApiError');
    }
    expect(
      operation?.responses['429']?.headers?.['Retry-After']?.schema,
    ).toMatchObject({ type: 'integer', minimum: 1 });
    const header = (operation?.parameters ?? []).find(
      (parameter) =>
        parameter.name === 'X-Client-Ip' && parameter.in === 'header',
    );
    expect(header).toBeDefined();
    expect(header?.required ?? false).toBe(false);
    expect(operation?.security ?? []).toEqual([]);
  });

  it('describes POST /api/v1/account/verification-email as requestVerificationEmail with bearer security, an optional locale body, an empty 204 and ApiError 400, 401, 409 and 429 (US-01-14-api AC-1 to AC-5)', () => {
    const operation = document.paths['/api/v1/account/verification-email']
      ?.post as
      | (Operation & {
          operationId?: string;
          tags?: string[];
          security?: Record<string, unknown>[];
          requestBody?: {
            required?: boolean;
            content?: Record<string, { schema?: { $ref?: string } }>;
          };
        })
      | undefined;

    expect(operation?.operationId).toBe('requestVerificationEmail');
    expect(operation?.tags).toEqual(['account']);
    expect(operation?.security?.some((entry) => 'bearer' in entry)).toBe(true);
    expect(
      operation?.requestBody?.content?.['application/json']?.schema?.$ref,
    ).toBe('#/components/schemas/RequestVerificationEmailDto');
    expect(operation?.responses['204']).toBeDefined();
    expect(operation?.responses['204']?.content).toBeUndefined();
    for (const status of ['400', '401', '409', '429']) {
      expect(
        operation?.responses[status]?.content?.['application/json']?.schema
          ?.$ref,
      ).toBe('#/components/schemas/ApiError');
    }
    expect(
      operation?.responses['429']?.headers?.['Retry-After']?.schema,
    ).toMatchObject({
      type: 'integer',
      minimum: 1,
    });
    expect(
      (operation?.parameters ?? []).find(
        (parameter) => parameter.name === 'X-Client-Ip',
      ),
    ).toMatchObject({ in: 'header', required: false });
  });

  it('defines RequestVerificationEmailDto with an optional en/uk locale only (US-01-14-api AC-1, AC-4)', () => {
    const schema = document.components.schemas[
      'RequestVerificationEmailDto'
    ] as
      | {
          properties?: Record<string, { enum?: string[] }>;
          required?: string[];
        }
      | undefined;

    expect(Object.keys(schema?.properties ?? {})).toEqual(['locale']);
    expect(schema?.properties?.['locale']?.enum).toEqual(['en', 'uk']);
    expect(schema?.required ?? []).toEqual([]);
  });

  it('defines AccountResponseDto with exactly fullName, email and emailVerified, all required (US-01-13-api AC-1)', () => {
    expect(document.components.schemas['AccountResponseDto']).toMatchObject({
      type: 'object',
      properties: {
        fullName: { type: 'string' },
        email: { type: 'string' },
        emailVerified: { type: 'boolean' },
      },
    });
    const schema = document.components.schemas['AccountResponseDto'] as {
      properties: Record<string, unknown>;
      required: string[];
    };
    expect(Object.keys(schema.properties).sort()).toEqual([
      'email',
      'emailVerified',
      'fullName',
    ]);
    expect([...schema.required].sort()).toEqual([
      'email',
      'emailVerified',
      'fullName',
    ]);
  });

  it('publishes no test-only route', () => {
    expect(
      Object.keys(document.paths).filter((path) =>
        path.startsWith('/api/v1/test'),
      ),
    ).toEqual([]);
  });

  it('describes POST /api/v1/auth/password-reset/confirm as confirmPasswordReset with an empty 204 and ApiError 400 and 422, without security, 401, 429 or X-Client-Ip (US-01-10-api AC-1, AC-4, AC-5)', () => {
    const operation = document.paths['/api/v1/auth/password-reset/confirm']
      ?.post as
      | (Operation & {
          operationId?: string;
          tags?: string[];
          security?: unknown[];
        })
      | undefined;

    expect(operation?.operationId).toBe('confirmPasswordReset');
    expect(operation?.tags).toEqual(['auth']);
    expect(operation?.responses['204']).toBeDefined();
    expect(operation?.responses['204']?.content).toBeUndefined();
    for (const status of ['400', '422']) {
      expect(
        operation?.responses[status]?.content?.['application/json']?.schema
          ?.$ref,
      ).toBe('#/components/schemas/ApiError');
    }
    expect(operation?.responses['401']).toBeUndefined();
    expect(operation?.responses['429']).toBeUndefined();
    expect(operation?.security ?? []).toEqual([]);
    expect(
      (operation?.parameters ?? []).some(
        (parameter) => parameter.name === 'X-Client-Ip',
      ),
    ).toBe(false);
  });

  it('defines ConfirmPasswordResetRequestDto with required token, password and passwordConfirmation and their length limits (US-01-10-api AC-5)', () => {
    const schema = document.components.schemas[
      'ConfirmPasswordResetRequestDto'
    ] as { properties: Record<string, unknown>; required: string[] };

    expect(schema.properties['token']).toMatchObject({
      type: 'string',
      maxLength: 1024,
    });
    expect(schema.properties['password']).toMatchObject({
      type: 'string',
      minLength: 8,
      maxLength: 128,
    });
    expect(schema.properties['passwordConfirmation']).toMatchObject({
      type: 'string',
    });
    expect([...schema.required].sort()).toEqual([
      'password',
      'passwordConfirmation',
      'token',
    ]);
  });

  it('describes GET /api/v1/projects/{id} as getProject and has no delete on any Project path (US-02-03-api AC-6)', () => {
    const operation = document.paths['/api/v1/projects/{id}']?.get as
      (Operation & { operationId?: string; security?: unknown[] }) | undefined;
    const schemaOf = (status: string) =>
      operation?.responses[status]?.content?.['application/json']?.schema?.$ref;

    expect(operation?.operationId).toBe('getProject');
    expect(schemaOf('200')).toBe('#/components/schemas/ProjectResponseDto');
    for (const status of ['400', '401', '403', '404']) {
      expect(schemaOf(status)).toBe('#/components/schemas/ApiError');
    }
    expect(
      operation?.parameters?.find((parameter) => parameter.name === 'id'),
    ).toMatchObject({ in: 'path', required: true });
    expect(operation?.security).toEqual([{ bearer: [] }]);
    for (const [path, item] of Object.entries(document.paths)) {
      if (path.startsWith('/api/v1/projects')) {
        expect(item['delete']).toBeUndefined();
      }
    }
  });

  it.each([
    ['archive', 'archiveProject'],
    ['restore', 'restoreProject'],
  ])(
    'describes POST /api/v1/projects/{id}/%s as %s with 200 ProjectResponseDto, no body and no 409 (US-02-05-api AC-1, AC-2)',
    (action, operationId) => {
      const operation = document.paths[`/api/v1/projects/{id}/${action}`]
        ?.post as
        | (Operation & {
            operationId?: string;
            tags?: string[];
            security?: unknown[];
            requestBody?: unknown;
          })
        | undefined;
      const schemaOf = (status: string) =>
        operation?.responses[status]?.content?.['application/json']?.schema
          ?.$ref;

      expect(operation?.operationId).toBe(operationId);
      expect(operation?.tags).toEqual(['projects']);
      expect(operation?.requestBody).toBeUndefined();
      expect(schemaOf('200')).toBe('#/components/schemas/ProjectResponseDto');
      for (const status of ['400', '401', '403', '404']) {
        expect(schemaOf(status)).toBe('#/components/schemas/ApiError');
      }
      expect(operation?.responses['409']).toBeUndefined();
      expect(
        operation?.parameters?.find((parameter) => parameter.name === 'id'),
      ).toMatchObject({ in: 'path', required: true });
      expect(operation?.security).toEqual([{ bearer: [] }]);
    },
  );

  it('describes GET /api/v1/goals/{id} as getGoal with GoalReadResponseDto and has no delete on any Goal path (US-03-02-api AC-1, AC-5; US-03-12-api AC-5)', () => {
    const operation = document.paths['/api/v1/goals/{id}']?.get as
      | (Operation & {
          operationId?: string;
          tags?: string[];
          security?: unknown[];
        })
      | undefined;
    const schemaOf = (status: string) =>
      operation?.responses[status]?.content?.['application/json']?.schema?.$ref;

    expect(operation?.operationId).toBe('getGoal');
    expect(operation?.tags).toEqual(['goals']);
    expect(schemaOf('200')).toBe('#/components/schemas/GoalReadResponseDto');
    for (const status of ['400', '401', '403', '404']) {
      expect(schemaOf(status)).toBe('#/components/schemas/ApiError');
    }
    expect(
      operation?.parameters?.find((parameter) => parameter.name === 'id'),
    ).toMatchObject({ in: 'path', required: true });
    expect(operation?.security).toEqual([{ bearer: [] }]);
    for (const [path, item] of Object.entries(document.paths)) {
      if (path.startsWith('/api/v1/goals')) {
        expect(item['delete']).toBeUndefined();
      }
    }
  });

  it('defines GoalReadResponseDto with a required boolean overdue and no overdue in the list, details or Goal schemas (US-03-12-api AC-1, AC-5)', () => {
    const schemas = document.components.schemas as Record<
      string,
      {
        properties?: Record<string, { type?: string; nullable?: boolean }>;
        required?: string[];
      }
    >;
    const read = schemas['GoalReadResponseDto'];
    const details = schemas['GoalDetailsResponseDto'];

    expect(read?.properties?.['overdue']).toMatchObject({ type: 'boolean' });
    expect(read?.properties?.['overdue']?.nullable).toBeUndefined();
    expect(read?.required).toContain('overdue');
    expect(Object.keys(read?.properties ?? {})).toEqual(
      expect.arrayContaining(Object.keys(details?.properties ?? {})),
    );
    for (const name of [
      'GoalResponseDto',
      'GoalDetailsResponseDto',
      'GoalPageResponseDto',
    ]) {
      expect(schemas[name]?.properties).not.toHaveProperty('overdue');
    }
  });

  it('defines a required boolean archivedWithProject in GoalDetailsResponseDto and GoalReadResponseDto and none in GoalResponseDto (US-06-23-api AC-4)', () => {
    const schemas = document.components.schemas as Record<
      string,
      {
        properties?: Record<string, { type?: string; description?: string }>;
        required?: string[];
      }
    >;

    for (const name of ['GoalDetailsResponseDto', 'GoalReadResponseDto']) {
      expect(
        schemas[name]?.properties?.['archivedWithProject'],
        name,
      ).toMatchObject({ type: 'boolean', description: expect.any(String) });
      expect(schemas[name]?.required, name).toContain('archivedWithProject');
    }
    expect(schemas['GoalResponseDto']?.properties).not.toHaveProperty(
      'archivedWithProject',
    );
    expect(schemas['GoalResponseDto']?.required).not.toContain(
      'archivedWithProject',
    );
  });

  it('keeps GoalDetailsResponseDto on the list items and on the five Goal mutations (US-03-12-api AC-5)', () => {
    const mutations = ['archive', 'restore', 'complete', 'reopen'].map(
      (action) => document.paths[`/api/v1/goals/{id}/${action}`]?.post,
    );
    mutations.push(document.paths['/api/v1/goals/{id}']?.patch);
    const list = document.paths['/api/v1/goals']?.get;

    for (const operation of mutations) {
      expect(
        operation?.responses['200']?.content?.['application/json']?.schema
          ?.$ref,
      ).toBe('#/components/schemas/GoalDetailsResponseDto');
    }
    expect(
      list?.responses['200']?.content?.['application/json']?.schema?.$ref,
    ).toBe('#/components/schemas/GoalPageResponseDto');
  });

  it('describes GET /api/v1/goals/counts as countGoals with GoalCountsResponseDto, no parameters and 401 ApiError (US-03-09-api AC-1, AC-4, AC-5)', () => {
    const operation = document.paths['/api/v1/goals/counts']?.get as
      | (Operation & {
          operationId?: string;
          tags?: string[];
          security?: unknown[];
        })
      | undefined;
    const schemaOf = (status: string) =>
      operation?.responses[status]?.content?.['application/json']?.schema?.$ref;

    expect(operation?.operationId).toBe('countGoals');
    expect(operation?.tags).toEqual(['goals']);
    expect(operation?.parameters ?? []).toEqual([]);
    expect(operation?.security).toEqual([{ bearer: [] }]);
    expect(schemaOf('200')).toBe('#/components/schemas/GoalCountsResponseDto');
    expect(schemaOf('401')).toBe('#/components/schemas/ApiError');
    expect(operation?.responses['400']).toBeUndefined();
    expect(operation?.responses['403']).toBeUndefined();
    expect(operation?.responses['404']).toBeUndefined();
  });

  it('describes GoalCountsResponseDto items with a uuid projectId and an integer goalCount of at least 1 (US-03-09-api AC-1)', () => {
    const schemas = document.components.schemas as Record<
      string,
      {
        required?: string[];
        properties?: Record<
          string,
          { type?: string; format?: string; minimum?: number; items?: unknown }
        >;
      }
    >;
    const dto = schemas['GoalCountsResponseDto'];
    const item = schemas['ProjectGoalCountResponseDto'];

    expect(dto?.properties?.['items']?.type).toBe('array');
    expect(dto?.properties).not.toHaveProperty('nextCursor');
    expect(item?.properties?.['projectId']).toMatchObject({
      type: 'string',
      format: 'uuid',
    });
    expect(item?.properties?.['goalCount']).toMatchObject({
      type: 'number',
      minimum: 1,
    });
    expect(item?.required).toEqual(
      expect.arrayContaining(['projectId', 'goalCount']),
    );
  });

  it.each([
    ['archive', 'archiveGoal'],
    ['restore', 'restoreGoal'],
    ['complete', 'completeGoal'],
    ['reopen', 'reopenGoal'],
  ])(
    'describes POST /api/v1/goals/{id}/%s as %s with 200 GoalDetailsResponseDto, no body and 409 (US-03-07-api AC-1, AC-2, AC-5; US-03-08-api AC-1, AC-3)',
    (action, operationId) => {
      const operation = document.paths[`/api/v1/goals/{id}/${action}`]?.post as
        | (Operation & {
            operationId?: string;
            tags?: string[];
            security?: unknown[];
            requestBody?: unknown;
          })
        | undefined;
      const schemaOf = (status: string) =>
        operation?.responses[status]?.content?.['application/json']?.schema
          ?.$ref;

      expect(operation?.operationId).toBe(operationId);
      expect(operation?.tags).toEqual(['goals']);
      expect(operation?.requestBody).toBeUndefined();
      expect(schemaOf('200')).toBe(
        '#/components/schemas/GoalDetailsResponseDto',
      );
      for (const status of ['400', '401', '403', '404', '409']) {
        expect(schemaOf(status)).toBe('#/components/schemas/ApiError');
      }
      expect(
        operation?.parameters?.find((parameter) => parameter.name === 'id'),
      ).toMatchObject({ in: 'path', required: true });
      expect(operation?.security).toEqual([{ bearer: [] }]);
    },
  );

  it.each([
    ['createGoal', 'post', '/api/v1/goals'],
    ['updateGoal', 'patch', '/api/v1/goals/{id}'],
  ])(
    'describes %s with a 422 ApiError for goal_deadline_before_today and keeps its 400 (US-04-21-api AC-7)',
    (operationId, verb, path) => {
      const operation = document.paths[path]?.[verb] as
        (Operation & { operationId?: string }) | undefined;
      const schemaOf = (status: string) =>
        operation?.responses[status]?.content?.['application/json']?.schema
          ?.$ref;

      expect(operation?.operationId).toBe(operationId);
      expect(schemaOf('422')).toBe('#/components/schemas/ApiError');
      expect(schemaOf('400')).toBe('#/components/schemas/ApiError');
      expect(JSON.stringify(operation?.responses['422'])).toContain(
        'goal_deadline_before_today',
      );
    },
  );

  it('describes POST /api/v1/contributions as createContribution with ContributionResponseDto, bearer security and ApiError on 400, 401, 403, 404, 409 and 422 (US-04-04-api AC-1, AC-3)', () => {
    const operation = document.paths['/api/v1/contributions']?.post as
      | (Operation & {
          operationId?: string;
          tags?: string[];
          security?: unknown[];
        })
      | undefined;
    const schemaOf = (status: string) =>
      operation?.responses[status]?.content?.['application/json']?.schema?.$ref;

    expect(operation?.operationId).toBe('createContribution');
    expect(operation?.tags).toEqual(['contributions']);
    expect(operation?.security).toEqual([{ bearer: [] }]);
    expect(schemaOf('201')).toBe(
      '#/components/schemas/ContributionResponseDto',
    );
    // US-04-16-api AC-1: a repeat of the same requestId answers 200 with the same body (ADR-016 §3).
    expect(schemaOf('200')).toBe(
      '#/components/schemas/ContributionResponseDto',
    );
    for (const status of ['400', '401', '403', '404', '409', '422']) {
      expect(schemaOf(status)).toBe('#/components/schemas/ApiError');
    }
    for (const [status, codes] of [
      [
        '409',
        [
          'week_finalized',
          'project_archived',
          'goal_archived',
          'goal_completed',
        ],
      ],
      ['422', ['date_in_future', 'goal_not_active_on_date']],
      ['404', ['goal_not_found']],
    ] as const) {
      const described = JSON.stringify(operation?.responses[status]);
      for (const code of codes) expect(described).toContain(code);
    }
  });

  it('defines CreateContributionRequestDto with four required fields, a nullable note of at most 500 and a duration of 1 to 1440 (US-04-04-api AC-2, AC-3)', () => {
    const schema = document.components.schemas[
      'CreateContributionRequestDto'
    ] as
      | {
          properties: Record<string, Record<string, unknown>>;
          required: string[];
        }
      | undefined;

    expect([...(schema?.required ?? [])].sort()).toEqual([
      'date',
      'durationMinutes',
      'goalId',
      'requestId',
    ]);
    expect(schema?.properties['note']).toMatchObject({
      nullable: true,
      maxLength: 500,
    });
    expect(schema?.properties['durationMinutes']).toMatchObject({
      minimum: 1,
      maximum: 1440,
    });
    expect(schema?.properties['goalId']).toMatchObject({ format: 'uuid' });
    expect(schema?.properties['requestId']).toMatchObject({ format: 'uuid' });
    expect(schema?.properties['date']).toMatchObject({ format: 'date' });
  });

  it('defines ContributionResponseDto with the seven fields and no requestId (US-04-04-api AC-1)', () => {
    const schema = document.components.schemas['ContributionResponseDto'] as
      { properties: Record<string, unknown>; required: string[] } | undefined;

    expect(Object.keys(schema?.properties ?? {}).sort()).toEqual([
      'date',
      'durationMinutes',
      'goalId',
      'id',
      'note',
      'projectId',
      'version',
    ]);
    expect(schema?.properties).not.toHaveProperty('requestId');
  });

  it('describes GET /api/v1/contributions as listContributions with six optional query parameters, ContributionPageResponseDto, bearer security and ApiError on 400 and 401 (US-04-05-api AC-1 to AC-6)', () => {
    const operation = document.paths['/api/v1/contributions']?.get as
      | (Operation & {
          operationId?: string;
          tags?: string[];
          security?: unknown[];
        })
      | undefined;
    const schemaOf = (status: string) =>
      operation?.responses[status]?.content?.['application/json']?.schema?.$ref;

    expect(operation?.operationId).toBe('listContributions');
    expect(operation?.tags).toEqual(['contributions']);
    expect(operation?.security).toEqual([{ bearer: [] }]);
    const query = (operation?.parameters ?? []).filter(
      (parameter) => parameter.in === 'query',
    );
    expect(query.map((parameter) => parameter.name)).toEqual(
      expect.arrayContaining([
        'cursor',
        'from',
        'goalId',
        'limit',
        'projectId',
        'to',
      ]),
    );
    expect(query).toHaveLength(6);
    expect(query.some((parameter) => parameter.required)).toBe(false);
    expect(schemaOf('200')).toBe(
      '#/components/schemas/ContributionPageResponseDto',
    );
    expect(schemaOf('400')).toBe('#/components/schemas/ApiError');
    expect(schemaOf('401')).toBe('#/components/schemas/ApiError');
    expect(operation?.responses['403']).toBeUndefined();
    expect(operation?.responses['404']).toBeUndefined();
  });

  it('defines ContributionListItemDto with eight required fields and the nested Goal and Project (US-04-05-api AC-2)', () => {
    const schemas = document.components.schemas as Record<
      string,
      {
        required?: string[];
        properties?: Record<string, { $ref?: string; nullable?: boolean }>;
      }
    >;
    const item = schemas['ContributionListItemDto'];

    expect([...(item?.required ?? [])].sort()).toEqual([
      'date',
      'durationMinutes',
      'goal',
      'id',
      'note',
      'project',
      'version',
      'weekFinalized',
    ]);
    expect(item?.properties?.['note']).toMatchObject({ nullable: true });
    expect(item?.properties).not.toHaveProperty('requestId');
    expect(item?.properties).not.toHaveProperty('workspaceId');
    expect(
      [...(schemas['ContributionGoalDto']?.required ?? [])].sort(),
    ).toEqual(['archived', 'completed', 'id', 'name']);
    expect(
      schemas['ContributionGoalDto']?.properties?.['completed'],
    ).toMatchObject({ type: 'boolean' });
    expect(
      [...(schemas['ContributionProjectDto']?.required ?? [])].sort(),
    ).toEqual(['archived', 'id', 'name']);
    expect(schemas['ContributionPageResponseDto']?.required?.sort()).toEqual([
      'items',
      'nextCursor',
    ]);
    expect(
      schemas['ContributionPageResponseDto']?.properties,
    ).not.toHaveProperty('totalCount');
  });

  it('describes PATCH /api/v1/contributions/{id} as updateContribution with ContributionResponseDto, an id path parameter, bearer security and ApiError on 400, 401, 403, 404, 409 and 422 (US-04-07-api AC-1, AC-3 to AC-5)', () => {
    const operation = document.paths['/api/v1/contributions/{id}']?.patch as
      | (Operation & {
          operationId?: string;
          tags?: string[];
          security?: unknown[];
        })
      | undefined;
    const schemaOf = (status: string) =>
      operation?.responses[status]?.content?.['application/json']?.schema?.$ref;

    expect(operation?.operationId).toBe('updateContribution');
    expect(operation?.tags).toEqual(['contributions']);
    expect(operation?.security).toEqual([{ bearer: [] }]);
    expect(
      operation?.parameters?.find((parameter) => parameter.name === 'id'),
    ).toMatchObject({ in: 'path', required: true });
    expect(schemaOf('200')).toBe(
      '#/components/schemas/ContributionResponseDto',
    );
    for (const status of ['400', '401', '403', '404', '409', '422']) {
      expect(schemaOf(status)).toBe('#/components/schemas/ApiError');
    }
    for (const [status, codes] of [
      [
        '409',
        [
          'week_finalized',
          'project_archived',
          'goal_archived',
          'goal_completed',
          'stale_write',
        ],
      ],
      ['422', ['date_in_future', 'goal_not_active_on_date']],
      ['404', ['contribution_not_found']],
    ] as const) {
      const described = JSON.stringify(operation?.responses[status]);
      for (const code of codes) expect(described).toContain(code);
    }
  });

  it('describes DELETE /api/v1/contributions/{id} as deleteContribution with an id path parameter, bearer security, 204 without content and ApiError on 400, 401, 403, 404 and 409 (US-04-08-api AC-1 to AC-4)', () => {
    const operation = document.paths['/api/v1/contributions/{id}']?.delete as
      | (Operation & {
          operationId?: string;
          tags?: string[];
          security?: unknown[];
        })
      | undefined;
    const schemaOf = (status: string) =>
      operation?.responses[status]?.content?.['application/json']?.schema?.$ref;

    expect(operation?.operationId).toBe('deleteContribution');
    expect(operation?.tags).toEqual(['contributions']);
    expect(operation?.security).toEqual([{ bearer: [] }]);
    expect(
      operation?.parameters?.find((parameter) => parameter.name === 'id'),
    ).toMatchObject({ in: 'path', required: true });
    expect(operation?.responses['204']).toBeDefined();
    expect(operation?.responses['204']?.content).toBeUndefined();
    for (const status of ['400', '401', '403', '404', '409']) {
      expect(schemaOf(status)).toBe('#/components/schemas/ApiError');
    }
    for (const [status, codes] of [
      [
        '409',
        [
          'week_finalized',
          'project_archived',
          'goal_archived',
          'goal_completed',
          'stale_write',
        ],
      ],
      ['404', ['contribution_not_found']],
      ['403', ['forbidden']],
    ] as const) {
      const described = JSON.stringify(operation?.responses[status]);
      for (const code of codes) expect(described).toContain(code);
    }
  });

  it('defines UpdateContributionRequestDto with three required fields and a nullable note of at most 500, a duration of 1 to 1440 and no goalId (US-04-07-api AC-1, AC-3)', () => {
    const schema = document.components.schemas[
      'UpdateContributionRequestDto'
    ] as
      | {
          properties: Record<string, Record<string, unknown>>;
          required: string[];
        }
      | undefined;

    expect([...(schema?.required ?? [])].sort()).toEqual([
      'date',
      'durationMinutes',
      'version',
    ]);
    expect(Object.keys(schema?.properties ?? {}).sort()).toEqual([
      'date',
      'durationMinutes',
      'note',
      'version',
    ]);
    expect(schema?.properties['note']).toMatchObject({
      nullable: true,
      maxLength: 500,
    });
    expect(schema?.properties['durationMinutes']).toMatchObject({
      minimum: 1,
      maximum: 1440,
    });
    expect(schema?.properties['date']).toMatchObject({ format: 'date' });
    expect(schema?.properties['version']).toMatchObject({ minimum: 1 });
  });

  it('describes the planning state of a week: a required week query, 200 with the twelve fields, 400 and 401 (US-06-01-api AC-1, AC-2; US-06-18-api AC-1..AC-3; US-08-12-api AC-3)', () => {
    const operation = document.paths['/api/v1/focus/planning-state']?.get as
      (Operation & { operationId?: string }) | undefined;

    expect(operation?.operationId).toBe('getWeekPlanningState');
    expect(operation?.parameters).toEqual([
      expect.objectContaining({ name: 'week', in: 'query', required: true }),
    ]);
    expect(Object.keys(operation?.responses ?? {})).toEqual(
      expect.arrayContaining(['200', '400', '401']),
    );
    const schema = document.components.schemas[
      'WeekPlanningStateResponseDto'
    ] as
      | {
          required?: string[];
          properties?: Record<
            string,
            { type?: string; nullable?: boolean; pattern?: string }
          >;
        }
      | undefined;
    expect(schema?.properties?.reviewable?.type).toBe('boolean');
    expect(schema?.properties?.reviewable?.nullable).toBeUndefined();
    expect(schema?.properties?.previousWeekStart?.nullable).toBe(true);
    expect(schema?.properties?.nextWeekStart?.nullable).toBe(true);
    expect(schema?.properties?.previousWeekStart?.pattern).toBeDefined();
    expect(schema?.properties?.nextWeekStart?.pattern).toBeDefined();
    expect(schema?.properties?.lastPlannableWeekEnd?.nullable).toBeUndefined();
    expect(schema?.properties?.lastPlannableWeekEnd?.pattern).toBeDefined();
    expect([...(schema?.required ?? [])].sort()).toEqual([
      'currentWeekStart',
      'finalized',
      'kind',
      'lastPlannableWeekEnd',
      'lastPlannableWeekStart',
      'nextWeekStart',
      'plannable',
      'previousWeekStart',
      'reviewable',
      'timeZone',
      'weekEnd',
      'weekStart',
    ]);
  });

  it('describes confirming the first plan of a week: POST with a week path parameter, 201 and 400, 401, 403, 404, 409 and 422 ApiError with the lifecycle codes (US-06-02-api AC-1, AC-6; US-06-04-api)', () => {
    const operation = document.paths['/api/v1/focus/plans/{week}']?.post as
      (Operation & { operationId?: string }) | undefined;

    expect(operation?.operationId).toBe('confirmWeeklyPlan');
    expect(operation?.parameters).toEqual([
      expect.objectContaining({ name: 'week', in: 'path', required: true }),
    ]);
    expect(
      operation?.responses['201']?.content?.['application/json']?.schema?.$ref,
    ).toBe('#/components/schemas/WeeklyPlanResponseDto');
    for (const status of ['400', '401', '403', '404', '409', '422']) {
      expect(
        operation?.responses[status]?.content?.['application/json']?.schema
          ?.$ref,
      ).toBe('#/components/schemas/ApiError');
    }
    for (const code of ['week_in_past', 'week_beyond_planning_range']) {
      expect(operation?.responses['422']?.description).toContain(code);
    }
    for (const code of [
      'week_finalized',
      'project_archived',
      'goal_archived',
      'goal_completed',
      'stale_write',
    ]) {
      expect(operation?.responses['409']?.description).toContain(code);
    }
    const requiredOf = (name: string) =>
      [
        ...((document.components.schemas[name] as { required?: string[] })
          ?.required ?? []),
      ].sort();
    expect(requiredOf('WeeklyPlanResponseDto')).toEqual([
      'plan',
      'timeZone',
      'weekStart',
    ]);
    expect(requiredOf('WeeklyPlanVersionResponseDto')).toEqual([
      'confirmedAt',
      'goals',
      'needsReview',
      'needsReviewReasons',
      'originalVersion',
      'totalPlannedAttention',
      'unallocated',
      'version',
    ]);
    expect(requiredOf('WeeklyPlanGoalResponseDto')).toEqual([
      'archived',
      'causesNeedsReview',
      'completed',
      'goalId',
      'name',
      'plannedAttention',
      'project',
    ]);
    expect(requiredOf('WeeklyPlanProjectResponseDto')).toEqual([
      'archived',
      'id',
      'name',
    ]);
    const propertiesOf = (name: string) =>
      (
        document.components.schemas[name] as {
          properties?: Record<
            string,
            { type?: string; items?: { enum?: string[] } }
          >;
        }
      ).properties ?? {};
    for (const name of [
      'WeeklyPlanVersionResponseDto',
      'WeeklyPlanVersionItemResponseDto',
    ]) {
      expect(propertiesOf(name)['needsReviewReasons']).toMatchObject({
        type: 'array',
        items: { enum: ['unallocated', 'inactive_goals'] },
      });
    }
    expect(
      propertiesOf('WeeklyPlanGoalResponseDto')['causesNeedsReview'],
    ).toMatchObject({
      type: 'boolean',
    });
  });

  it('describes saving a changed plan: PUT with a week path parameter, a SaveWeeklyPlanRequestDto body with version 1 to 2147483647, 200 WeeklyPlanResponseDto and 400, 401, 403, 404, 409, 422 ApiError (US-06-07-api AC-1, AC-6)', () => {
    const operation = document.paths['/api/v1/focus/plans/{week}']?.put as
      | (Operation & {
          operationId?: string;
          requestBody?: {
            content?: Record<string, { schema?: { $ref?: string } }>;
          };
        })
      | undefined;

    expect(operation?.operationId).toBe('saveWeeklyPlan');
    expect(operation?.parameters).toEqual([
      expect.objectContaining({ name: 'week', in: 'path', required: true }),
    ]);
    expect(
      operation?.requestBody?.content?.['application/json']?.schema?.$ref,
    ).toBe('#/components/schemas/SaveWeeklyPlanRequestDto');
    expect(
      operation?.responses['200']?.content?.['application/json']?.schema?.$ref,
    ).toBe('#/components/schemas/WeeklyPlanResponseDto');
    expect(operation?.responses['201']).toBeUndefined();
    for (const status of ['400', '401', '403', '404', '409', '422']) {
      expect(
        operation?.responses[status]?.content?.['application/json']?.schema
          ?.$ref,
      ).toBe('#/components/schemas/ApiError');
    }
    for (const code of [
      'week_finalized',
      'stale_write',
      'project_archived',
      'goal_archived',
      'goal_completed',
    ]) {
      expect(operation?.responses['409']?.description).toContain(code);
    }
    const schema = document.components.schemas['SaveWeeklyPlanRequestDto'] as
      | {
          required?: string[];
          properties?: Record<
            string,
            { type?: string; minimum?: number; maximum?: number }
          >;
        }
      | undefined;
    expect([...(schema?.required ?? [])].sort()).toEqual(['goals', 'version']);
    expect(schema?.properties?.['version']).toMatchObject({
      type: 'integer',
      minimum: 1,
      maximum: 2147483647,
    });
  });

  it.each(['ConfirmWeeklyPlanRequestDto', 'SaveWeeklyPlanRequestDto'])(
    'states 1 to 100 Goals in the body of %s (US-06-26-api AC-5, BR-019)',
    (name) => {
      const schema = document.components.schemas[name] as {
        properties?: Record<string, { minItems?: number; maxItems?: number }>;
      };

      expect(schema.properties?.['goals']).toMatchObject({
        minItems: 1,
        maxItems: 100,
      });
    },
  );

  it('describes the plan of a week as nullable and referring to the version schema (US-06-03-api AC-1, F3)', () => {
    const plan = (
      document.components.schemas['WeeklyPlanResponseDto'] as {
        properties?: Record<
          string,
          { nullable?: boolean; $ref?: string; allOf?: { $ref?: string }[] }
        >;
      }
    ).properties?.['plan'];
    const target = '#/components/schemas/WeeklyPlanVersionResponseDto';

    expect(plan?.nullable).toBe(true);
    expect([
      plan?.$ref,
      ...(plan?.allOf ?? []).map((part) => part.$ref),
    ]).toContain(target);
  });

  it('describes reading the plan of a week: GET with a week path parameter, 200 no-store, 400 and 401 ApiError (US-06-03-api AC-1, AC-6)', () => {
    const operation = document.paths['/api/v1/focus/plans/{week}']?.get as
      (Operation & { operationId?: string }) | undefined;

    expect(operation?.operationId).toBe('getWeeklyPlan');
    expect(operation?.parameters).toEqual([
      expect.objectContaining({ name: 'week', in: 'path', required: true }),
    ]);
    expect(
      operation?.responses['200']?.content?.['application/json']?.schema?.$ref,
    ).toBe('#/components/schemas/WeeklyPlanResponseDto');
    expect(operation?.responses['200']?.headers).toHaveProperty(
      'Cache-Control',
    );
    for (const status of ['400', '401']) {
      expect(
        operation?.responses[status]?.content?.['application/json']?.schema
          ?.$ref,
      ).toBe('#/components/schemas/ApiError');
    }
  });

  it('describes listing the versions of a plan: week in the path, 200 versions no-store, 400 and 401 ApiError (US-06-10-api AC-4)', () => {
    const operation = document.paths['/api/v1/focus/plans/{week}/versions']
      ?.get as (Operation & { operationId?: string }) | undefined;

    expect(operation?.operationId).toBe('listWeeklyPlanVersions');
    expect(operation?.parameters).toEqual([
      expect.objectContaining({ name: 'week', in: 'path', required: true }),
    ]);
    expect(
      operation?.responses['200']?.content?.['application/json']?.schema?.$ref,
    ).toBe('#/components/schemas/WeeklyPlanVersionsResponseDto');
    expect(operation?.responses['200']?.headers).toHaveProperty(
      'Cache-Control',
    );
    for (const status of ['400', '401']) {
      expect(
        operation?.responses[status]?.content?.['application/json']?.schema
          ?.$ref,
      ).toBe('#/components/schemas/ApiError');
    }
  });

  it('describes reading the attention of a week: GET with a week path parameter, 200 no-store, nullable original and current, 400 and 401 ApiError (US-06-11-api AC-7)', () => {
    const operation = document.paths['/api/v1/analytics/weeks/{week}/attention']
      ?.get as
      (Operation & { operationId?: string; tags?: string[] }) | undefined;

    expect(operation?.operationId).toBe('getWeekAttention');
    expect(operation?.tags).toEqual(['analytics']);
    expect(operation?.parameters).toEqual([
      expect.objectContaining({ name: 'week', in: 'path', required: true }),
    ]);
    expect(
      operation?.responses['200']?.content?.['application/json']?.schema?.$ref,
    ).toBe('#/components/schemas/WeekAttentionResponseDto');
    expect(operation?.responses['200']?.headers).toHaveProperty(
      'Cache-Control',
    );
    for (const status of ['400', '401']) {
      expect(
        operation?.responses[status]?.content?.['application/json']?.schema
          ?.$ref,
      ).toBe('#/components/schemas/ApiError');
    }
    const body = document.components.schemas['WeekAttentionResponseDto'] as {
      required?: string[];
      properties: Record<
        string,
        { nullable?: boolean; $ref?: string; allOf?: { $ref?: string }[] }
      >;
    };
    const target = '#/components/schemas/VersionAttentionResponseDto';
    for (const name of ['original', 'current']) {
      const property = body.properties[name];
      expect(property?.nullable).toBe(true);
      expect([
        property?.$ref,
        ...(property?.allOf ?? []).map((part) => part.$ref),
      ]).toContain(target);
    }
    expect([...(body.required ?? [])].sort()).toEqual([
      'current',
      'goals',
      'original',
      'timeZone',
      'trackedMinutes',
      'weekStart',
    ]);
  });

  it('describes reading the Dashboard: an optional period, 200 no-store, nullable finalization, versions and deviation, 400 and 401 ApiError (US-07-01-api AC-1, AC-2)', () => {
    const operation = document.paths['/api/v1/analytics/dashboard']?.get as
      (Operation & { operationId?: string; tags?: string[] }) | undefined;

    expect(operation?.operationId).toBe('getDashboard');
    expect(operation?.tags).toEqual(['analytics']);
    expect(operation?.parameters).toEqual([
      expect.objectContaining({
        name: 'period',
        in: 'query',
        required: false,
        schema: expect.objectContaining({
          enum: ['current', 'previous'],
          default: 'current',
        }),
      }),
    ]);
    expect(
      operation?.responses['200']?.content?.['application/json']?.schema?.$ref,
    ).toBe('#/components/schemas/DashboardResponseDto');
    expect(operation?.responses['200']?.headers?.['Cache-Control']).toEqual({
      schema: { type: 'string', enum: ['no-store'] },
    });
    for (const status of ['400', '401']) {
      expect(
        operation?.responses[status]?.content?.['application/json']?.schema
          ?.$ref,
      ).toBe('#/components/schemas/ApiError');
    }

    type Property = {
      nullable?: boolean;
      enum?: (string | null)[];
      $ref?: string;
      allOf?: { $ref?: string }[];
      items?: { $ref?: string };
    };
    const propertiesOf = (name: string) =>
      (
        document.components.schemas[name] as {
          properties: Record<string, Property>;
        }
      ).properties;
    const body = propertiesOf('DashboardResponseDto');
    expect(body['finalization']?.nullable).toBe(true);
    expect(body['finalization']?.enum).toEqual([
      'not_finalized',
      'finalized',
      'outside_reflection',
      null,
    ]);
    for (const name of ['original', 'current']) {
      const property = body[name];
      expect(property?.nullable).toBe(true);
      expect([
        property?.$ref,
        ...(property?.allOf ?? []).map((part) => part.$ref),
      ]).toContain('#/components/schemas/DashboardVersionResponseDto');
    }
    expect(
      propertiesOf('DashboardVersionResponseDto')['goals']?.items?.$ref,
    ).toBe('#/components/schemas/DashboardFocusGoalResponseDto');
    expect(
      propertiesOf('DashboardFocusGoalResponseDto')['deviation']?.nullable,
    ).toBe(true);
    const focusRow = propertiesOf('DashboardFocusGoalResponseDto');
    expect(focusRow['priority']).toMatchObject({ enum: ['P1', 'P2', 'P3'] });
    expect(focusRow['progress']).toMatchObject({
      type: 'integer',
      minimum: 0,
      maximum: 100,
    });
    expect(focusRow['allTimeMinutes']).toMatchObject({
      type: 'integer',
      minimum: 0,
    });
    const added = ['priority', 'progress', 'allTimeMinutes'];
    for (const name of added) {
      expect(focusRow[name]?.nullable).toBeFalsy();
    }
    expect(
      (
        document.components.schemas['DashboardFocusGoalResponseDto'] as {
          required: string[];
        }
      ).required,
    ).toEqual(expect.arrayContaining(added));
    const attentionRow = propertiesOf('AttentionPlannedGoalResponseDto');
    for (const name of added) {
      expect(attentionRow).not.toHaveProperty(name);
    }
  });

  it('describes reading the carry-forward plan: week in the path, 200 plan no-store, 400 and 401 ApiError (US-06-09-api AC-6)', () => {
    const operation = document.paths['/api/v1/focus/plans/{week}/carry-forward']
      ?.get as (Operation & { operationId?: string }) | undefined;

    expect(operation?.operationId).toBe('getCarryForward');
    expect(operation?.parameters).toEqual([
      expect.objectContaining({ name: 'week', in: 'path', required: true }),
    ]);
    expect(
      operation?.responses['200']?.content?.['application/json']?.schema?.$ref,
    ).toBe('#/components/schemas/WeeklyPlanResponseDto');
    expect(operation?.responses['200']?.headers).toHaveProperty(
      'Cache-Control',
    );
    for (const status of ['400', '401']) {
      expect(
        operation?.responses[status]?.content?.['application/json']?.schema
          ?.$ref,
      ).toBe('#/components/schemas/ApiError');
    }
  });

  it('describes listing the eligible Goals: optional limit and cursor, 200 page no-store, 400 and 401 ApiError (US-06-03-api AC-4, AC-6)', () => {
    const operation = document.paths['/api/v1/focus/eligible-goals']?.get as
      (Operation & { operationId?: string }) | undefined;

    expect(operation?.operationId).toBe('listEligibleGoals');
    expect(
      [...(operation?.parameters ?? [])].sort((a, b) =>
        a.name < b.name ? -1 : 1,
      ),
    ).toEqual([
      expect.objectContaining({ name: 'cursor', in: 'query' }),
      expect.objectContaining({ name: 'limit', in: 'query' }),
    ]);
    expect(
      (operation?.parameters ?? []).some((parameter) => parameter.required),
    ).toBe(false);
    expect(
      operation?.responses['200']?.content?.['application/json']?.schema?.$ref,
    ).toBe('#/components/schemas/EligibleGoalPageResponseDto');
    expect(operation?.responses['200']?.headers).toHaveProperty(
      'Cache-Control',
    );
    for (const status of ['400', '401']) {
      expect(
        operation?.responses[status]?.content?.['application/json']?.schema
          ?.$ref,
      ).toBe('#/components/schemas/ApiError');
    }
    const requiredOf = (name: string) =>
      [
        ...((document.components.schemas[name] as { required?: string[] })
          ?.required ?? []),
      ].sort();
    expect(requiredOf('EligibleGoalResponseDto')).toEqual([
      'goalId',
      'name',
      'priority',
      'project',
    ]);
    expect(requiredOf('EligibleGoalProjectResponseDto')).toEqual([
      'id',
      'name',
      'priority',
    ]);
  });

  it('describes reading the Expected Attention: a required goalId array of 1 to 100 UUIDs in repeated form, 200 no-store, 400, 401, 403 and 404 ApiError (US-06-05-api AC-4, AC-5, AC-6)', () => {
    const operation = document.paths['/api/v1/focus/expected-attention']
      ?.get as
      | (Operation & {
          operationId?: string;
          parameters?: {
            name: string;
            in: string;
            required?: boolean;
            explode?: boolean;
            schema?: {
              type?: string;
              minItems?: number;
              maxItems?: number;
              items?: { type?: string; format?: string };
            };
          }[];
        })
      | undefined;

    expect(operation?.operationId).toBe('getExpectedAttention');
    expect(operation?.parameters).toEqual([
      expect.objectContaining({ name: 'goalId', in: 'query', required: true }),
    ]);
    const goalId = operation!.parameters![0]!;
    expect(goalId.schema).toMatchObject({
      type: 'array',
      minItems: 1,
      maxItems: 100,
      items: { type: 'string', format: 'uuid' },
    });
    expect(goalId.explode).not.toBe(false);
    expect(
      operation?.responses['200']?.content?.['application/json']?.schema?.$ref,
    ).toBe('#/components/schemas/ExpectedAttentionResponseDto');
    expect(operation?.responses['200']?.headers).toHaveProperty(
      'Cache-Control',
    );
    for (const status of ['400', '401', '403', '404']) {
      expect(
        operation?.responses[status]?.content?.['application/json']?.schema
          ?.$ref,
      ).toBe('#/components/schemas/ApiError');
    }
    const requiredOf = (name: string) =>
      [
        ...((document.components.schemas[name] as { required?: string[] })
          ?.required ?? []),
      ].sort();
    expect(requiredOf('ExpectedAttentionResponseDto')).toEqual(['items']);
    expect(requiredOf('ExpectedAttentionItemResponseDto')).toEqual([
      'expectedAttention',
      'goalId',
    ]);
  });

  it.each([
    [
      '/api/v1/focus/impact/project-archive/{projectId}',
      'projectId',
      'getProjectArchiveImpact',
      'ProjectArchiveImpactResponseDto',
    ],
    [
      '/api/v1/focus/impact/goal-archive/{goalId}',
      'goalId',
      'getGoalArchiveImpact',
      'GoalArchiveImpactResponseDto',
    ],
    [
      '/api/v1/focus/impact/goal-completion/{goalId}',
      'goalId',
      'getGoalCompletionImpact',
      'GoalCompletionImpactResponseDto',
    ],
  ])(
    'describes reading the impact %s: a required uuid path ID, 200 no-store, 400, 401, 403 and 404 ApiError (US-06-21-api AC-5)',
    (path, param, operationId, schema) => {
      const operation = document.paths[path]?.get as
        | (Operation & {
            operationId?: string;
            parameters?: {
              name: string;
              in: string;
              required?: boolean;
              schema?: { type?: string; format?: string };
            }[];
          })
        | undefined;

      expect(operation?.operationId).toBe(operationId);
      expect(operation?.parameters).toEqual([
        expect.objectContaining({ name: param, in: 'path', required: true }),
      ]);
      expect(operation!.parameters![0]!.schema).toMatchObject({
        type: 'string',
        format: 'uuid',
      });
      expect(
        operation?.responses['200']?.content?.['application/json']?.schema
          ?.$ref,
      ).toBe(`#/components/schemas/${schema}`);
      expect(operation?.responses['200']?.headers).toHaveProperty(
        'Cache-Control',
      );
      for (const status of ['400', '401', '403', '404']) {
        expect(
          operation?.responses[status]?.content?.['application/json']?.schema
            ?.$ref,
        ).toBe('#/components/schemas/ApiError');
      }
    },
  );

  it('describes the impact answers: required properties and date-formatted weeks (US-06-21-api AC-1..AC-4)', () => {
    const schemaOf = (name: string) =>
      document.components.schemas[name] as
        | {
            required?: string[];
            properties?: Record<string, { type?: string; format?: string }>;
          }
        | undefined;
    const requiredOf = (name: string) =>
      [...(schemaOf(name)?.required ?? [])].sort();

    expect(requiredOf('ProjectArchiveImpactResponseDto')).toEqual([
      'goalCount',
      'weeks',
    ]);
    expect(requiredOf('GoalArchiveImpactResponseDto')).toEqual(['weeks']);
    expect(requiredOf('GoalCompletionImpactResponseDto')).toEqual([
      'staysInCurrentWeek',
      'weeks',
    ]);
    expect(requiredOf('AffectedWeekResponseDto')).toEqual([
      'weekEnd',
      'weekStart',
    ]);
    expect(schemaOf('AffectedWeekResponseDto')?.properties).toMatchObject({
      weekStart: { type: 'string', format: 'date' },
      weekEnd: { type: 'string', format: 'date' },
    });
    expect(
      schemaOf('ProjectArchiveImpactResponseDto')?.properties?.goalCount,
    ).toMatchObject({ type: 'integer' });
    expect(
      schemaOf('GoalCompletionImpactResponseDto')?.properties
        ?.staysInCurrentWeek,
    ).toMatchObject({ type: 'boolean' });
  });

  const INSIGHTS = [
    {
      kind: 'missing_activity',
      schema: 'MissingActivityInsightResponseDto',
      fields: {},
    },
    {
      kind: 'underallocated_plan',
      schema: 'UnderallocatedPlanInsightResponseDto',
      fields: { unallocated: { type: 'integer', minimum: 1, maximum: 99 } },
    },
    {
      kind: 'unplanned_attention',
      schema: 'UnplannedAttentionInsightResponseDto',
      fields: { unplanned: { type: 'number' } },
    },
    {
      kind: 'deviation',
      schema: 'DeviationInsightResponseDto',
      fields: {
        goalId: { type: 'string', format: 'uuid' },
        plannedAttention: { type: 'integer', minimum: 1, maximum: 100 },
        actual: { type: 'number' },
        deviation: { type: 'number' },
      },
    },
  ];
  const refOf = (schema: string) => `#/components/schemas/${schema}`;

  it('describes the Dashboard insights: a required array of at most 4, a oneOf of four schemas told apart by kind (US-07-03-api AC-2, AC-3, AC-4, AC-5)', () => {
    type Property = {
      type?: string;
      format?: string;
      enum?: string[];
      nullable?: boolean;
      minimum?: number;
      maximum?: number;
      maxItems?: number;
      items?: {
        oneOf?: { $ref: string }[];
        discriminator?: {
          propertyName: string;
          mapping?: Record<string, string>;
        };
      };
    };
    const schemaOf = (name: string) =>
      document.components.schemas[name] as
        | { properties?: Record<string, Property>; required?: string[] }
        | undefined;
    const version = schemaOf('DashboardVersionResponseDto');
    const insights = version?.properties?.['insights'];

    expect(version?.required).toContain('insights');
    expect(insights).toMatchObject({ type: 'array', maxItems: 4 });
    expect(insights?.nullable).toBeFalsy();
    expect(
      (insights?.items?.oneOf ?? []).map((item) => item.$ref).sort(),
    ).toEqual(INSIGHTS.map(({ schema }) => refOf(schema)).sort());
    expect(insights?.items?.discriminator).toEqual({
      propertyName: 'kind',
      mapping: Object.fromEntries(
        INSIGHTS.map(({ kind, schema }) => [kind, refOf(schema)]),
      ),
    });
    for (const { kind, schema, fields } of INSIGHTS) {
      const properties = schemaOf(schema)?.properties ?? {};
      const names = ['kind', ...Object.keys(fields)].sort();
      expect(Object.keys(properties).sort()).toEqual(names);
      expect([...(schemaOf(schema)?.required ?? [])].sort()).toEqual(names);
      expect(properties['kind']).toMatchObject({
        type: 'string',
        enum: [kind],
      });
      for (const property of Object.values(properties)) {
        expect(property.nullable).toBeFalsy();
      }
      for (const [name, expected] of Object.entries(fields)) {
        expect(properties[name]).toMatchObject(expected);
        if (!('minimum' in expected)) {
          expect(properties[name]).not.toHaveProperty('minimum');
          expect(properties[name]).not.toHaveProperty('maximum');
        }
      }
    }
    expect(
      schemaOf('VersionAttentionResponseDto')?.properties,
    ).not.toHaveProperty('insights');
  });

  it('describes listing the past weeks: optional limit (1 to 100, default 25) and cursor, 200 no-store, 400 and 401 ApiError (US-08-01-api AC-1, AC-2, AC-3, AC-6)', () => {
    const operation = document.paths['/api/v1/reflections/weeks']?.get as
      | (Omit<Operation, 'parameters'> & {
          operationId?: string;
          tags?: string[];
          parameters?: { name: string; schema?: object }[];
        })
      | undefined;
    const parameter = (name: string) =>
      operation?.parameters?.find((candidate) => candidate.name === name);

    expect(operation?.operationId).toBe('listPastWeeks');
    expect(operation?.tags).toEqual(['reflections']);
    expect(
      (operation?.parameters ?? []).map((item) => item.name).sort(),
    ).toEqual(['cursor', 'limit']);
    for (const name of ['cursor', 'limit']) {
      expect(parameter(name)).toMatchObject({ in: 'query', required: false });
    }
    expect(parameter('limit')?.schema).toMatchObject({
      minimum: 1,
      maximum: 100,
      default: 25,
    });
    expect(
      operation?.responses['200']?.content?.['application/json']?.schema?.$ref,
    ).toBe('#/components/schemas/PastWeekPageResponseDto');
    expect(operation?.responses['200']?.headers).toHaveProperty(
      'Cache-Control',
    );
    for (const status of ['400', '401']) {
      expect(
        operation?.responses[status]?.content?.['application/json']?.schema
          ?.$ref,
      ).toBe('#/components/schemas/ApiError');
    }
    const schemaOf = (name: string) =>
      document.components.schemas[name] as {
        required?: string[];
        properties: Record<string, { enum?: string[]; nullable?: boolean }>;
      };
    const week = schemaOf('PastWeekResponseDto');
    expect(week.properties['status']?.enum).toEqual(['pending', 'finalized']);
    expect(week.properties['finalizedAt']?.nullable).toBe(true);
    expect(schemaOf('PastWeekPageResponseDto').required).toContain(
      'firstWeekEnd',
    );
  });

  it('describes the week review: a required week, 200 no-store, 400 and 401 ApiError, its nullable fields and no deviation of an outside Goal (US-08-02-api AC-1, AC-2, AC-4)', () => {
    const operation = document.paths['/api/v1/reflections/weeks/{week}']
      ?.get as
      | (Omit<Operation, 'parameters'> & {
          operationId?: string;
          tags?: string[];
          parameters?: { name: string; in: string; required?: boolean }[];
        })
      | undefined;
    type Property = {
      $ref?: string;
      nullable?: boolean;
      allOf?: { $ref: string }[];
      items?: { $ref: string };
    };
    const schemaAt = (ref: string | undefined) =>
      document.components.schemas[ref?.split('/').at(-1) ?? ''] as
        | { required?: string[]; properties: Record<string, Property> }
        | undefined;
    const responseRef = (status: string) =>
      operation?.responses[status]?.content?.['application/json']?.schema?.$ref;

    expect(operation?.operationId).toBe('getWeekReview');
    expect(operation?.tags).toEqual(['reflections']);
    expect(operation?.parameters).toEqual([
      expect.objectContaining({ name: 'week', in: 'path', required: true }),
    ]);
    expect(operation?.responses['200']?.headers).toHaveProperty(
      'Cache-Control',
    );
    for (const status of ['400', '401']) {
      expect(responseRef(status)).toBe('#/components/schemas/ApiError');
    }
    const review = schemaAt(responseRef('200'));
    expect(review?.required).toContain('attention');
    // US-08-09-api AC-2: what Finalize is sent back.
    expect(review?.required).toContain('reviewVersion');
    expect(review?.properties['finalizedAt']?.nullable).toBe(true);
    const attentionProperty = review?.properties['attention'];
    const attention = schemaAt(
      attentionProperty?.$ref ?? attentionProperty?.allOf?.[0]?.$ref,
    );
    for (const name of ['original', 'current']) {
      const property = attention?.properties[name];
      expect(property?.nullable).toBe(true);
      const version = schemaAt(property?.allOf?.[0]?.$ref);
      const planned = schemaAt(version?.properties['goals']?.items?.$ref);
      const outside = schemaAt(
        version?.properties['unplannedGoals']?.items?.$ref,
      );
      expect(planned?.properties['deviation']?.nullable).toBe(true);
      expect(outside?.properties).toHaveProperty('actual');
      expect(outside?.properties).not.toHaveProperty('deviation');
    }
  });

  it('describes the progress of the week review: a required list of items with required integer start, end and change and no minutes (US-08-03-api AC-1)', () => {
    type Schema = {
      required?: string[];
      properties: Record<
        string,
        {
          type?: string;
          nullable?: boolean;
          minimum?: number;
          maximum?: number;
          items?: { $ref: string };
        }
      >;
    };
    const schemaAt = (ref: string | undefined) =>
      document.components.schemas[ref?.split('/').at(-1) ?? ''] as
        Schema | undefined;
    const review = schemaAt(
      document.paths['/api/v1/reflections/weeks/{week}']?.get?.responses['200']
        ?.content?.['application/json']?.schema?.$ref,
    );

    expect(review?.required).toContain('progress');
    expect(review?.properties['progress']?.type).toBe('array');
    const item = schemaAt(review?.properties['progress']?.items?.$ref);
    const fields = [
      'archived',
      'change',
      'completed',
      'end',
      'goalId',
      'name',
      'project',
      'start',
    ];
    expect(Object.keys(item?.properties ?? {}).sort()).toEqual(fields);
    expect([...(item?.required ?? [])].sort()).toEqual(fields);
    for (const property of Object.values(item?.properties ?? {})) {
      expect(property.nullable ?? false).toBe(false);
    }
    for (const [name, minimum] of [
      ['start', 0],
      ['end', 0],
      ['change', -100],
    ] as const) {
      expect(item?.properties[name]).toMatchObject({
        type: 'integer',
        minimum,
        maximum: 100,
      });
    }
  });

  it('describes the time by Goal and day of the week review: a required list of items with exactly seven days (US-08-04-api AC-1)', () => {
    type Schema = {
      required?: string[];
      properties: Record<
        string,
        {
          type?: string;
          format?: string;
          nullable?: boolean;
          minimum?: number;
          maximum?: number;
          minItems?: number;
          maxItems?: number;
          items?: { $ref: string };
        }
      >;
    };
    const schemaAt = (ref: string | undefined) =>
      document.components.schemas[ref?.split('/').at(-1) ?? ''] as
        Schema | undefined;
    const review = schemaAt(
      document.paths['/api/v1/reflections/weeks/{week}']?.get?.responses['200']
        ?.content?.['application/json']?.schema?.$ref,
    );
    const expectFields = (schema: Schema | undefined, fields: string[]) => {
      expect(Object.keys(schema?.properties ?? {}).sort()).toEqual(fields);
      expect([...(schema?.required ?? [])].sort()).toEqual(fields);
      for (const property of Object.values(schema?.properties ?? {})) {
        expect(property.nullable ?? false).toBe(false);
      }
    };

    expect(review?.required).toContain('weeklyAttention');
    expect(review?.properties['weeklyAttention']?.type).toBe('array');
    const item = schemaAt(review?.properties['weeklyAttention']?.items?.$ref);
    expectFields(item, [
      'archived',
      'completed',
      'days',
      'goalId',
      'name',
      'project',
    ]);
    expect(item?.properties['days']).toMatchObject({
      type: 'array',
      minItems: 7,
      maxItems: 7,
    });
    const day = schemaAt(item?.properties['days']?.items?.$ref);
    expectFields(day, ['date', 'minutes']);
    expect(day?.properties['date']).toMatchObject({
      type: 'string',
      format: 'date',
    });
    expect(day?.properties['minutes']).toMatchObject({
      type: 'integer',
      minimum: 0,
    });
    expect(day?.properties['minutes']).not.toHaveProperty('maximum');
  });

  it('describes reading and saving the answers of a week: statuses, the request limits and the required response fields (US-08-06-api AC-1, AC-2, AC-4)', () => {
    type Body = { content?: Record<string, { schema?: { $ref?: string } }> };
    type Documented = Operation & {
      operationId?: string;
      tags?: string[];
      requestBody?: Body;
    };
    const path = document.paths['/api/v1/reflections/weeks/{week}/answers'];
    const read = path?.['get'] as Documented | undefined;
    const save = path?.['put'] as Documented | undefined;
    const refOf = (body: Body | undefined) =>
      body?.content?.['application/json']?.schema?.$ref;
    const schemaAt = (ref: string | undefined) =>
      document.components.schemas[ref?.split('/').at(-1) ?? ''] as
        { required?: string[]; properties: Record<string, object> } | undefined;
    const answers = ['didNotGoAsPlanned', 'wentWell', 'willChangeNextWeek'];
    const fields = [...answers, 'version'].sort();

    expect(read?.operationId).toBe('getWeekAnswers');
    expect(save?.operationId).toBe('saveWeekAnswers');
    for (const operation of [read, save]) {
      expect(operation?.tags).toEqual(['reflections']);
      expect(operation?.parameters).toEqual([
        expect.objectContaining({ name: 'week', in: 'path', required: true }),
      ]);
    }
    expect(Object.keys(read?.responses ?? {}).sort()).toEqual([
      '200',
      '400',
      '401',
    ]);
    expect(Object.keys(save?.responses ?? {}).sort()).toEqual([
      '200',
      '400',
      '401',
      '409',
    ]);
    expect(read?.responses['200']?.headers).toHaveProperty('Cache-Control');
    expect(refOf(save?.responses['409'])).toBe('#/components/schemas/ApiError');

    const body = schemaAt(refOf(save?.requestBody));
    expect([...(body?.required ?? [])].sort()).toEqual(fields);
    for (const name of answers) {
      expect(body?.properties[name]).toMatchObject({
        type: 'string',
        maxLength: 2000,
      });
    }
    expect(body?.properties['version']).toMatchObject({
      type: 'integer',
      minimum: 0,
      maximum: 2147483647,
    });
    for (const operation of [read, save]) {
      const response = schemaAt(refOf(operation?.responses['200']));
      expect([...(response?.required ?? [])].sort()).toEqual(fields);
    }
  });

  it('describes finalizing a week: a required week and confirmation, 200 PastWeekResponseDto, 400, 401 and 409 ApiError (US-08-09-api AC-1, AC-7)', () => {
    const operation = document.paths[
      '/api/v1/reflections/weeks/{week}/finalize'
    ]?.['post'] as
      | (Operation & {
          operationId?: string;
          tags?: string[];
          requestBody?: {
            required?: boolean;
            content?: { 'application/json'?: { schema?: { $ref?: string } } };
          };
        })
      | undefined;
    const refOf = (status: string) =>
      operation?.responses[status]?.content?.['application/json']?.schema?.$ref;
    const bodyRef =
      operation?.requestBody?.content?.['application/json']?.schema?.$ref;

    expect(operation?.operationId).toBe('finalizeWeek');
    expect(operation?.tags).toEqual(['reflections']);
    expect(operation?.parameters).toEqual([
      expect.objectContaining({ name: 'week', in: 'path', required: true }),
    ]);
    expect(operation?.requestBody?.required).toBe(true);
    expect(bodyRef).toBe('#/components/schemas/FinalizeWeekRequestDto');
    const body = document.components.schemas['FinalizeWeekRequestDto'] as
      { required?: string[] } | undefined;
    expect([...(body?.required ?? [])].sort()).toEqual([
      'answersVersion',
      'reviewVersion',
    ]);
    expect(Object.keys(operation?.responses ?? {}).sort()).toEqual([
      '200',
      '400',
      '401',
      '409',
    ]);
    expect(refOf('409')).toBe('#/components/schemas/ApiError');
    expect(refOf('200')).toBe('#/components/schemas/PastWeekResponseDto');
    expect(refOf('400')).toBe('#/components/schemas/ApiError');
    expect(refOf('401')).toBe('#/components/schemas/ApiError');
  });

  it('writes a week only by the plan, answers and finalize operations, so none reopens it (US-08-08-api AC-4)', () => {
    const notByWeek = ['auth', 'account', 'projects', 'goals', 'contributions'];
    const writes = Object.entries(document.paths)
      .filter(
        ([path]) =>
          path.includes('{week}') ||
          !notByWeek.includes(path.split('/')[3] ?? ''),
      )
      .flatMap(([path, operations]) =>
        Object.keys(operations)
          .filter((method) => method !== 'get')
          .map((method) => method + ' ' + path),
      );

    expect(writes.sort()).toEqual([
      'post /api/v1/focus/plans/{week}',
      'post /api/v1/reflections/weeks/{week}/finalize',
      'put /api/v1/focus/plans/{week}',
      'put /api/v1/reflections/weeks/{week}/answers',
    ]);
  });

  const clientFile = (path: string) =>
    readFileSync(
      new URL(`../../../packages/api-client/${path}`, import.meta.url),
      'utf8',
    );

  it('keeps the committed generated types current with openapi.json (US-07-03-api AC-5)', async () => {
    const output = await mkdtemp(join(tmpdir(), 'api-client-'));
    const generated = (file: string) =>
      readFileSync(join(output, file), 'utf8');
    // `-o` drops the config's `importFileExtension`, so compare without it.
    const exportsOf = (index: string) =>
      index.replaceAll('./types.gen.js', './types.gen');
    try {
      // The pinned generator, in its package; it writes only to the temporary directory.
      await promisify(execFile)(
        'pnpm',
        [
          '--filter',
          '@archipelago/api-client',
          'exec',
          'openapi-ts',
          '-i',
          'openapi.json',
          '-o',
          output,
        ],
        { cwd: new URL('../../../', import.meta.url) },
      );

      expect(generated('types.gen.ts')).toBe(
        clientFile('src/generated/types.gen.ts'),
      );
      expect(exportsOf(generated('index.ts'))).toBe(
        exportsOf(clientFile('src/generated/index.ts')),
      );
    } finally {
      await rm(output, { recursive: true, force: true });
    }
  }, 60_000);

  it('generates the Dashboard insights as the union of the four types, each with its literal kind (US-07-03-api AC-5)', () => {
    const types = clientFile('src/generated/types.gen.ts');
    const typeOf = (name: string) =>
      new RegExp(`^export type ${name} = \\{$.*?^\\};$`, 'ms').exec(
        types,
      )?.[0] ?? '';
    const union = /^ {4}insights: Array<([^>]*)>;$/m.exec(
      typeOf('DashboardVersionResponseDto'),
    )?.[1];
    const exported = clientFile('src/generated/index.ts');

    // A member may carry the generator's own `({ kind: '…' } & Dto)` wrapper.
    expect(union?.match(/\w+InsightResponseDto/g)?.sort()).toEqual(
      INSIGHTS.map(({ schema }) => schema).sort(),
    );
    for (const { kind, schema } of INSIGHTS) {
      expect(typeOf(schema)).toMatch(new RegExp(`^ {4}kind: '${kind}';$`, 'm'));
      expect(exported).toMatch(new RegExp(`\\b${schema}\\b`));
    }
  });

  it('equals the committed packages/api-client/openapi.json (drift check)', () => {
    const committed: unknown = JSON.parse(
      readFileSync(
        new URL('../../../packages/api-client/openapi.json', import.meta.url),
        'utf8',
      ),
    );

    expect(document).toEqual(committed);
  });
});
