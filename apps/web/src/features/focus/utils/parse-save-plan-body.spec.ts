import { parseSavePlanBody } from './parse-save-plan-body';

const invalid = { ok: false, error: { code: 'validation_failed' } };
const goal = { goalId: 'goal-1', plannedAttention: 50 };
const valid = { version: 1, goals: [goal] };

describe('parseSavePlanBody (US-06-07-web AC-2)', () => {
  it('rebuilds a valid body, keeping the goals in order and the version (AC-2)', () => {
    const two = { goalId: 'goal-2', plannedAttention: '30' };

    expect(parseSavePlanBody({ version: 4, goals: [two, goal] })).toEqual({
      ok: true,
      data: { version: 4, goals: [two, goal] },
    });
  });

  it('accepts version 1 as the lowest bound and an empty goals array (AC-2)', () => {
    expect(parseSavePlanBody({ version: 1, goals: [] })).toEqual({
      ok: true,
      data: { version: 1, goals: [] },
    });
  });

  it('strips unknown keys of the body and of a goal (AC-2)', () => {
    expect(
      parseSavePlanBody({ ...valid, weekStart: '2026-11-23', goals: [{ ...goal, name: 'x' }] }),
    ).toEqual({ ok: true, data: valid });
  });

  it.each([
    ['null', null],
    ['an array', [valid]],
    ['no version', { goals: [goal] }],
    ['version 0', { ...valid, version: 0 }],
    ['a negative version', { ...valid, version: -1 }],
    ['a fractional version', { ...valid, version: 1.5 }],
    ['a string version', { ...valid, version: '1' }],
    ['no goals', { version: 1 }],
    ['goals that are no array', { version: 1, goals: {} }],
    ['a goal without goalId', { version: 1, goals: [{ plannedAttention: 5 }] }],
    ['a null plannedAttention', { version: 1, goals: [{ goalId: 'g', plannedAttention: null }] }],
  ])('answers validation_failed for %s (AC-2)', (_name, body) => {
    expect(parseSavePlanBody(body)).toEqual(invalid);
  });
});
