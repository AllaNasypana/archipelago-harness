import { editRow } from '@/test/edit-contribution-harness';
import { toEditValues } from './to-edit-values';

describe('toEditValues (US-04-07-web AC-2)', () => {
  it.each([
    [150, '2', '30'],
    [120, '2', '00'],
    [5, '0', '05'],
    [60, '1', '00'],
    [1, '0', '01'],
    [1440, '24', '00'],
  ])('splits %d minutes into Hours %j and two-digit Minutes %j (AC-2)', (minutes, hours, rest) => {
    expect(toEditValues(editRow(1, { durationMinutes: minutes }))).toMatchObject({
      hours,
      minutes: rest,
    });
  });

  it('holds the stored Date, Note and the Goal id of the row (AC-2)', () => {
    const row = editRow(1, { date: '2026-11-23', note: 'Morning run' });

    expect(toEditValues(row)).toEqual({
      goalId: row.goal.id,
      date: '2026-11-23',
      hours: '2',
      minutes: '30',
      note: 'Morning run',
    });
  });

  it('holds an empty Note for a null Note (AC-2)', () => {
    expect(toEditValues(editRow(1, { note: null })).note).toBe('');
  });
});
