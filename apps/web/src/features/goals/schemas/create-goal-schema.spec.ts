import {
  deadlineVectors,
  descriptionVectors,
  storedNameVectors,
} from '@archipelago/shared/validation-vectors';
import type { ZodType } from 'zod';
import { createGoalRequestSchema, createGoalSchema } from './create-goal-schema';

const schemas = [
  ['form schema', createGoalSchema],
  ['request schema', createGoalRequestSchema],
] as const satisfies readonly (readonly [string, ZodType])[];

const PROJECT_ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f';
const base = { name: 'Health', projectId: PROJECT_ID, priority: 'P1', description: '' };
/** The form holds the raw empty text; the request carries `null` for no Deadline (`""` is rejected). */
const bases = new Map<ZodType, Record<string, unknown>>([
  [createGoalSchema, { ...base, deadline: '' }],
  [createGoalRequestSchema, { ...base, deadline: null }],
]);
const baseOf = (schema: ZodType) => bases.get(schema) as Record<string, unknown>;
const withField = (schema: ZodType, field: string, value: unknown) => ({
  ...baseOf(schema),
  [field]: value,
});
const without = (schema: ZodType, field: string) =>
  Object.fromEntries(Object.entries(baseOf(schema)).filter(([key]) => key !== field));

function codesOf(schema: ZodType, input: unknown, field: string): string[] {
  const result = schema.safeParse(input);
  if (result.success) return [];
  return result.error.issues.filter((issue) => issue.path[0] === field).map((i) => i.message);
}

describe.each(schemas)('%s vectors (AC-2, ADR-004)', (_label, schema) => {
  it.each(storedNameVectors.accept.map((v) => [v.note, v] as const))(
    'accepts the name vector "%s" and yields its stored form',
    (_note, vector) => {
      const result = schema.safeParse(withField(schema, 'name', vector.value));

      expect(result.success).toBe(true);
      expect(result.data).toMatchObject({ name: vector.stored });
    },
  );

  it.each(storedNameVectors.reject.map((v) => [v.note, v] as const))(
    'rejects the name vector "%s" with a name code',
    (_note, vector) => {
      expect(['min_length', 'max_length', 'control_characters']).toContain(
        codesOf(schema, withField(schema, 'name', vector.value), 'name')[0],
      );
    },
  );

  it.each(descriptionVectors.accept.map((v) => [v.note, v] as const))(
    'accepts the description vector "%s" and yields its stored form',
    (_note, vector) => {
      const result = schema.safeParse(withField(schema, 'description', vector.value));

      expect(result.success).toBe(true);
      expect(result.data).toMatchObject({ description: vector.stored });
    },
  );

  it.each(descriptionVectors.reject.map((v) => [v.note, v] as const))(
    'rejects the description vector "%s" with a description code',
    (_note, vector) => {
      expect(['max_length', 'control_characters']).toContain(
        codesOf(schema, withField(schema, 'description', vector.value), 'description')[0],
      );
    },
  );

  it.each(deadlineVectors.accept.map((v) => [v.note, v] as const))(
    'accepts the deadline vector "%s" unchanged',
    (_note, vector) => {
      const result = schema.safeParse(withField(schema, 'deadline', vector.value));

      expect(result.success).toBe(true);
      expect(result.data).toMatchObject({ deadline: vector.value });
    },
  );
});

describe('form schema deadline (AC-2, D-03-50)', () => {
  const schema = createGoalSchema;

  it('reads an empty Deadline as no Deadline (null)', () => {
    expect(createGoalSchema.safeParse(withField(schema, 'deadline', '')).data).toMatchObject({
      deadline: null,
    });
  });

  it.each(deadlineVectors.reject.filter((v) => v.value !== '').map((v) => [v.note, v] as const))(
    'rejects the deadline vector "%s" as calendar_date',
    (_note, vector) => {
      expect(
        codesOf(createGoalSchema, withField(schema, 'deadline', vector.value), 'deadline')[0],
      ).toBe('calendar_date');
    },
  );
});

describe('request schema deadline (AC-7, D-03-16)', () => {
  const schema = createGoalRequestSchema;

  it.each(deadlineVectors.reject.map((v) => [v.note || 'empty', v] as const))(
    'rejects the deadline vector "%s" as calendar_date, the empty text included',
    (_note, vector) => {
      expect(
        codesOf(
          createGoalRequestSchema,
          withField(schema, 'deadline', vector.value),
          'deadline',
        )[0],
      ).toBe('calendar_date');
    },
  );

  it.each([
    ['absent', without(schema, 'deadline')],
    ['null', withField(schema, 'deadline', null)],
  ])('turns a %s deadline into null', (_name, input) => {
    expect(createGoalRequestSchema.safeParse(input).data).toMatchObject({ deadline: null });
  });

  it.each([
    ['absent', without(schema, 'description')],
    ['null', withField(schema, 'description', null)],
  ])('turns a %s description into null', (_name, input) => {
    expect(createGoalRequestSchema.safeParse(input).data).toMatchObject({ description: null });
  });

  it('strips workspaceId and every other unknown key', () => {
    const result = createGoalRequestSchema.safeParse({
      ...baseOf(schema),
      deadline: '2026-06-15',
      workspaceId: PROJECT_ID,
      version: 3,
      status: 'completed',
    });

    expect(result.data).toEqual({
      name: 'Health',
      projectId: PROJECT_ID,
      priority: 'P1',
      description: null,
      deadline: '2026-06-15',
    });
  });
});

describe.each(schemas)('%s projectId (AC-2, C1)', (_label, schema) => {
  it.each([
    ['a version 4 UUID', '550e8400-e29b-41d4-a716-446655440000'],
    ['a version 7 UUID', PROJECT_ID],
    ['an uppercase UUID', PROJECT_ID.toUpperCase()],
  ])('accepts %s', (_name, projectId) => {
    expect(schema.safeParse(withField(schema, 'projectId', projectId)).data).toMatchObject({
      projectId,
    });
  });

  it.each([
    ['the empty text (nothing chosen)', ''],
    ['a malformed value', 'not-a-uuid'],
    ['version 0', '0190f5b8-5c2e-0a3b-9d4f-0a1b2c3d4e5f'],
    ['variant c', '0190f5b8-5c2e-7a3b-cd4f-0a1b2c3d4e5f'],
    ['a non-string', 7],
  ])('reports %s as is_uuid', (_name, projectId) => {
    expect(codesOf(schema, withField(schema, 'projectId', projectId), 'projectId')[0]).toBe(
      'is_uuid',
    );
  });
});

describe.each(schemas)('%s codes (AC-2)', (_label, schema) => {
  it.each([
    ['an empty name', '', 'min_length'],
    ['a one-character name', 'A', 'min_length'],
    ['a 101-unit name', 'a'.repeat(101), 'max_length'],
    ['a name with NUL', 'Al\u0000', 'control_characters'],
  ])('reports %s as %s', (_name, name, code) => {
    expect(codesOf(schema, withField(schema, 'name', name), 'name')[0]).toBe(code);
  });

  it.each([
    ['a missing priority', without(schema, 'priority')],
    ['an unknown priority', withField(schema, 'priority', 'P4')],
    ['a null priority (no radio checked)', withField(schema, 'priority', null)],
  ])('reports %s as is_in', (_name, input) => {
    expect(codesOf(schema, input, 'priority')[0]).toBe('is_in');
  });

  it('accepts a valid Goal and yields the normalized values', () => {
    expect(
      schema.safeParse({ ...baseOf(schema), name: ' Health  Plan ', description: ' Notes ' }).data,
    ).toMatchObject({ name: 'Health Plan', priority: 'P1', description: 'Notes' });
  });
});
