import { daysOf, goalsWithTimeOf } from './weekly-attention.js';

const m = (goalId: string, minutes: number) => ({ goalId, minutes });
const row = (goalId: string, date: string, minutes: number) => ({
  goalId,
  date,
  minutes,
});

describe('daysOf (US-08-04-api AC-1)', () => {
  const dates = ['2026-03-02', '2026-03-03', '2026-03-04'];

  it('gives a cell per date in the order given, 0 without a row, from the rows of that Goal only (AC-1)', () => {
    const cells = daysOf('a', dates, [
      row('a', '2026-03-04', 30),
      row('b', '2026-03-03', 99),
      row('a', '2026-03-02', 10),
    ]);

    expect(cells).toEqual([
      { date: '2026-03-02', minutes: 10 },
      { date: '2026-03-03', minutes: 0 },
      { date: '2026-03-04', minutes: 30 },
    ]);
  });
});

describe('goalsWithTimeOf (US-08-04-api AC-3)', () => {
  it('takes the Current Plan order before more minutes, leaves out a planned Goal without time and keeps the outside Goals as given (AC-3)', () => {
    const goals = goalsWithTimeOf({
      goals: [m('d', 90), m('e', 80), m('b', 20), m('a', 10)],
      current: {
        goals: [m('a', 10), m('c', 0), m('b', 20)],
        unplannedGoals: [m('d', 90), m('e', 80)],
      },
    });

    expect(goals).toEqual([m('a', 10), m('b', 20), m('d', 90), m('e', 80)]);
  });

  it('keeps the order given without a plan (AC-3)', () => {
    const goals = goalsWithTimeOf({
      goals: [m('c', 50), m('a', 20), m('b', 20)],
      current: null,
    });

    expect(goals).toEqual([m('c', 50), m('a', 20), m('b', 20)]);
  });
});
