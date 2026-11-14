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
