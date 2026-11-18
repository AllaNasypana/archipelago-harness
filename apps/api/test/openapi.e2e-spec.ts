import { readFileSync } from 'node:fs';
import type { INestApplication } from '@nestjs/common';
import { buildOpenApiDocument } from '../src/openapi.js';
import { createE2eApp } from './support/e2e-app.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';

interface Operation {
  parameters?: { name: string; in: string; required?: boolean }[];
  responses: Record<
    string,
    {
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
