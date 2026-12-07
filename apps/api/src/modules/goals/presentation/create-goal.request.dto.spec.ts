import {
  deadlineVectors,
  descriptionVectors,
  storedNameVectors,
} from '@archipelago/shared/validation-vectors';
import { ApiErrorException } from '../../../common/api-error.js';
import { createValidationPipe } from '../../../common/validation-pipe.js';
import { CreateGoalRequestDto } from './create-goal.request.dto.js';

const metadata = { type: 'body', metatype: CreateGoalRequestDto } as const;
const validate = (body: unknown) =>
  createValidationPipe().transform(body, metadata);
const PROJECT_ID = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11';
const valid = { projectId: PROJECT_ID, name: 'Run', priority: 'P1' };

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

describe('CreateGoalRequestDto (AC-2)', () => {
  it('accepts the minimal body and the full body', async () => {
    const minimal = (await validate(valid)) as CreateGoalRequestDto;
    expect(minimal).toBeInstanceOf(CreateGoalRequestDto);
    expect(minimal.deadline ?? null).toBeNull();
    expect(minimal.description ?? null).toBeNull();

    const full = (await validate({
      ...valid,
      description: ' Notes ',
      deadline: '2026-06-15',
    })) as CreateGoalRequestDto;
    expect(full).toMatchObject({
      projectId: PROJECT_ID,
      name: 'Run',
      description: 'Notes',
      priority: 'P1',
      deadline: '2026-06-15',
    });
  });

  describe('name: storedNameVectors (ADR-004)', () => {
    it.each(storedNameVectors.accept)(
      'accepts $note',
      async ({ value, stored }) => {
        const dto = (await validate({
          ...valid,
          name: value,
        })) as CreateGoalRequestDto;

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
        })) as CreateGoalRequestDto;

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
    ])('reports %j as %s', async (value, code) => {
      const fieldErrors = await fieldErrorsOf({ ...valid, description: value });

      expect(fieldErrors.description).toContain(code);
    });

    it.each([[5], [true], [['a']], [{}]])(
      'rejects the non-string description %j with is_string',
      async (value) => {
        const fieldErrors = await fieldErrorsOf({
          ...valid,
          description: value,
        });

        expect(fieldErrors.description).toContain('is_string');
      },
    );

    it.each([[null], [undefined]])(
      'accepts %s as no description',
      async (v) => {
        const dto = (await validate({
          ...valid,
          description: v,
        })) as CreateGoalRequestDto;

        expect(dto.description ?? null).toBeNull();
      },
    );
  });

  describe('priority (D-02-06)', () => {
    it.each(['P1', 'P2', 'P3'])('accepts %s', async (priority) => {
      const dto = (await validate({
        ...valid,
        priority,
      })) as CreateGoalRequestDto;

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

  describe('deadline: deadlineVectors (D-03-16, ADR-004)', () => {
    it.each(deadlineVectors.accept)('accepts $note', async ({ value }) => {
      const dto = (await validate({
        ...valid,
        deadline: value,
      })) as CreateGoalRequestDto;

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
      })) as CreateGoalRequestDto;

      expect(dto.deadline ?? null).toBeNull();
    });

    it.each([[5], [true], [{}], [['2026-01-01']]])(
      'rejects the non-string deadline %j with calendar_date',
      async (value) => {
        const fieldErrors = await fieldErrorsOf({ ...valid, deadline: value });

        expect(fieldErrors.deadline).toContain('calendar_date');
      },
    );
  });

  describe('projectId (ADR-005)', () => {
    it.each([['not-a-uuid'], [''], [5], [null], [undefined], [{}]])(
      'rejects %j with is_uuid',
      async (projectId) => {
        const fieldErrors = await fieldErrorsOf({ ...valid, projectId });

        expect(Object.keys(fieldErrors)).toEqual(['projectId']);
        expect(fieldErrors.projectId).toContain('is_uuid');
      },
    );
  });

  it('reports every failing field at once', async () => {
    const fieldErrors = await fieldErrorsOf({
      projectId: 'x',
      name: 'A',
      priority: 'P9',
      deadline: '2026-02-30',
      description: 'a\u0000',
    });

    expect(Object.keys(fieldErrors).sort()).toEqual([
      'deadline',
      'description',
      'name',
      'priority',
      'projectId',
    ]);
  });

  describe('unknown properties', () => {
    it.each([
      ['workspaceId', 'ws-1'],
      ['status', 'completed'],
      ['progress', 50],
      ['archived', true],
      ['version', 3],
    ])('rejects %s with whitelist_validation', async (key, value) => {
      const fieldErrors = await fieldErrorsOf({ ...valid, [key]: value });

      expect(fieldErrors[key]).toContain('whitelist_validation');
    });
  });
});
