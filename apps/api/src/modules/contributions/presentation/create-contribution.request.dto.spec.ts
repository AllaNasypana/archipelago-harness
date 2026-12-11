import {
  contributionVectors,
  deadlineVectors,
} from '@archipelago/shared/validation-vectors';
import { ApiErrorException } from '../../../common/api-error.js';
import { createValidationPipe } from '../../../common/validation-pipe.js';
import { CreateContributionRequestDto } from './create-contribution.request.dto.js';

const metadata = {
  type: 'body',
  metatype: CreateContributionRequestDto,
} as const;
const validate = (body: unknown) =>
  createValidationPipe().transform(body, metadata);
const GOAL_ID = '1c2d3e4f-8a6f-4c52-9b1a-2f7f2d0a1c22';
const REQUEST_ID = '5e6f7a8b-8a6f-4c52-9b1a-2f7f2d0a1c33';
const valid = {
  goalId: GOAL_ID,
  date: '2026-03-10',
  durationMinutes: 60,
  requestId: REQUEST_ID,
};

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

describe('CreateContributionRequestDto (US-04-04-api AC-3)', () => {
  it('accepts the minimal body with the note absent as null, and a full body', async () => {
    const minimal = (await validate(valid)) as CreateContributionRequestDto;
    expect(minimal).toBeInstanceOf(CreateContributionRequestDto);
    expect(minimal.note ?? null).toBeNull();

    const full = (await validate({
      ...valid,
      note: ' Morning run ',
    })) as CreateContributionRequestDto;
    expect(full).toMatchObject({
      goalId: GOAL_ID,
      date: '2026-03-10',
      durationMinutes: 60,
      note: 'Morning run',
      requestId: REQUEST_ID,
    });
  });

  describe('durationMinutes: contributionVectors.durationMinutes (BR-012, CON-AC-04, ADR-004)', () => {
    it.each(contributionVectors.durationMinutes.accept)(
      'accepts $note',
      async ({ value }) => {
        const dto = (await validate({
          ...valid,
          durationMinutes: value,
        })) as CreateContributionRequestDto;

        expect(dto.durationMinutes).toBe(value);
      },
    );

    it.each(contributionVectors.durationMinutes.reject)(
      'rejects $note',
      async ({ value }) => {
        const fieldErrors = await fieldErrorsOf({
          ...valid,
          durationMinutes: value,
        });

        expect(Object.keys(fieldErrors)).toEqual(['durationMinutes']);
      },
    );

    it.each([
      [0, 'min'],
      [1441, 'max'],
      [1.5, 'is_int'],
    ])('reports %j as %s', async (value, code) => {
      const fieldErrors = await fieldErrorsOf({
        ...valid,
        durationMinutes: value,
      });

      expect(fieldErrors.durationMinutes).toContain(code);
    });

    it.each([['60'], [null], [undefined], [true], [{}], [[60]]])(
      'rejects %j with is_int and does not convert it',
      async (value) => {
        const fieldErrors = await fieldErrorsOf({
          ...valid,
          durationMinutes: value,
        });

        expect(Object.keys(fieldErrors)).toEqual(['durationMinutes']);
        expect(fieldErrors.durationMinutes).toContain('is_int');
      },
    );
  });

  describe('note: contributionVectors.note (D-04-22, CON-AC-05, ADR-004)', () => {
    it.each(contributionVectors.note.accept)(
      'accepts $note',
      async ({ value, stored }) => {
        const dto = (await validate({
          ...valid,
          note: value,
        })) as CreateContributionRequestDto;

        expect(dto.note).toBe(stored);
      },
    );

    it.each(contributionVectors.note.reject)(
      'rejects $note',
      async ({ value }) => {
        const fieldErrors = await fieldErrorsOf({ ...valid, note: value });

        expect(Object.keys(fieldErrors)).toEqual(['note']);
      },
    );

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
      })) as CreateContributionRequestDto;

      expect(dto.note ?? null).toBeNull();
    });
  });

  describe('date: deadlineVectors, the same calendar-date rule (CON-AC-02, ADR-004)', () => {
    it.each(deadlineVectors.accept)('accepts $note', async ({ value }) => {
      const dto = (await validate({
        ...valid,
        date: value,
      })) as CreateContributionRequestDto;

      expect(dto.date).toBe(value);
    });

    it.each(deadlineVectors.reject)('rejects $note', async ({ value }) => {
      const fieldErrors = await fieldErrorsOf({ ...valid, date: value });

      expect(Object.keys(fieldErrors)).toEqual(['date']);
      expect(fieldErrors.date).toContain('calendar_date');
    });

    it.each([[undefined], [null], [5], [true], [{}]])(
      'rejects %j with calendar_date',
      async (value) => {
        const fieldErrors = await fieldErrorsOf({ ...valid, date: value });

        expect(fieldErrors.date).toContain('calendar_date');
      },
    );
  });

  describe.each(['goalId', 'requestId'])(
    '%s (ADR-005, ADR-016 §3)',
    (field) => {
      it.each([['not-a-uuid'], [''], [5], [null], [undefined], [{}]])(
        'rejects %j with is_uuid',
        async (value) => {
          const fieldErrors = await fieldErrorsOf({ ...valid, [field]: value });

          expect(Object.keys(fieldErrors)).toEqual([field]);
          expect(fieldErrors[field]).toContain('is_uuid');
        },
      );
    },
  );

  it('reports every failing field at once', async () => {
    const fieldErrors = await fieldErrorsOf({
      goalId: 'x',
      date: '2026-02-30',
      durationMinutes: 0,
      note: 'a\u0000',
      requestId: 'y',
    });

    expect(Object.keys(fieldErrors).sort()).toEqual([
      'date',
      'durationMinutes',
      'goalId',
      'note',
      'requestId',
    ]);
  });

  describe('unknown properties (ADR-008)', () => {
    it.each([
      ['projectId', GOAL_ID],
      ['version', 3],
      ['workspaceId', 'ws-1'],
    ])('rejects %s with whitelist_validation', async (key, value) => {
      const fieldErrors = await fieldErrorsOf({ ...valid, [key]: value });

      expect(fieldErrors[key]).toContain('whitelist_validation');
    });
  });
});
