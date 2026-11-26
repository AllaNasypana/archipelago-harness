import { descriptionVectors, storedNameVectors } from '@archipelago/shared/validation-vectors';
import type { ZodType } from 'zod';
import { createProjectRequestSchema, createProjectSchema } from './create-project-schema';

const schemas = [
  ['form schema', createProjectSchema],
  ['request schema', createProjectRequestSchema],
] as const satisfies readonly (readonly [string, ZodType])[];

const withName = (name: string) => ({ name, priority: 'P1', description: '' });
const withDescription = (description: string) => ({ name: 'Health', priority: 'P1', description });

function codesOf(schema: ZodType, input: unknown, field: string): string[] {
  const result = schema.safeParse(input);
  if (result.success) return [];
  return result.error.issues.filter((issue) => issue.path[0] === field).map((i) => i.message);
}

describe.each(schemas)('%s vectors (AC-2, AC-6, ADR-004)', (_label, schema) => {
  it.each(storedNameVectors.accept.map((v) => [v.note, v] as const))(
    'accepts the name vector "%s" and yields its stored form',
    (_note, vector) => {
      const result = schema.safeParse(withName(vector.value));

      expect(result.success).toBe(true);
      expect(result.data).toMatchObject({ name: vector.stored });
    },
  );

  it.each(storedNameVectors.reject.map((v) => [v.note, v] as const))(
    'rejects the name vector "%s"',
    (_note, vector) => {
      expect(schema.safeParse(withName(vector.value)).success).toBe(false);
      expect(codesOf(schema, withName(vector.value), 'name').length).toBeGreaterThan(0);
    },
  );

  it.each(descriptionVectors.accept.map((v) => [v.note, v] as const))(
    'accepts the description vector "%s" and yields its stored form',
    (_note, vector) => {
      const result = schema.safeParse(withDescription(vector.value));

      expect(result.success).toBe(true);
      expect(result.data).toMatchObject({ description: vector.stored });
    },
  );

  it.each(descriptionVectors.reject.map((v) => [v.note, v] as const))(
    'rejects the description vector "%s"',
    (_note, vector) => {
      expect(schema.safeParse(withDescription(vector.value)).success).toBe(false);
      expect(codesOf(schema, withDescription(vector.value), 'description').length).toBeGreaterThan(
        0,
      );
    },
  );
});

describe.each(schemas)('%s codes (AC-2)', (_label, schema) => {
  it.each([
    ['an empty name', '', 'min_length'],
    ['a one-character name', 'A', 'min_length'],
    ['a 101-unit name', 'a'.repeat(101), 'max_length'],
    ['a name with NUL', 'Al\u0000', 'control_characters'],
  ])('reports %s as %s', (_name, name, code) => {
    expect(codesOf(schema, withName(name), 'name')[0]).toBe(code);
  });

  it('reports a description over 1000 units as max_length', () => {
    expect(codesOf(schema, withDescription('a'.repeat(1001)), 'description')[0]).toBe('max_length');
  });

  it('reports a description with a control character as control_characters', () => {
    expect(codesOf(schema, withDescription('a\u0000b'), 'description')[0]).toBe(
      'control_characters',
    );
  });

  it.each([
    ['a missing priority', { name: 'Health', description: '' }],
    ['an unknown priority', { name: 'Health', priority: 'P4', description: '' }],
    ['a lowercase priority', { name: 'Health', priority: 'p1', description: '' }],
    ['a non-string priority', { name: 'Health', priority: 1, description: '' }],
  ])('reports %s as is_in', (_name, input) => {
    expect(codesOf(schema, input, 'priority')[0]).toBe('is_in');
  });

  it.each(['P1', 'P2', 'P3'])('accepts priority %s', (priority) => {
    expect(schema.safeParse({ name: 'Health', priority, description: '' }).data).toMatchObject({
      priority,
    });
  });

  it('counts the description length on the trimmed text', () => {
    expect(schema.safeParse(withDescription(` ${'a'.repeat(1000)} `)).success).toBe(true);
  });
});

describe('createProjectRequestSchema body (AC-6)', () => {
  it.each([
    ['absent', { name: 'Health', priority: 'P1' }],
    ['null', { name: 'Health', priority: 'P1', description: null }],
  ])('turns a %s description into null', (_name, input) => {
    expect(createProjectRequestSchema.safeParse(input).data).toEqual({
      name: 'Health',
      priority: 'P1',
      description: null,
    });
  });

  it('strips workspaceId and every other unknown key', () => {
    const result = createProjectRequestSchema.safeParse({
      ...withDescription('Notes'),
      workspaceId: '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f',
      version: 3,
    });

    expect(result.data).toEqual({ name: 'Health', priority: 'P1', description: 'Notes' });
  });
});
