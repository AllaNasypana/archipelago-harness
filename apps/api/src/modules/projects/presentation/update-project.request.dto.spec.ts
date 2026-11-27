import {
  descriptionVectors,
  storedNameVectors,
} from '@archipelago/shared/validation-vectors';
import { ApiErrorException } from '../../../common/api-error.js';
import { createValidationPipe } from '../../../common/validation-pipe.js';
import { UpdateProjectRequestDto } from './update-project.request.dto.js';

const metadata = { type: 'body', metatype: UpdateProjectRequestDto } as const;
const validate = (body: unknown) =>
  createValidationPipe().transform(body, metadata);
const valid = { name: 'Health', priority: 'P1', version: 1 };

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

describe('UpdateProjectRequestDto (US-02-04-api)', () => {
  it('accepts name, priority and version without a description (AC-1)', async () => {
    const dto = (await validate(valid)) as UpdateProjectRequestDto;

    expect(dto).toBeInstanceOf(UpdateProjectRequestDto);
    expect(dto.version).toBe(1);
    expect(dto.description ?? null).toBeNull();
  });

  describe('name: storedNameVectors (AC-2, ADR-004)', () => {
    it.each(storedNameVectors.accept)(
      'accepts $note',
      async ({ value, stored }) => {
        const dto = (await validate({
          ...valid,
          name: value,
        })) as UpdateProjectRequestDto;

        expect(dto.name).toBe(stored);
      },
    );

    it.each(storedNameVectors.reject)('rejects $note', async ({ value }) => {
      const fieldErrors = await fieldErrorsOf({ ...valid, name: value });

      expect(Object.keys(fieldErrors)).toEqual(['name']);
    });
  });

  describe('description: descriptionVectors (AC-2, ADR-004)', () => {
    it.each(descriptionVectors.accept)(
      'accepts $note',
      async ({ value, stored }) => {
        const dto = (await validate({
          ...valid,
          description: value,
        })) as UpdateProjectRequestDto;

        expect(dto.description).toBe(stored);
      },
    );

    it.each(descriptionVectors.reject)('rejects $note', async ({ value }) => {
      const fieldErrors = await fieldErrorsOf({ ...valid, description: value });

      expect(Object.keys(fieldErrors)).toEqual(['description']);
    });

    it.each([[null], [undefined], ['   ']])(
      'stores the description %j as no description (AC-2)',
      async (value) => {
        const dto = (await validate({
          ...valid,
          description: value,
        })) as UpdateProjectRequestDto;

        expect(dto.description ?? null).toBeNull();
      },
    );
  });

  describe('priority (AC-2)', () => {
    it.each(['P1', 'P2', 'P3'])('accepts %s', async (priority) => {
      const dto = (await validate({
        ...valid,
        priority,
      })) as UpdateProjectRequestDto;

      expect(dto.priority).toBe(priority);
    });

    it.each([[undefined], ['P4']])(
      'rejects %j with is_in',
      async (priority) => {
        const fieldErrors = await fieldErrorsOf({ ...valid, priority });

        expect(Object.keys(fieldErrors)).toEqual(['priority']);
        expect(fieldErrors.priority).toContain('is_in');
      },
    );
  });

  describe('version (AC-3)', () => {
    it.each([[1], [2147483647]])('accepts %j', async (version) => {
      const dto = (await validate({
        ...valid,
        version,
      })) as UpdateProjectRequestDto;

      expect(dto.version).toBe(version);
    });

    it.each([
      [undefined, 'is_int'],
      [null, 'is_int'],
      ['1', 'is_int'],
      [1.5, 'is_int'],
      [0, 'min'],
      [-1, 'min'],
      [2147483648, 'max'],
    ])('rejects %j with %s', async (version, code) => {
      const fieldErrors = await fieldErrorsOf({ ...valid, version });

      expect(Object.keys(fieldErrors)).toEqual(['version']);
      expect(fieldErrors.version).toContain(code);
    });
  });

  describe('unknown properties (AC-2)', () => {
    it.each([
      ['workspaceId', 'ws-1'],
      ['id', '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11'],
      ['status', 'archived'],
    ])('rejects %s with whitelist_validation', async (key, value) => {
      const fieldErrors = await fieldErrorsOf({ ...valid, [key]: value });

      expect(fieldErrors[key]).toContain('whitelist_validation');
    });
  });
});
