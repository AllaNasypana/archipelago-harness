import {
  contributionVectors,
  deadlineVectors,
} from '@archipelago/shared/validation-vectors';
import { ApiErrorException } from '../../../common/api-error.js';
import { createValidationPipe } from '../../../common/validation-pipe.js';
import { UpdateContributionRequestDto } from './update-contribution.request.dto.js';

const metadata = {
  type: 'body',
  metatype: UpdateContributionRequestDto,
} as const;
const validate = (body: unknown) =>
  createValidationPipe().transform(body, metadata);
const valid = { date: '2026-03-10', durationMinutes: 60, version: 1 };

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
  return response.fieldErrors ?? {};
}

describe('UpdateContributionRequestDto (US-04-07-api AC-1, AC-3)', () => {
  it('accepts the body without a note as no note, and a full body with the note trimmed (AC-1)', async () => {
    const minimal = (await validate(valid)) as UpdateContributionRequestDto;
    expect(minimal).toBeInstanceOf(UpdateContributionRequestDto);
    expect(minimal.note ?? null).toBeNull();

    const full = (await validate({
      ...valid,
      note: ' Morning run ',
    })) as UpdateContributionRequestDto;
    expect(full).toMatchObject({
      date: '2026-03-10',
      durationMinutes: 60,
      note: 'Morning run',
      version: 1,
    });
  });

  describe('durationMinutes: contributionVectors.durationMinutes (BR-012, ADR-004)', () => {
    it.each(contributionVectors.durationMinutes.accept)(
      'accepts $note',
      async ({ value }) => {
        const dto = (await validate({
          ...valid,
          durationMinutes: value,
        })) as UpdateContributionRequestDto;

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
  });

  describe('note: contributionVectors.note (D-04-22, ADR-004)', () => {
    it.each(contributionVectors.note.accept)(
      'accepts $note',
      async ({ value, stored }) => {
        const dto = (await validate({
          ...valid,
          note: value,
        })) as UpdateContributionRequestDto;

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

    it.each([[null], [undefined]])('accepts %s as no note', async (value) => {
      const dto = (await validate({
        ...valid,
        note: value,
      })) as UpdateContributionRequestDto;

      expect(dto.note ?? null).toBeNull();
    });
  });

  describe('date: deadlineVectors, the same calendar-date rule (ADR-004)', () => {
    it.each(deadlineVectors.accept)('accepts $note', async ({ value }) => {
      const dto = (await validate({
        ...valid,
        date: value,
      })) as UpdateContributionRequestDto;

      expect(dto.date).toBe(value);
    });

    it.each(deadlineVectors.reject)('rejects $note', async ({ value }) => {
      const fieldErrors = await fieldErrorsOf({ ...valid, date: value });

      expect(Object.keys(fieldErrors)).toEqual(['date']);
      expect(fieldErrors.date ?? []).toContain('calendar_date');
    });

    it.each([
      ['missing', undefined],
      ['2026-02-30', '2026-02-30'],
      ['20260101', '20260101'],
      ['null', null],
    ])('rejects a %s date with calendar_date (AC-3)', async (_n, value) => {
      const fieldErrors = await fieldErrorsOf({ ...valid, date: value });

      expect(fieldErrors.date ?? []).toContain('calendar_date');
    });
  });

  describe('version (pattern 01, ADR-012)', () => {
    it.each([1, 2, 2147483647])('accepts %j', async (version) => {
      const dto = (await validate({
        ...valid,
        version,
      })) as UpdateContributionRequestDto;

      expect(dto.version).toBe(version);
    });

    it.each([
      ['missing', undefined],
      ['0', 0],
      ['-1', -1],
      ['1.5', 1.5],
      ['2147483648', 2147483648],
      ['the string "1"', '1'],
      ['null', null],
    ])('rejects %s (AC-3)', async (_n, version) => {
      const fieldErrors = await fieldErrorsOf({ ...valid, version });

      expect(Object.keys(fieldErrors)).toEqual(['version']);
    });
  });

  describe('unknown properties: the Goal cannot change (AC-1, ADR-008)', () => {
    it.each([
      ['goalId', '1c2d3e4f-8a6f-4c52-9b1a-2f7f2d0a1c22'],
      ['requestId', '5e6f7a8b-8a6f-4c52-9b1a-2f7f2d0a1c33'],
      ['projectId', '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11'],
      ['workspaceId', 'ws-1'],
    ])('rejects %s with whitelist_validation', async (key, value) => {
      const fieldErrors = await fieldErrorsOf({ ...valid, [key]: value });

      expect(fieldErrors[key] ?? []).toContain('whitelist_validation');
    });
  });

  it('reports every failing field at once (AC-3)', async () => {
    const fieldErrors = await fieldErrorsOf({
      date: '2026-02-30',
      durationMinutes: 0,
      note: 'a\u0000',
      version: 0,
    });

    expect(Object.keys(fieldErrors).sort()).toEqual([
      'date',
      'durationMinutes',
      'note',
      'version',
    ]);
  });
});
