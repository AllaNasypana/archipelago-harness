import {
  descriptionVectors,
  storedNameVectors,
} from '@archipelago/shared/validation-vectors';
import { ApiErrorException } from '../../../common/api-error.js';
import { createValidationPipe } from '../../../common/validation-pipe.js';
import { CreateProjectRequestDto } from './create-project.request.dto.js';

const metadata = { type: 'body', metatype: CreateProjectRequestDto } as const;
const validate = (body: unknown) =>
  createValidationPipe().transform(body, metadata);
const valid = { name: 'Health', priority: 'P1' };

async function fieldErrorsOf(body: unknown): Promise<Record<string, string[]>> {
  const error: unknown = await validate(body).then(
    () => undefined,
    (caught: unknown) => caught,
  );
  expect(error).toBeInstanceOf(ApiErrorException);
  const response = (error as ApiErrorException).getResponse() as {
    code: string;
    fieldErrors: Record<string, string[]>;
  };
  expect(response.code).toBe('validation_failed');
  return response.fieldErrors;
}

describe('CreateProjectRequestDto', () => {
  describe('name: storedNameVectors (AC-2, ADR-004)', () => {
    it.each(storedNameVectors.accept)(
      'accepts $note',
      async ({ value, stored }) => {
        const dto = (await validate({
          ...valid,
          name: value,
        })) as CreateProjectRequestDto;

        expect(dto).toBeInstanceOf(CreateProjectRequestDto);
        expect(dto.name).toBe(stored);
      },
    );

    it.each(storedNameVectors.reject)('rejects $note', async ({ value }) => {
      const fieldErrors = await fieldErrorsOf({ ...valid, name: value });

      expect(Object.keys(fieldErrors)).toEqual(['name']);
    });

    it.each([
      ['Al\u0000', 'control_characters'],
      ['Al\u007f', 'control_characters'],
      ['Al\u0085', 'control_characters'],
      ['A', 'min_length'],
      ['a'.repeat(101), 'max_length'],
    ])('reports %j as %s', async (value, code) => {
      const fieldErrors = await fieldErrorsOf({ ...valid, name: value });

      expect(fieldErrors.name).toContain(code);
    });

    it.each([[undefined], [null], [5], [['Al']], [{}]])(
      'rejects the non-string name %j with is_string',
      async (value) => {
        const fieldErrors = await fieldErrorsOf({ ...valid, name: value });

        expect(Object.keys(fieldErrors)).toEqual(['name']);
        expect(fieldErrors.name).toContain('is_string');
      },
    );
  });

  describe('description: descriptionVectors (AC-3, AC-7, ADR-004)', () => {
    it.each(descriptionVectors.accept)(
      'accepts $note',
      async ({ value, stored }) => {
        const dto = (await validate({
          ...valid,
          description: value,
        })) as CreateProjectRequestDto;

        expect(dto.description).toBe(stored);
      },
    );

    it.each(descriptionVectors.reject)('rejects $note', async ({ value }) => {
      const fieldErrors = await fieldErrorsOf({ ...valid, description: value });

      expect(Object.keys(fieldErrors)).toEqual(['description']);
    });

    it.each([
      ['a'.repeat(1001), 'max_length'],
      ['a\u0000b', 'control_characters'],
      ['a\u007f', 'control_characters'],
      ['a\u0085b', 'control_characters'],
    ])('reports %j as %s', async (value, code) => {
      const fieldErrors = await fieldErrorsOf({ ...valid, description: value });

      expect(fieldErrors.description).toContain(code);
    });

    it.each([[null], [undefined]])(
      'accepts %s as no description (AC-3)',
      async (value) => {
        const dto = (await validate({
          ...valid,
          description: value,
        })) as CreateProjectRequestDto;

        expect(dto.description ?? null).toBeNull();
      },
    );

    it('accepts a body without the description key (AC-3)', async () => {
      const dto = (await validate(valid)) as CreateProjectRequestDto;

      expect(dto.description ?? null).toBeNull();
    });

    it.each([[5], [true], [['a']], [{}]])(
      'rejects the non-string description %j with is_string (AC-3)',
      async (value) => {
        const fieldErrors = await fieldErrorsOf({
          ...valid,
          description: value,
        });

        expect(Object.keys(fieldErrors)).toEqual(['description']);
        expect(fieldErrors.description).toContain('is_string');
      },
    );
  });

  describe('priority (AC-3)', () => {
    it.each(['P1', 'P2', 'P3'])('accepts %s', async (priority) => {
      const dto = (await validate({
        ...valid,
        priority,
      })) as CreateProjectRequestDto;

      expect(dto.priority).toBe(priority);
    });

    it.each([[undefined], [null], ['P4'], ['p1'], [' P1'], [1], ['']])(
      'rejects %j with is_in',
      async (priority) => {
        const fieldErrors = await fieldErrorsOf({ ...valid, priority });

        expect(Object.keys(fieldErrors)).toEqual(['priority']);
        expect(fieldErrors.priority).toContain('is_in');
      },
    );
  });

  describe('unknown properties (AC-6)', () => {
    it.each([
      ['workspaceId', 'ws-1'],
      ['status', 'archived'],
      ['version', 3],
    ])('rejects %s with whitelist_validation', async (key, value) => {
      const fieldErrors = await fieldErrorsOf({ ...valid, [key]: value });

      expect(fieldErrors[key]).toContain('whitelist_validation');
    });
  });
});
