import { progressVectors } from '@archipelago/shared/validation-vectors';
import { updateProgressFormSchema as schema } from './update-progress-form-schema';

type Issue = { path: PropertyKey[]; message: string };
const issuesOf = (result: { success: boolean; error?: { issues: Issue[] } }) =>
  result.success ? [] : (result.error?.issues ?? []);
const codeOf = (result: Parameters<typeof issuesOf>[0], field: string) =>
  issuesOf(result).find((issue) => issue.path[0] === field)?.message;

describe('updateProgressFormSchema progress (US-05-06-web AC-1, AC-5, ADR-004)', () => {
  it.each(progressVectors.progress.accept.map((vector) => [vector.note, vector] as const))(
    'accepts the text of the shared vector "%s" as the number',
    (_note, vector) => {
      const result = schema.safeParse({ progress: String(vector.value), note: '' });

      expect(result.success).toBe(true);
      expect(result.data).toEqual({ progress: vector.value, note: null });
    },
  );

  it.each(progressVectors.progress.reject.map((vector) => [vector.note, vector] as const))(
    'refuses the text of the shared vector "%s" with progress_range',
    (_note, vector) => {
      const result = schema.safeParse({ progress: String(vector.value), note: '' });

      expect(result.success).toBe(false);
      expect(codeOf(result, 'progress')).toBe('progress_range');
    },
  );

  it.each(['105', '-1', '7.5', 'abc', '1e2', ' 5', '5 ', '', '+5', '1000'])(
    'refuses the text %j with progress_range',
    (progress) => {
      const result = schema.safeParse({ progress, note: '' });

      expect(result.success).toBe(false);
      expect(codeOf(result, 'progress')).toBe('progress_range');
    },
  );

  it('accepts 040 as 40', () => {
    expect(schema.safeParse({ progress: '040', note: '' }).data).toEqual({
      progress: 40,
      note: null,
    });
  });
});

describe('updateProgressFormSchema note (US-05-06-web AC-3, AC-5, C1, ADR-004)', () => {
  it.each(progressVectors.note.accept.map((vector) => [vector.note, vector] as const))(
    'accepts the shared vector "%s" with its stored value',
    (_note, vector) => {
      const result = schema.safeParse({ progress: '70', note: vector.value });

      expect(result.success).toBe(true);
      expect(result.data).toEqual({ progress: 70, note: vector.stored });
    },
  );

  it.each(progressVectors.note.reject.map((vector) => [vector.note, vector] as const))(
    'refuses the shared vector "%s"',
    (_note, vector) => {
      const result = schema.safeParse({ progress: '70', note: vector.value });

      expect(result.success).toBe(false);
      expect(['max_length', 'control_characters']).toContain(codeOf(result, 'note'));
    },
  );

  it('names max_length for 501 units and control_characters for a NUL', () => {
    expect(codeOf(schema.safeParse({ progress: '70', note: 'x'.repeat(501) }), 'note')).toBe(
      'max_length',
    );
    expect(codeOf(schema.safeParse({ progress: '70', note: 'a\u0000b' }), 'note')).toBe(
      'control_characters',
    );
  });

  it('reports a progress and a note error together, each at its own path', () => {
    const result = schema.safeParse({ progress: 'abc', note: 'x'.repeat(501) });

    expect(codeOf(result, 'progress')).toBe('progress_range');
    expect(codeOf(result, 'note')).toBe('max_length');
  });
});
