import { weeklyPlanVectors } from '@archipelago/shared/validation-vectors';
import type { PlanGoalState } from '@/types/plan-goal-state';
import type { PlanRow } from '../types';
import { fieldStateOf, planAllocationOf } from './plan-allocation';

const { plannedAttention, total, goals } = weeklyPlanVectors;

const row = (plannedText: string, refusal: PlanGoalState | null = null, index = 0) =>
  ({
    goalId: `goal-${index}`,
    name: `Goal ${index}`,
    projectName: 'Project',
    plannedAttention: plannedText,
    refusal,
  }) as PlanRow;
const rowsOf = (texts: string[]) => texts.map((text, index) => row(text, null, index));

describe('fieldStateOf (US-06-04-web AC-1)', () => {
  it.each(['', '   '])('calls the text %j empty (AC-1)', (text) => {
    expect(fieldStateOf(text)).toBe('empty');
  });

  it.each(['1', '100', ' 7 ', '050'])('calls the text %j valid (AC-1)', (text) => {
    expect(fieldStateOf(text)).toBe('valid');
  });

  it.each(['0', '101', 'abc', '5%', '٣', '１２', '0.5', '5 5'])(
    'calls the text %j invalid (AC-1)',
    (text) => {
      expect(fieldStateOf(text)).toBe('invalid');
    },
  );

  it.each(plannedAttention.accept.map(({ value }) => value))(
    'calls the accept vector %j valid (AC-1, ADR-004)',
    (value) => {
      expect(fieldStateOf(String(value))).toBe('valid');
    },
  );

  it.each(plannedAttention.reject.map(({ value }) => value))(
    'calls the reject vector %j invalid (AC-1, ADR-004)',
    (value) => {
      expect(fieldStateOf(String(value))).toBe('invalid');
    },
  );
});

describe('planAllocationOf status and total (AC-2)', () => {
  it.each(total.accept.map(({ value, note }) => [value, note] as const))(
    'never says over for the accept sums %j (%s) (AC-2)',
    (values) => {
      const { status, total: sum } = planAllocationOf(rowsOf(values.map(String)));

      expect(sum).toBe(values.reduce((a, b) => a + b, 0));
      expect(status.kind).not.toBe('over');
    },
  );

  it.each(total.reject.map(({ value, note }) => [value, note] as const))(
    'says over with the total for the reject sums %j (%s) and blocks (AC-2, AC-3)',
    (values) => {
      const result = planAllocationOf(rowsOf(values.map(String)));

      const sum = values.reduce((a, b) => a + b, 0);
      expect(result.status).toEqual({ kind: 'over', total: sum });
      expect(result.total).toBe(sum);
      expect(result.isBlocked).toBe(true);
    },
  );

  it.each(goals.reject.filter(({ value }) => value.length === 0))(
    'says no_goals for the list %j (%s) and blocks (AC-2, AC-3)',
    () => {
      const result = planAllocationOf([]);

      expect(result).toEqual({ total: 0, status: { kind: 'no_goals' }, isBlocked: true });
    },
  );

  it('sums only the valid values (AC-2)', () => {
    expect(planAllocationOf(rowsOf(['60', 'abc', '', '0', '101'])).total).toBe(60);
    expect(planAllocationOf(rowsOf([' 7 ', '050'])).total).toBe(57);
  });

  it('says full at exactly 100 and needs_review with the rest below it (AC-2)', () => {
    expect(planAllocationOf(rowsOf(['60', '40'])).status).toEqual({ kind: 'full' });
    expect(planAllocationOf(rowsOf(['40', '30', '20'])).status).toEqual({
      kind: 'needs_review',
      unallocated: 10,
    });
    expect(planAllocationOf(rowsOf(['1'])).status).toEqual({
      kind: 'needs_review',
      unallocated: 99,
    });
  });

  it('says missing for an empty or an invalid value, with the valid ones summed (AC-2)', () => {
    expect(planAllocationOf(rowsOf(['60', ''])).status).toEqual({ kind: 'missing' });
    expect(planAllocationOf(rowsOf(['60', '   '])).status).toEqual({ kind: 'missing' });
    expect(planAllocationOf(rowsOf(['60', 'abc'])).status).toEqual({ kind: 'missing' });
    expect(planAllocationOf(rowsOf(['60', '0'])).status).toEqual({ kind: 'missing' });
  });

  it('counts the refused Goals (AC-2)', () => {
    const rows = [row('30', 'archived', 0), row('30', 'completed', 1), row('30', null, 2)];

    expect(planAllocationOf(rows).status).toEqual({ kind: 'refused', count: 2 });
    expect(planAllocationOf([row('30', 'project-archived')]).status).toEqual({
      kind: 'refused',
      count: 1,
    });
  });

  it('follows the order no row, over, refused, missing, under, full (AC-2)', () => {
    const overAndRefused = [row('90', 'archived', 0), row('20', null, 1)];
    const refusedAndMissing = [row('30', 'archived', 0), row('', null, 1)];
    const overAndInvalid = rowsOf(['90', '20', 'x']);

    expect(planAllocationOf(overAndRefused).status).toEqual({ kind: 'over', total: 110 });
    expect(planAllocationOf(refusedAndMissing).status).toEqual({ kind: 'refused', count: 1 });
    expect(planAllocationOf(overAndInvalid).status).toEqual({ kind: 'over', total: 110 });
  });
});

describe('planAllocationOf isBlocked (AC-3)', () => {
  it.each([
    ['no row', []],
    ['over 100', rowsOf(['60', '41'])],
    ['a refused Goal', [row('30', 'archived')]],
    ['an empty field', rowsOf(['60', ''])],
    ['an invalid field', rowsOf(['60', '101'])],
  ])('blocks for %s (AC-3)', (_name, rows) => {
    expect(planAllocationOf(rows).isBlocked).toBe(true);
  });

  it.each([
    ['under 100', rowsOf(['40', '30', '20'])],
    ['exactly 100', rowsOf(['60', '40'])],
  ])('does not block for %s (AC-3)', (_name, rows) => {
    expect(planAllocationOf(rows).isBlocked).toBe(false);
  });
});
