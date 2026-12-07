import {
  deadlineVectors,
  descriptionVectors,
  storedNameVectors,
} from '@archipelago/shared/validation-vectors';
import { ApiErrorException } from '../../../common/api-error.js';
import { createValidationPipe } from '../../../common/validation-pipe.js';
import { UpdateGoalRequestDto } from './update-goal.request.dto.js';

const metadata = { type: 'body', metatype: UpdateGoalRequestDto } as const;
const validate = (body: unknown) =>
  createValidationPipe().transform(body, metadata);
const valid = { name: 'Run', priority: 'P1', version: 1 };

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

describe('UpdateGoalRequestDto (AC-2, AC-3)', () => {
  it('accepts the minimal body and the full body', async () => {
    const minimal = (await validate(valid)) as UpdateGoalRequestDto;
    expect(minimal).toBeInstanceOf(UpdateGoalRequestDto);
    expect(minimal.description ?? null).toBeNull();
    expect(minimal.deadline ?? null).toBeNull();

    const full = (await validate({
      ...valid,
      description: ' Notes ',
      deadline: '2026-06-15',
    })) as UpdateGoalRequestDto;
    expect(full).toMatchObject({
      name: 'Run',
      description: 'Notes',
      priority: 'P1',
      deadline: '2026-06-15',
      version: 1,
    });
  });

  describe('name: storedNameVectors (ADR-004)', () => {
    it.each(storedNameVectors.accept)(
      'accepts $note',
      async ({ value, stored }) => {
        const dto = (await validate({
          ...valid,
          name: value,
        })) as UpdateGoalRequestDto;

        expect(dto.name).toBe(stored);
      },
    );

    it.each(storedNameVectors.reject)('rejects $note', async ({ value }) => {
      const fieldErrors = await fieldErrorsOf({ ...valid, name: value });

      expect(Object.keys(fieldErrors)).toEqual(['name']);
    });

    it.each([
      ['Al\u0000', 'control_characters'],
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

        expect(fieldErrors.name).toContain('is_string');
      },
    );
  });

  describe('description: descriptionVectors (D-03-06, ADR-004)', () => {
    it.each(descriptionVectors.accept)(
      'accepts $note',
      async ({ value, stored }) => {
        const dto = (await validate({
          ...valid,
          description: value,
        })) as UpdateGoalRequestDto;

        expect(dto.description).toBe(stored);
      },
    );

    it.each(descriptionVectors.reject)('rejects $note', async ({ value }) => {
      const fieldErrors = await fieldErrorsOf({ ...valid, description: value });

      expect(Object.keys(fieldErrors)).toEqual(['description']);
    });

    it.each([[null], [undefined]])(
      'accepts %s as no description',
      async (value) => {
        const dto = (await validate({
          ...valid,
          description: value,
        })) as UpdateGoalRequestDto;

        expect(dto.description ?? null).toBeNull();
      },
    );
  });

  describe('priority (D-02-06)', () => {
    it.each(['P1', 'P2', 'P3'])('accepts %s', async (priority) => {
      const dto = (await validate({
        ...valid,
        priority,
      })) as UpdateGoalRequestDto;

      expect(dto.priority).toBe(priority);
    });

    it.each([[undefined], [null], ['P0'], ['P4'], ['p1'], [1], ['']])(
      'rejects %j with is_in',
      async (priority) => {
        const fieldErrors = await fieldErrorsOf({ ...valid, priority });

        expect(Object.keys(fieldErrors)).toEqual(['priority']);
        expect(fieldErrors.priority).toContain('is_in');
      },
    );
  });

  describe('deadline: deadlineVectors (D-03-16, ADR-004)', () => {
    it.each(deadlineVectors.accept)('accepts $note', async ({ value }) => {
      const dto = (await validate({
        ...valid,
        deadline: value,
      })) as UpdateGoalRequestDto;

      expect(dto.deadline).toBe(value);
    });

    it.each(deadlineVectors.reject)('rejects $note', async ({ value }) => {
      const fieldErrors = await fieldErrorsOf({ ...valid, deadline: value });

      expect(Object.keys(fieldErrors)).toEqual(['deadline']);
      expect(fieldErrors.deadline).toContain('calendar_date');
    });

    it.each([[null], [undefined]])('accepts %s as no deadline', async (v) => {
      const dto = (await validate({
        ...valid,
        deadline: v,
      })) as UpdateGoalRequestDto;

      expect(dto.deadline ?? null).toBeNull();
    });
  });

  describe('version (ADR-012)', () => {
    it.each([[1], [2], [2147483647]])('accepts %j', async (version) => {
      const dto = (await validate({
        ...valid,
        version,
      })) as UpdateGoalRequestDto;

      expect(dto.version).toBe(version);
    });

    it.each([[undefined], [null], [0], [-1], [2147483648], [1.5], ['1'], [{}]])(
      'rejects %j on version only',
      async (version) => {
        const fieldErrors = await fieldErrorsOf({ ...valid, version });

        expect(Object.keys(fieldErrors)).toEqual(['version']);
      },
    );
  });

  it('reports every failing field at once', async () => {
    const fieldErrors = await fieldErrorsOf({
      name: 'A',
      priority: 'P9',
      deadline: '2026-02-30',
      description: 'a\u0000',
      version: 0,
    });

    expect(Object.keys(fieldErrors).sort()).toEqual([
      'deadline',
      'description',
      'name',
      'priority',
      'version',
    ]);
  });

  describe('unknown properties (GOAL-AC-09, GOAL-AC-21)', () => {
    it.each([
      ['projectId', '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11'],
      ['status', 'completed'],
      ['progress', 50],
      ['archived', true],
      ['workspaceId', 'ws-1'],
      ['id', 'x'],
    ])('rejects %s with whitelist_validation', async (key, value) => {
      const fieldErrors = await fieldErrorsOf({ ...valid, [key]: value });

      expect(fieldErrors[key]).toContain('whitelist_validation');
    });
  });
});
