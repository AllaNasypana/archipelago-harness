import { contributionVectors } from '@archipelago/shared/validation-vectors';
import { splitMinutes } from '@/lib/utils/split-minutes';
import {
  contributionFormSchema,
  createContributionRequestSchema,
  updateContributionRequestSchema,
} from './contribution-form-schema';

const GOAL_ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f';
const REQUEST_ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e60';
const form = {
  goalId: GOAL_ID,
  date: '2026-12-10',
  hours: '1',
  minutes: '30',
  note: ' Ran ',
};
const body = {
  goalId: GOAL_ID,
  date: '2026-12-10',
  durationMinutes: 90,
  note: ' Ran ',
  requestId: REQUEST_ID,
};

type Issue = { path: PropertyKey[]; message: string };
const issues = (result: { success: boolean; error?: { issues: Issue[] } }) =>
  result.success ? [] : (result.error?.issues ?? []);
const codeOf = (list: Issue[], field: string) => list.find((i) => i.path[0] === field)?.message;
const typed = (value: number): [string, string] => {
  if (!Number.isInteger(value) || value < 0) return [String(value), '0'];
  const { hours, minutes } = splitMinutes(value);
  return [String(hours), String(minutes)];
};

describe('contributionFormSchema (AC-2)', () => {
  it('turns the raw texts into the values of a valid submit (AC-2)', () => {
    expect(contributionFormSchema.safeParse(form)).toMatchObject({
      success: true,
      data: { goalId: GOAL_ID, date: '2026-12-10', durationMinutes: 90, note: 'Ran' },
    });
  });

  it.each(['', 'not-a-uuid'])('reports goal_required for the Goal %j (AC-2)', (goalId) => {
    const result = contributionFormSchema.safeParse({ ...form, goalId });

    expect(codeOf(issues(result), 'goalId')).toBe('goal_required');
  });

  it.each(['', '2026-13-01', '2026-02-30', 'yesterday'])(
    'reports calendar_date for the Date %j (AC-2)',
    (date) => {
      expect(codeOf(issues(contributionFormSchema.safeParse({ ...form, date })), 'date')).toBe(
        'calendar_date',
      );
    },
  );

  it('does not judge a future Date: that is the api (AC-2, AC-4)', () => {
    expect(contributionFormSchema.safeParse({ ...form, date: '2999-01-01' }).success).toBe(true);
  });

  it.each([
    ['0', '0', 'duration_range'],
    ['', '', 'duration_range'],
    ['24', '01', 'duration_range'],
    ['2.5', '0', 'duration_range'],
    ['1', '60', 'minutes_range'],
  ])('reports one Duration error for %j h %j min as %s (AC-2)', (hours, minutes, code) => {
    const list = issues(contributionFormSchema.safeParse({ ...form, hours, minutes }));

    expect(
      list.filter((i) => ['hours', 'minutes', 'durationMinutes'].includes(String(i.path[0]))),
    ).toHaveLength(1);
    expect(codeOf(list, 'durationMinutes')).toBe(code);
  });

  it.each(contributionVectors.durationMinutes.accept.map((v) => [v.note, v.value] as const))(
    'accepts the duration vector "%s" (AC-2)',
    (_note, value) => {
      const [hours, minutes] = typed(value);

      expect(contributionFormSchema.safeParse({ ...form, hours, minutes })).toMatchObject({
        success: true,
        data: { durationMinutes: value },
      });
    },
  );

  it.each(contributionVectors.durationMinutes.reject.map((v) => [v.note, v.value] as const))(
    'rejects the duration vector "%s" (AC-2)',
    (_note, value) => {
      const [hours, minutes] = typed(value);

      expect(
        codeOf(
          issues(contributionFormSchema.safeParse({ ...form, hours, minutes })),
          'durationMinutes',
        ),
      ).toBe('duration_range');
    },
  );

  it.each(contributionVectors.note.accept.map((v) => [v.note, v] as const))(
    'accepts the note vector "%s" and yields its stored form (AC-2, D-04-22)',
    (_note, vector) => {
      expect(contributionFormSchema.safeParse({ ...form, note: vector.value })).toMatchObject({
        success: true,
        data: { note: vector.stored },
      });
    },
  );

  it.each(contributionVectors.note.reject.map((v) => [v.note, v.value] as const))(
    'rejects the note vector "%s" with a length or control code (AC-2, D-04-22)',
    (_note, value) => {
      const code = codeOf(
        issues(contributionFormSchema.safeParse({ ...form, note: value })),
        'note',
      );

      expect(['max_length', 'control_characters']).toContain(code);
    },
  );
});

describe('createContributionRequestSchema (AC-2, ADR-004)', () => {
  it('accepts a valid body and stores the Note trimmed (AC-2)', () => {
    expect(createContributionRequestSchema.safeParse(body)).toMatchObject({
      success: true,
      data: { ...body, note: 'Ran' },
    });
  });

  it.each([
    ['absent', undefined],
    ['null', null],
    ['blank', '  '],
  ])('stores a %s Note as null (AC-2)', (_name, note) => {
    expect(createContributionRequestSchema.safeParse({ ...body, note })).toMatchObject({
      success: true,
      data: { note: null },
    });
  });

  it('strips unknown keys (AC-2)', () => {
    const result = createContributionRequestSchema.safeParse({
      ...body,
      workspaceId: GOAL_ID,
      hours: '1',
    });

    expect(Object.keys((result as { data: object }).data).sort()).toEqual([
      'date',
      'durationMinutes',
      'goalId',
      'note',
      'requestId',
    ]);
  });

  it.each(contributionVectors.durationMinutes.accept.map((v) => [v.note, v.value] as const))(
    'accepts the durationMinutes vector "%s" (AC-2)',
    (_note, durationMinutes) => {
      expect(createContributionRequestSchema.safeParse({ ...body, durationMinutes }).success).toBe(
        true,
      );
    },
  );

  it.each(contributionVectors.durationMinutes.reject.map((v) => [v.note, v.value] as const))(
    'rejects the durationMinutes vector "%s" (AC-2)',
    (_note, durationMinutes) => {
      const result = createContributionRequestSchema.safeParse({ ...body, durationMinutes });

      expect(codeOf(issues(result), 'durationMinutes')).toBe('duration_range');
    },
  );

  it.each(['90', null, undefined])('rejects the durationMinutes %j (AC-2)', (durationMinutes) => {
    expect(
      codeOf(
        issues(createContributionRequestSchema.safeParse({ ...body, durationMinutes })),
        'durationMinutes',
      ),
    ).toBe('duration_range');
  });

  it.each(contributionVectors.note.accept.map((v) => [v.note, v] as const))(
    'accepts the note vector "%s" with its stored form (AC-2)',
    (_note, vector) => {
      expect(
        createContributionRequestSchema.safeParse({ ...body, note: vector.value }),
      ).toMatchObject({
        success: true,
        data: { note: vector.stored },
      });
    },
  );

  it.each(contributionVectors.note.reject.map((v) => [v.note, v.value] as const))(
    'rejects the note vector "%s" (AC-2)',
    (_note, note) => {
      expect(['max_length', 'control_characters']).toContain(
        codeOf(issues(createContributionRequestSchema.safeParse({ ...body, note })), 'note'),
      );
    },
  );

  it.each([
    ['goalId', { goalId: 'x' }, 'goal_required'],
    ['date', { date: '2026-02-30' }, 'calendar_date'],
  ])('reports the %s code of the form (AC-2)', (field, patch, code) => {
    expect(
      codeOf(issues(createContributionRequestSchema.safeParse({ ...body, ...patch })), field),
    ).toBe(code);
  });

  it.each(['', 'x', undefined])('rejects the requestId %j (AC-2)', (requestId) => {
    expect(
      issues(createContributionRequestSchema.safeParse({ ...body, requestId })).some(
        (i) => i.path[0] === 'requestId',
      ),
    ).toBe(true);
  });
});

describe('updateContributionRequestSchema (US-04-07-web AC-3, AC-4, ADR-004)', () => {
  const update = { date: '2026-12-10', durationMinutes: 90, note: ' Ran ', version: 4 };

  it('accepts a valid body and stores the Note trimmed (AC-3)', () => {
    expect(updateContributionRequestSchema.safeParse(update)).toMatchObject({
      success: true,
      data: { date: '2026-12-10', durationMinutes: 90, note: 'Ran', version: 4 },
    });
  });

  it.each([
    ['absent', undefined],
    ['null', null],
    ['blank', '  '],
  ])('stores a %s Note as null (AC-3)', (_name, note) => {
    expect(updateContributionRequestSchema.safeParse({ ...update, note })).toMatchObject({
      success: true,
      data: { note: null },
    });
  });

  it('strips goalId, requestId and every other unknown key (AC-3)', () => {
    const result = updateContributionRequestSchema.safeParse({
      ...update,
      goalId: GOAL_ID,
      requestId: REQUEST_ID,
      workspaceId: GOAL_ID,
    });

    expect(Object.keys((result as { data: object }).data).sort()).toEqual([
      'date',
      'durationMinutes',
      'note',
      'version',
    ]);
  });

  it.each(['', '2026-13-01', '2026-02-30', 'yesterday', null, undefined])(
    'reports calendar_date for the Date %j (AC-4)',
    (date) => {
      expect(
        codeOf(issues(updateContributionRequestSchema.safeParse({ ...update, date })), 'date'),
      ).toBe('calendar_date');
    },
  );

  it.each([0, 1441, 1.5, -1, '90', null, undefined])(
    'reports duration_range for the durationMinutes %j (AC-4)',
    (durationMinutes) => {
      expect(
        codeOf(
          issues(updateContributionRequestSchema.safeParse({ ...update, durationMinutes })),
          'durationMinutes',
        ),
      ).toBe('duration_range');
    },
  );

  it.each(contributionVectors.durationMinutes.accept.map((v) => [v.note, v.value] as const))(
    'accepts the durationMinutes vector "%s" (AC-4)',
    (_note, durationMinutes) => {
      expect(
        updateContributionRequestSchema.safeParse({ ...update, durationMinutes }).success,
      ).toBe(true);
    },
  );

  it.each(contributionVectors.durationMinutes.reject.map((v) => [v.note, v.value] as const))(
    'rejects the durationMinutes vector "%s" (AC-4)',
    (_note, durationMinutes) => {
      expect(
        codeOf(
          issues(updateContributionRequestSchema.safeParse({ ...update, durationMinutes })),
          'durationMinutes',
        ),
      ).toBe('duration_range');
    },
  );

  it.each(contributionVectors.note.accept.map((v) => [v.note, v] as const))(
    'accepts the note vector "%s" with its stored form (AC-4)',
    (_note, vector) => {
      expect(
        updateContributionRequestSchema.safeParse({ ...update, note: vector.value }),
      ).toMatchObject({ success: true, data: { note: vector.stored } });
    },
  );

  it.each(contributionVectors.note.reject.map((v) => [v.note, v.value] as const))(
    'rejects the note vector "%s" (AC-4)',
    (_note, note) => {
      expect(['max_length', 'control_characters']).toContain(
        codeOf(issues(updateContributionRequestSchema.safeParse({ ...update, note })), 'note'),
      );
    },
  );

  it.each([1, 7, 2147483647])('accepts the version %d (AC-3)', (version) => {
    expect(updateContributionRequestSchema.safeParse({ ...update, version }).success).toBe(true);
  });

  it.each([0, -1, 1.5, 2147483648, '1', null, undefined])(
    'rejects the version %j (AC-3)',
    (version) => {
      expect(
        issues(updateContributionRequestSchema.safeParse({ ...update, version })).some(
          (i) => i.path[0] === 'version',
        ),
      ).toBe(true);
    },
  );
});
