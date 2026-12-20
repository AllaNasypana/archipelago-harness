import { weeklyPlanVectors } from '@archipelago/shared/validation-vectors';
import { ApiErrorException } from '../../../common/api-error.js';
import { createValidationPipe } from '../../../common/validation-pipe.js';
import { PlanGoalDto } from './confirm-weekly-plan.request.dto.js';
import { SaveWeeklyPlanRequestDto } from './save-weekly-plan.request.dto.js';

const metadata = {
  type: 'body',
  metatype: SaveWeeklyPlanRequestDto,
} as const;
const validate = (body: unknown) =>
  createValidationPipe().transform(body, metadata);

/** One UUID per placeholder position, so a vector key maps to one Goal. */
const uuidOf = (index: number): string =>
  `1c2d3e4f-8a6f-4c52-9b1a-2f7f2d0a${String(index).padStart(4, '0')}`;
/** An explicit `undefined` stays `undefined` (a default parameter would replace it). */
const goalOf = (index: number, ...rest: unknown[]) => ({
  goalId: uuidOf(index),
  plannedAttention: rest.length > 0 ? rest[0] : 1,
});
const bodyOf = (goals: unknown, ...rest: unknown[]) => ({
  version: rest.length > 0 ? rest[0] : 1,
  goals,
});

async function fieldErrorsOf(body: unknown): Promise<Record<string, string[]>> {
  const error: unknown = await validate(body).then(
    () => undefined,
    (caught: unknown) => caught,
  );
  expect(error).toBeInstanceOf(ApiErrorException);
  const response = (error as ApiErrorException).getResponse() as {
    code: string;
    fieldErrors?: Record<string, string[]>;
  };
  expect(response.code).toBe('validation_failed');
  return response.fieldErrors ?? {};
}

/** The goals of a `goals` vector: each placeholder key is one UUID, Planned Attention 1. */
const goalsOfKeys = (keys: string[]) => {
  const index = new Map<string, number>();
  return keys.map((key) => {
    if (!index.has(key)) index.set(key, index.size + 1);
    return goalOf(index.get(key)!);
  });
};

describe('SaveWeeklyPlanRequestDto (US-06-07-api AC-6, ADR-004)', () => {
  it('accepts a plan and keeps its Goals in the order sent, as PlanGoalDto (AC-6)', async () => {
    const dto = (await validate(
      bodyOf([goalOf(3, 40), goalOf(1, 30), goalOf(2, 20)]),
    )) as SaveWeeklyPlanRequestDto;

    expect(dto).toBeInstanceOf(SaveWeeklyPlanRequestDto);
    expect(dto.version).toBe(1);
    expect(dto.goals.every((goal) => goal instanceof PlanGoalDto)).toBe(true);
    expect(
      dto.goals.map((goal) => [goal.goalId, goal.plannedAttention]),
    ).toEqual([
      [uuidOf(3), 40],
      [uuidOf(1), 30],
      [uuidOf(2), 20],
    ]);
  });

  it('lower-cases a goalId so it matches PostgreSQL uuid equality (AC-6)', async () => {
    const dto = (await validate(
      bodyOf([{ goalId: uuidOf(1).toUpperCase(), plannedAttention: 5 }]),
    )) as SaveWeeklyPlanRequestDto;

    expect(dto.goals[0]!.goalId).toBe(uuidOf(1));
  });

  describe('plannedAttention: weeklyPlanVectors.plannedAttention (BR-019, WF-AC-07, ADR-004)', () => {
    it.each(weeklyPlanVectors.plannedAttention.accept)(
      'accepts $note',
      async ({ value }) => {
        const dto = (await validate(
          bodyOf([goalOf(1, value)]),
        )) as SaveWeeklyPlanRequestDto;

        expect(dto.goals[0]!.plannedAttention).toBe(value);
      },
    );

    it.each(weeklyPlanVectors.plannedAttention.reject)(
      'rejects $note on the item alone',
      async ({ value }) => {
        const fieldErrors = await fieldErrorsOf(bodyOf([goalOf(1, value)]));

        expect(Object.keys(fieldErrors)).toEqual(['goals.0.plannedAttention']);
      },
    );

    it.each([
      [0, 'min'],
      [-1, 'min'],
      [101, 'max'],
      [0.5, 'is_int'],
      [99.5, 'is_int'],
    ])('reports %j as %s', async (value, code) => {
      const fieldErrors = await fieldErrorsOf(bodyOf([goalOf(1, value)]));

      expect(fieldErrors['goals.0.plannedAttention']).toContain(code);
    });

    it.each([['50'], [null], [undefined], [true], [{}], [[50]]])(
      'rejects %j with is_int and does not convert it',
      async (value) => {
        const fieldErrors = await fieldErrorsOf(bodyOf([goalOf(1, value)]));

        expect(Object.keys(fieldErrors)).toEqual(['goals.0.plannedAttention']);
        expect(fieldErrors['goals.0.plannedAttention']).toContain('is_int');
      },
    );

    it('reports a value above 100 on the item only, never as max_total (AC-6)', async () => {
      const fieldErrors = await fieldErrorsOf(
        bodyOf([goalOf(1, 50), goalOf(2, 101)]),
      );

      expect(Object.keys(fieldErrors)).toEqual(['goals.1.plannedAttention']);
      expect(fieldErrors['goals.1.plannedAttention']).toContain('max');
    });
  });

  describe('goals: weeklyPlanVectors.goals (BR-019, WF-AC-04, WF-AC-06, ADR-004)', () => {
    it.each(weeklyPlanVectors.goals.accept)(
      'accepts $note',
      async ({ value }) => {
        const dto = (await validate(
          bodyOf(goalsOfKeys(value)),
        )) as SaveWeeklyPlanRequestDto;

        expect(dto.goals).toHaveLength(value.length);
      },
    );

    it.each(weeklyPlanVectors.goals.reject)(
      'rejects $note on goals alone',
      async ({ value }) => {
        const fieldErrors = await fieldErrorsOf(bodyOf(goalsOfKeys(value)));

        expect(Object.keys(fieldErrors)).toEqual(['goals']);
      },
    );

    it.each([
      [[], 'array_min_size'],
      [['a', 'a'], 'array_unique'],
      [['a', 'b', 'a'], 'array_unique'],
      [Array.from({ length: 101 }, (_, i) => `g${i}`), 'array_max_size'],
    ])('reports %j as %s', async (keys, code) => {
      const fieldErrors = await fieldErrorsOf(bodyOf(goalsOfKeys(keys)));

      expect(fieldErrors['goals']).toContain(code);
    });

    it('treats one UUID in two letter cases as the same Goal: array_unique (AC-6)', async () => {
      const fieldErrors = await fieldErrorsOf(
        bodyOf([
          { goalId: uuidOf(1), plannedAttention: 1 },
          { goalId: uuidOf(1).toUpperCase(), plannedAttention: 1 },
        ]),
      );

      expect(Object.keys(fieldErrors)).toEqual(['goals']);
      expect(fieldErrors['goals']).toContain('array_unique');
    });

    it.each([[undefined], [null], ['a'], [{}], [5]])(
      'rejects goals %j with is_array',
      async (goals) => {
        const fieldErrors = await fieldErrorsOf(bodyOf(goals));

        expect(fieldErrors['goals']).toContain('is_array');
      },
    );

    it('reports a null item as nested_validation on the item (AC-6)', async () => {
      const fieldErrors = await fieldErrorsOf(bodyOf([null]));

      expect(Object.keys(fieldErrors)).toEqual(['goals.0']);
      expect(fieldErrors['goals.0']).toContain('nested_validation');
    });

    it.each<[string, unknown[], string[]]>([
      ['[[g]]', [[goalOf(1)]], ['goals.0']],
      ['[[]]', [[]], ['goals.0']],
      ['[g, [g]]', [goalOf(1), [goalOf(1)]], ['goals.1']],
      ['[[g, g]]', [[goalOf(1), goalOf(1)]], ['goals.0']],
      ['[[1]]', [[1]], ['goals.0']],
      ['[[null]]', [[null]], ['goals.0']],
      ['[[{}]]', [[{}]], ['goals.0']],
      ['[[g], [g]]', [[goalOf(1)], [goalOf(1)]], ['goals.0', 'goals.1']],
    ])(
      'reports an array item of %s as nested_validation per item, nothing else (US-06-17-api AC-2)',
      async (_name, goals, keys) => {
        const fieldErrors = await fieldErrorsOf(bodyOf(goals));

        expect(Object.keys(fieldErrors)).toEqual(keys);
        for (const key of keys) {
          expect(fieldErrors[key]).toEqual(['nested_validation']);
        }
      },
    );

    it.each([['x'], [''], [5], [null], [undefined]])(
      'rejects the goalId %j with is_uuid',
      async (goalId) => {
        const fieldErrors = await fieldErrorsOf(
          bodyOf([{ goalId, plannedAttention: 1 }]),
        );

        expect(Object.keys(fieldErrors)).toEqual(['goals.0.goalId']);
        expect(fieldErrors['goals.0.goalId']).toContain('is_uuid');
      },
    );
  });

  describe('total: weeklyPlanVectors.total (BR-019, WF-AC-07, ADR-004)', () => {
    const goalsOfTotal = (values: number[]) =>
      values.map((value, i) => goalOf(i + 1, value));

    it.each(weeklyPlanVectors.total.accept)(
      'accepts $note',
      async ({ value }) => {
        const dto = (await validate(
          bodyOf(goalsOfTotal(value)),
        )) as SaveWeeklyPlanRequestDto;

        expect(dto.goals.map((goal) => goal.plannedAttention)).toEqual(value);
      },
    );

    it.each(weeklyPlanVectors.total.reject)(
      'rejects $note with max_total on goals alone',
      async ({ value }) => {
        const fieldErrors = await fieldErrorsOf(bodyOf(goalsOfTotal(value)));

        expect(Object.keys(fieldErrors)).toEqual(['goals']);
        expect(fieldErrors['goals']).toContain('max_total');
      },
    );
  });

  describe('version (D-06-09, ADR-012 One name)', () => {
    it.each([[1], [2], [2147483647]])('accepts %j', async (version) => {
      const dto = (await validate(
        bodyOf([goalOf(1)], version),
      )) as SaveWeeklyPlanRequestDto;

      expect(dto.version).toBe(version);
    });

    it.each([
      [undefined, 'is_int'],
      ['1', 'is_int'],
      [0.5, 'is_int'],
      [null, 'is_int'],
      [0, 'min'],
      [-1, 'min'],
      [2147483648, 'max'],
    ])('rejects %j with %s', async (version, code) => {
      const fieldErrors = await fieldErrorsOf(bodyOf([goalOf(1)], version));

      expect(Object.keys(fieldErrors)).toEqual(['version']);
      expect(fieldErrors['version']).toContain(code);
    });
  });

  describe('unknown keys (ADR-011)', () => {
    it('rejects an extra top-level key with whitelist_validation alone', async () => {
      const fieldErrors = await fieldErrorsOf({
        ...bodyOf([goalOf(1)]),
        workspaceId: 'ws-1',
      });

      expect(fieldErrors).toEqual({ workspaceId: ['whitelist_validation'] });
    });

    it('rejects an extra key inside a Goal with whitelist_validation alone', async () => {
      const fieldErrors = await fieldErrorsOf(
        bodyOf([{ ...goalOf(1), k: 'v' }]),
      );

      expect(fieldErrors).toEqual({ 'goals.0.k': ['whitelist_validation'] });
    });
  });
});
