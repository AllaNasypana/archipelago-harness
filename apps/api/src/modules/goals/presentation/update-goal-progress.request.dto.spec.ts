import { progressVectors } from '@archipelago/shared/validation-vectors';
import { ApiErrorException } from '../../../common/api-error.js';
import { createValidationPipe } from '../../../common/validation-pipe.js';
import { UpdateGoalProgressRequestDto } from './update-goal-progress.request.dto.js';

const metadata = {
  type: 'body',
  metatype: UpdateGoalProgressRequestDto,
} as const;
const validate = (body: unknown) =>
  createValidationPipe().transform(body, metadata);
const valid = { progress: 60, version: 1 };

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

describe('UpdateGoalProgressRequestDto (US-05-02-api AC-2)', () => {
  it('accepts the minimal body with the note absent as null, and a full body', async () => {
    const minimal = (await validate(valid)) as UpdateGoalProgressRequestDto;
    expect(minimal).toBeInstanceOf(UpdateGoalProgressRequestDto);
    expect(minimal.note ?? null).toBeNull();

    const full = (await validate({
      ...valid,
      note: ' After the long run ',
    })) as UpdateGoalProgressRequestDto;
    expect(full).toMatchObject({
      progress: 60,
      version: 1,
      note: 'After the long run',
    });
  });

  describe('progress: progressVectors.progress (BR-016, PRG-AC-02, ADR-004)', () => {
    it.each(progressVectors.progress.accept)(
      'accepts $note',
      async ({ value }) => {
        const dto = (await validate({
          ...valid,
          progress: value,
        })) as UpdateGoalProgressRequestDto;

        expect(dto.progress).toBe(value);
      },
    );

    it.each(progressVectors.progress.reject)(
      'rejects $note',
      async ({ value }) => {
        const fieldErrors = await fieldErrorsOf({ ...valid, progress: value });

        expect(Object.keys(fieldErrors)).toEqual(['progress']);
      },
    );

    it.each([
      [-1, 'min'],
      [101, 'max'],
      [0.5, 'is_int'],
    ])('reports %j as %s', async (value, code) => {
      const fieldErrors = await fieldErrorsOf({ ...valid, progress: value });

      expect(fieldErrors.progress).toContain(code);
    });

    it.each([['50'], [null], [undefined], [true], [{}], [[50]]])(
      'rejects %j with is_int and does not convert it',
      async (value) => {
        const fieldErrors = await fieldErrorsOf({ ...valid, progress: value });

        expect(Object.keys(fieldErrors)).toEqual(['progress']);
        expect(fieldErrors.progress).toContain('is_int');
      },
    );
  });

  describe('note: progressVectors.note (D-05-05, PRG-AC-05, ADR-004)', () => {
    it.each(progressVectors.note.accept)(
      'accepts $note',
      async ({ value, stored }) => {
        const dto = (await validate({
          ...valid,
          note: value,
        })) as UpdateGoalProgressRequestDto;

        expect(dto.note).toBe(stored);
      },
    );

    it.each(progressVectors.note.reject)('rejects $note', async ({ value }) => {
      const fieldErrors = await fieldErrorsOf({ ...valid, note: value });

      expect(Object.keys(fieldErrors)).toEqual(['note']);
    });

    it.each([
      ['a'.repeat(501), 'max_length'],
      ['a\u0000b', 'control_characters'],
    ])('reports %j as %s', async (value, code) => {
      const fieldErrors = await fieldErrorsOf({ ...valid, note: value });

      expect(fieldErrors.note).toContain(code);
    });

    it.each([[5], [true], [['a']], [{}]])(
      'rejects the non-string note %j with is_string',
      async (value) => {
        const fieldErrors = await fieldErrorsOf({ ...valid, note: value });

        expect(fieldErrors.note).toContain('is_string');
      },
    );

    it.each([[null], [undefined]])('accepts %s as no note', async (value) => {
      const dto = (await validate({
        ...valid,
        note: value,
      })) as UpdateGoalProgressRequestDto;

      expect(dto.note ?? null).toBeNull();
    });
  });

  describe('version (ADR-012)', () => {
    it.each([[1], [2], [2147483647]])('accepts %j', async (version) => {
      const dto = (await validate({
        ...valid,
        version,
      })) as UpdateGoalProgressRequestDto;

      expect(dto.version).toBe(version);
    });

    it.each([[0], [2147483648], ['1'], [1.5], [null], [undefined]])(
      'rejects %j',
      async (version) => {
        const fieldErrors = await fieldErrorsOf({ ...valid, version });

        expect(Object.keys(fieldErrors)).toEqual(['version']);
      },
    );
  });

  it.each([
    ['occurredAt', '2026-01-01T00:00:00.000Z'],
    ['previousProgress', 40],
    ['status', 'completed'],
    ['workspaceId', 'ws-1'],
  ])(
    'rejects the extra field %s with whitelist_validation (PRG-AC-15)',
    async (key, value) => {
      const fieldErrors = await fieldErrorsOf({ ...valid, [key]: value });

      expect(fieldErrors[key]).toEqual(['whitelist_validation']);
    },
  );
});
