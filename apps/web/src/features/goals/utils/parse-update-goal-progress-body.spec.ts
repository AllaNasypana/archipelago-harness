import { parseUpdateGoalProgressBody } from './parse-update-goal-progress-body';

const invalid = { ok: false, error: { code: 'validation_failed' } };

describe('parseUpdateGoalProgressBody (US-05-02-web AC-6)', () => {
  it('rebuilds a valid body as progress, note and version', () => {
    expect(parseUpdateGoalProgressBody({ progress: 70, note: 'Long run', version: 3 })).toEqual({
      ok: true,
      data: { progress: 70, note: 'Long run', version: 3 },
    });
  });

  it('sends an absent note as null and drops unknown keys', () => {
    expect(parseUpdateGoalProgressBody({ progress: 0, version: 1, status: 'completed' })).toEqual({
      ok: true,
      data: { progress: 0, note: null, version: 1 },
    });
  });

  it('sends the Note trimmed and a blank Note as null (US-05-06-web AC-5, C1)', () => {
    expect(parseUpdateGoalProgressBody({ progress: 5, note: '  Long run \n', version: 1 })).toEqual(
      { ok: true, data: { progress: 5, note: 'Long run', version: 1 } },
    );
    expect(parseUpdateGoalProgressBody({ progress: 5, note: '   ', version: 1 })).toEqual({
      ok: true,
      data: { progress: 5, note: null, version: 1 },
    });
  });

  it.each([
    ['a non-object', 'x'],
    ['a Note over 500 units', { progress: 5, note: 'x'.repeat(501), version: 1 }],
    ['a Note with a control character', { progress: 5, note: 'a\u0000b', version: 1 }],
    ['null', null],
    ['undefined', undefined],
    ['an array', [{ progress: 5, version: 1 }]],
    ['no progress', { note: null, version: 1 }],
    ['no version', { progress: 5, note: null }],
    ['a fractional progress', { progress: 1.5, version: 1 }],
    ['a progress over 100', { progress: 101, version: 1 }],
    ['a string progress', { progress: '5', version: 1 }],
    ['a numeric note', { progress: 5, note: 5, version: 1 }],
    ['version 0', { progress: 5, version: 0 }],
  ])('refuses %s with validation_failed and no fieldErrors', (_name, json) => {
    const result = parseUpdateGoalProgressBody(json);

    expect(result).toEqual(invalid);
    expect(result.ok === false && 'fieldErrors' in result.error).toBe(false);
  });
});
