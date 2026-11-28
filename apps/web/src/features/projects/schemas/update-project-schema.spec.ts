import { descriptionVectors, storedNameVectors } from '@archipelago/shared/validation-vectors';
import type { ZodType } from 'zod';
import { updateProjectRequestSchema, updateProjectSchema } from './update-project-schema';

const schemas = [
  ['form schema', updateProjectSchema],
  ['request schema', updateProjectRequestSchema],
] as const satisfies readonly (readonly [string, ZodType])[];

const base = { name: 'Health', priority: 'P1', description: '', version: 1 };
const withName = (name: string) => ({ ...base, name });
const withDescription = (description: string) => ({ ...base, description });

function codesOf(schema: ZodType, input: unknown, field: string): string[] {
  const result = schema.safeParse(input);
  if (result.success) return [];
  return result.error.issues.filter((issue) => issue.path[0] === field).map((i) => i.message);
}

describe.each(schemas)('%s vectors (AC-2, ADR-004)', (_label, schema) => {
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

  it.each([
    ['a missing priority', { name: 'Health', description: '', version: 1 }],
    ['an unknown priority', { ...base, priority: 'P4' }],
    ['a lowercase priority', { ...base, priority: 'p1' }],
  ])('reports %s as is_in', (_name, input) => {
    expect(codesOf(schema, input, 'priority')[0]).toBe('is_in');
  });

  it.each(['P1', 'P2', 'P3'])('accepts priority %s', (priority) => {
    expect(schema.safeParse({ ...base, priority }).data).toMatchObject({ priority });
  });
});

describe('updateProjectRequestSchema body (AC-2, AC-4)', () => {
  it.each([1, 2147483647])('accepts version %d', (version) => {
    expect(updateProjectRequestSchema.safeParse({ ...base, version }).data).toMatchObject({
      version,
    });
  });

  it.each([
    ['zero', 0],
    ['over the integer bound', 2147483648],
    ['a fraction', 1.5],
    ['a numeric string', '3'],
    ['null', null],
    ['missing', undefined],
  ])('rejects a version that is %s', (_name, version) => {
    const result = updateProjectRequestSchema.safeParse({ ...base, version });

    expect(result.success).toBe(false);
    expect(codesOf(updateProjectRequestSchema, { ...base, version }, 'version').length).toBe(1);
  });

  it.each([
    ['absent', { name: 'Health', priority: 'P1', version: 2 }],
    ['null', { name: 'Health', priority: 'P1', description: null, version: 2 }],
  ])('turns a %s description into null', (_name, input) => {
    expect(updateProjectRequestSchema.safeParse(input).data).toEqual({
      name: 'Health',
      priority: 'P1',
      description: null,
      version: 2,
    });
  });

  it('strips workspaceId, status and every other unknown key', () => {
    const result = updateProjectRequestSchema.safeParse({
      ...withDescription('Notes'),
      workspaceId: '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f',
      status: 'archived',
    });

    expect(result.data).toEqual({
      name: 'Health',
      priority: 'P1',
      description: 'Notes',
      version: 1,
    });
  });
});
