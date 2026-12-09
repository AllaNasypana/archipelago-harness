import {
  contributionVectors,
  descriptionVectors,
  storedNameVectors,
} from '@archipelago/shared/validation-vectors';
import type { ZodType } from 'zod';
import {
  boundedTextField,
  descriptionField,
  nameField,
  PRIORITIES,
  priorityField,
} from './form-fields';

const codesOf = (schema: ZodType, input: unknown): string[] => {
  const result = schema.safeParse(input);
  return result.success ? [] : result.error.issues.map((issue) => issue.message);
};

describe('form field schemas shared by Projects and Goals (R2, ADR-004)', () => {
  it('lists P1, P2 and P3 in order', () => {
    expect([...PRIORITIES]).toEqual(['P1', 'P2', 'P3']);
  });

  it.each(storedNameVectors.accept.map((v) => [v.note, v] as const))(
    'nameField accepts the vector "%s" and yields its stored form',
    (_note, vector) => {
      expect(nameField.safeParse(vector.value).data).toBe(vector.stored);
    },
  );

  it.each(storedNameVectors.reject.map((v) => [v.note, v] as const))(
    'nameField rejects the vector "%s" with a length or control code',
    (_note, vector) => {
      expect(['min_length', 'max_length', 'control_characters']).toContain(
        codesOf(nameField, vector.value)[0],
      );
    },
  );

  it.each([
    ['a non-string', 5, 'is_string'],
    ['a one-character name', 'A', 'min_length'],
    ['a 101-unit name', 'a'.repeat(101), 'max_length'],
    ['a name with NUL', 'Al\u0000', 'control_characters'],
  ])('nameField reports %s as %s', (_name, input, code) => {
    expect(codesOf(nameField, input)[0]).toBe(code);
  });

  it.each(descriptionVectors.accept.map((v) => [v.note, v] as const))(
    'descriptionField accepts the vector "%s" and yields its stored form',
    (_note, vector) => {
      expect(descriptionField.safeParse(vector.value).data).toBe(vector.stored);
    },
  );

  it.each(descriptionVectors.reject.map((v) => [v.note, v] as const))(
    'descriptionField rejects the vector "%s" with a length or control code',
    (_note, vector) => {
      expect(['max_length', 'control_characters']).toContain(
        codesOf(descriptionField, vector.value)[0],
      );
    },
  );

  it.each(['P1', 'P2', 'P3'])('priorityField accepts %s', (priority) => {
    expect(priorityField.safeParse(priority).data).toBe(priority);
  });

  it.each([undefined, null, 'P4', 'p1', 1])('priorityField reports %s as is_in', (input) => {
    expect(codesOf(priorityField, input)[0]).toBe('is_in');
  });
});

describe('boundedTextField (US-04-04-web AC-1, AC-2, ADR-004)', () => {
  it.each(contributionVectors.note.accept.map((v) => [v.note, v] as const))(
    'boundedTextField(500) accepts the note vector "%s" and yields its stored form (AC-2)',
    (_note, vector) => {
      expect(boundedTextField(500).safeParse(vector.value).data).toBe(vector.stored);
    },
  );

  it.each(contributionVectors.note.reject.map((v) => [v.note, v] as const))(
    'boundedTextField(500) rejects the note vector "%s" with a length or control code (AC-2)',
    (_note, vector) => {
      expect(['max_length', 'control_characters']).toContain(
        codesOf(boundedTextField(500), vector.value)[0],
      );
    },
  );

  it.each([
    ['a 501-unit text', 'a'.repeat(501), 'max_length'],
    ['a non-string', 5, 'is_string'],
  ])('boundedTextField(500) reports %s as %s (AC-2)', (_name, input, code) => {
    expect(codesOf(boundedTextField(500), input)[0]).toBe(code);
  });

  it('boundedTextField(1000) behaves as descriptionField on every description vector (AC-2)', () => {
    for (const { value } of [...descriptionVectors.accept, ...descriptionVectors.reject]) {
      expect(boundedTextField(1000).safeParse(value)).toEqual(descriptionField.safeParse(value));
    }
  });
});
