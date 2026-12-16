import { parseConfirmPlanBody } from './parse-confirm-plan-body';

const invalid = { ok: false, error: { code: 'validation_failed' } };
const goal = { goalId: 'goal-1', plannedAttention: 50 };
const valid = { version: 0, goals: [goal] };

describe('parseConfirmPlanBody (US-06-02-web AC-3)', () => {
  it('rebuilds a valid body, keeping the goals in order (AC-3)', () => {
    const two = { goalId: 'goal-2', plannedAttention: 30 };

    expect(parseConfirmPlanBody({ version: 0, goals: [two, goal] })).toEqual({
      ok: true,
      data: { version: 0, goals: [two, goal] },
    });
  });

  it('accepts an empty goals array and a text Planned Attention as typed (AC-3)', () => {
    expect(parseConfirmPlanBody({ version: 0, goals: [] })).toEqual({
      ok: true,
      data: { version: 0, goals: [] },
    });
    expect(
      parseConfirmPlanBody({ version: 0, goals: [{ goalId: 'goal-1', plannedAttention: '5%' }] }),
    ).toEqual({
      ok: true,
      data: { version: 0, goals: [{ goalId: 'goal-1', plannedAttention: '5%' }] },
    });
  });

  it('strips unknown keys of the body and of a goal (AC-3)', () => {
    expect(
      parseConfirmPlanBody({
        ...valid,
        weekStart: '2026-11-23',
        goals: [{ ...goal, name: 'x', position: 1 }],
      }),
    ).toEqual({ ok: true, data: valid });
  });

  it.each([
    ['null', null],
    ['an array', [valid]],
    ['a string', 'x'],
    ['no version', { goals: [goal] }],
    ['a fractional version', { ...valid, version: 0.5 }],
    ['a string version', { ...valid, version: '0' }],
    ['no goals', { version: 0 }],
    ['goals that are no array', { version: 0, goals: {} }],
    ['a null goal', { version: 0, goals: [null] }],
    ['a goal that is a string', { version: 0, goals: ['goal-1'] }],
    ['a goal without goalId', { version: 0, goals: [{ plannedAttention: 5 }] }],
    ['a numeric goalId', { version: 0, goals: [{ goalId: 1, plannedAttention: 5 }] }],
    ['a goal without plannedAttention', { version: 0, goals: [{ goalId: 'goal-1' }] }],
    [
      'a null plannedAttention',
      { version: 0, goals: [{ goalId: 'goal-1', plannedAttention: null }] },
    ],
    [
      'a boolean plannedAttention',
      { version: 0, goals: [{ goalId: 'g', plannedAttention: true }] },
    ],
    ['an object plannedAttention', { version: 0, goals: [{ goalId: 'g', plannedAttention: {} }] }],
  ])('answers validation_failed for %s (AC-3)', (_name, body) => {
    expect(parseConfirmPlanBody(body)).toEqual(invalid);
  });
});
