import {
  deadlineVectors,
  descriptionVectors,
  storedNameVectors,
} from '@archipelago/shared/validation-vectors';
import type { ZodType } from 'zod';
import { updateGoalRequestSchema, updateGoalSchema } from './update-goal-schema';

const schemas = [
  ['form schema', updateGoalSchema],
  ['request schema', updateGoalRequestSchema],
] as const satisfies readonly (readonly [string, ZodType])[];

const base = { name: 'Health', priority: 'P1', description: '' };
/** The form holds the raw empty Deadline text; the request carries `null` (`""` is rejected). */
const bases = new Map<ZodType, Record<string, unknown>>([
  [updateGoalSchema, { ...base, deadline: '' }],
  [updateGoalRequestSchema, { ...base, deadline: null, version: 3 }],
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
    'accepts the name vector "%s" and yields its stored form (AC-2)',
    (_note, vector) => {
      const result = schema.safeParse(withField(schema, 'name', vector.value));

      expect(result.success).toBe(true);
      expect(result.data).toMatchObject({ name: vector.stored });
    },
  );

  it.each(storedNameVectors.reject.map((v) => [v.note, v] as const))(
    'rejects the name vector "%s" with a name code (AC-2)',
    (_note, vector) => {
      expect(['min_length', 'max_length', 'control_characters']).toContain(
        codesOf(schema, withField(schema, 'name', vector.value), 'name')[0],
      );
    },
  );

  it.each(descriptionVectors.accept.map((v) => [v.note, v] as const))(
    'accepts the description vector "%s" and yields its stored form (AC-2)',
    (_note, vector) => {
      const result = schema.safeParse(withField(schema, 'description', vector.value));

      expect(result.success).toBe(true);
      expect(result.data).toMatchObject({ description: vector.stored });
    },
  );

  it.each(descriptionVectors.reject.map((v) => [v.note, v] as const))(
    'rejects the description vector "%s" with a description code (AC-2)',
    (_note, vector) => {
      expect(['max_length', 'control_characters']).toContain(
        codesOf(schema, withField(schema, 'description', vector.value), 'description')[0],
      );
    },
  );

  it.each(deadlineVectors.accept.map((v) => [v.note, v] as const))(
    'accepts the deadline vector "%s" unchanged (AC-2)',
    (_note, vector) => {
      const result = schema.safeParse(withField(schema, 'deadline', vector.value));

      expect(result.success).toBe(true);
      expect(result.data).toMatchObject({ deadline: vector.value });
    },
  );

  it.each([
    ['an empty name', '', 'min_length'],
    ['a 101-unit name', 'a'.repeat(101), 'max_length'],
    ['a name with NUL', 'Al\u0000', 'control_characters'],
  ])('reports %s as %s (AC-2)', (_name, name, code) => {
    expect(codesOf(schema, withField(schema, 'name', name), 'name')[0]).toBe(code);
  });

  it.each([
    ['a missing priority', (s: ZodType) => without(s, 'priority')],
    ['an unknown priority', (s: ZodType) => withField(s, 'priority', 'P4')],
    ['a null priority', (s: ZodType) => withField(s, 'priority', null)],
  ])('reports %s as is_in (AC-2)', (_name, input) => {
    expect(codesOf(schema, input(schema), 'priority')[0]).toBe('is_in');
  });

  it('has no projectId: the Project cannot be changed (AC-1)', () => {
    const result = schema.safeParse({ ...baseOf(schema), projectId: 'not-a-uuid' });

    expect(result.success).toBe(true);
    expect(result.data).not.toHaveProperty('projectId');
  });
});

describe('form schema deadline (AC-2, D-03-19)', () => {
  it('reads an empty Deadline as no Deadline (null)', () => {
    expect(
      updateGoalSchema.safeParse(withField(updateGoalSchema, 'deadline', '')).data,
    ).toMatchObject({ deadline: null });
  });

  it.each(deadlineVectors.reject.filter((v) => v.value !== '').map((v) => [v.note, v] as const))(
    'rejects the deadline vector "%s" as calendar_date',
    (_note, vector) => {
      expect(
        codesOf(
          updateGoalSchema,
          withField(updateGoalSchema, 'deadline', vector.value),
          'deadline',
        )[0],
      ).toBe('calendar_date');
    },
  );
});

describe('request schema (AC-2, D-03-16)', () => {
  const schema = updateGoalRequestSchema;

  it.each(deadlineVectors.reject.map((v) => [v.note || 'empty', v] as const))(
    'rejects the deadline vector "%s" as calendar_date, the empty text included',
    (_note, vector) => {
      expect(codesOf(schema, withField(schema, 'deadline', vector.value), 'deadline')[0]).toBe(
        'calendar_date',
      );
    },
  );

  it.each([
    ['absent', without(schema, 'deadline')],
    ['null', withField(schema, 'deadline', null)],
  ])('turns a %s deadline into null', (_name, input) => {
    expect(schema.safeParse(input).data).toMatchObject({ deadline: null });
  });

  it.each([
    ['absent', without(schema, 'description')],
    ['null', withField(schema, 'description', null)],
  ])('turns a %s description into null', (_name, input) => {
    expect(schema.safeParse(input).data).toMatchObject({ description: null });
  });

  it('strips projectId, status, progress and every other unknown key', () => {
    const result = schema.safeParse({
      ...baseOf(schema),
      deadline: '2026-06-15',
      projectId: '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f',
      status: 'completed',
      progress: 50,
      workspaceId: 'w-1',
    });

    expect(result.data).toEqual({
      name: 'Health',
      priority: 'P1',
      description: null,
      deadline: '2026-06-15',
      version: 3,
    });
  });

  it.each([
    ['2147483647', 2147483647],
    ['1', 1],
  ])('accepts the version bound %s', (_name, version) => {
    expect(schema.safeParse(withField(schema, 'version', version)).success).toBe(true);
  });

  it.each([
    ['0', 0],
    ['2147483648', 2147483648],
    ['1.5', 1.5],
    ['"1"', '1'],
    ['null', null],
    ['missing', undefined],
  ])('rejects the version %s', (_name, version) => {
    expect(schema.safeParse(withField(schema, 'version', version)).success).toBe(false);
  });
});
