import { deadlineVectors } from '@archipelago/shared/validation-vectors';
import { deadlineValue } from './deadline-value';

describe('deadlineValue (D-03-19, D-03-16)', () => {
  it('maps an empty Deadline without bad input to no Deadline (AC-2)', () => {
    expect(deadlineValue({ value: '', badInput: false })).toEqual({ ok: true, value: null });
  });

  it('is not ok for a partly typed date, whatever the value reads (AC-2)', () => {
    expect(deadlineValue({ value: '', badInput: true })).toEqual({ ok: false });
  });

  it.each(deadlineVectors.accept.map((v) => [v.note, v.value] as const))(
    'passes the accepted vector "%s" through (AC-2)',
    (_note, value) => {
      expect(deadlineValue({ value, badInput: false })).toEqual({ ok: true, value });
    },
  );

  it.each(
    deadlineVectors.reject.filter((v) => v.value !== '').map((v) => [v.note, v.value] as const),
  )('is not ok for the rejected vector "%s" (AC-2)', (_note, value) => {
    expect(deadlineValue({ value, badInput: false })).toEqual({ ok: false });
  });
});
