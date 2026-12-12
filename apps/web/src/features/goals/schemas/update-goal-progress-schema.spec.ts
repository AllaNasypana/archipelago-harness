import { progressVectors } from '@archipelago/shared/validation-vectors';
import { updateGoalProgressRequestSchema as schema } from './update-goal-progress-schema';

const body = (overrides: Record<string, unknown> = {}) => ({
  progress: 50,
  note: null,
  version: 3,
  ...overrides,
});

describe('updateGoalProgressRequestSchema progress vectors (US-05-02-web AC-6, ADR-004)', () => {
  it.each(progressVectors.progress.accept.map((vector) => [vector.note, vector] as const))(
    'accepts the shared vector "%s"',
    (_note, vector) => {
      const result = schema.safeParse(body({ progress: vector.value }));

      expect(result.success).toBe(true);
      expect(result.data).toMatchObject({ progress: vector.value });
    },
  );

  it.each(progressVectors.progress.reject.map((vector) => [vector.note, vector] as const))(
    'rejects the shared vector "%s"',
    (_note, vector) => {
      expect(schema.safeParse(body({ progress: vector.value })).success).toBe(false);
    },
  );

  it.each([
    ['a numeric string', '5'],
    ['null', null],
    ['NaN', Number.NaN],
    ['Infinity', Number.POSITIVE_INFINITY],
    ['a boolean', true],
  ])('rejects %s as progress', (_name, progress) => {
    expect(schema.safeParse(body({ progress })).success).toBe(false);
  });

  it('rejects a body without progress', () => {
    expect(schema.safeParse({ note: null, version: 3 }).success).toBe(false);
  });
});

describe('updateGoalProgressRequestSchema note and version (US-05-02-web AC-6, C4)', () => {
  it('turns an absent note into null', () => {
    const result = schema.safeParse({ progress: 5, version: 1 });

    expect(result.success).toBe(true);
    expect(result.data).toEqual({ progress: 5, note: null, version: 1 });
  });

  it.each([null, 'Long run', '  spaced \n', '', 'x'.repeat(501)])(
    'keeps the note %j exactly as sent',
    (note) => {
      expect(schema.safeParse(body({ note })).data).toMatchObject({ note });
    },
  );

  it.each([5, true, ['a'], {}])('rejects the note %j', (note) => {
    expect(schema.safeParse(body({ note })).success).toBe(false);
  });

  it.each([
    [1, true],
    [2147483647, true],
    [0, false],
    [-1, false],
    [2147483648, false],
    [1.5, false],
    ['3', false],
    [null, false],
  ])('version %j accepted: %s', (version, accepted) => {
    expect(schema.safeParse(body({ version })).success).toBe(accepted);
  });

  it('rejects a body without a version', () => {
    expect(schema.safeParse({ progress: 5, note: null }).success).toBe(false);
  });

  it('strips unknown keys', () => {
    const result = schema.safeParse(
      body({ projectId: 'p-1', status: 'completed', id: 'x', requestId: 'r' }),
    );

    expect(result.data).toEqual({ progress: 50, note: null, version: 3 });
  });
});
