// D-04-02, D-04-25 (epic §13 Q2; the rule has no BR ID): the Contribution list range is a pair
// `from`/`to` of calendar dates, either may be absent; when both are present `from <= to`, both
// inclusive. The set is the pair rule only: every date is valid, the single-date format lives in
// `deadlineVectors`. Mirrored by class-validator (api) and Zod (web) (ADR-004).

export interface DateRangeVector {
  value: { from: string | null; to: string | null };
  note: string;
}

export interface DateRangeVectorSet {
  accept: DateRangeVector[];
  reject: DateRangeVector[];
}

export const dateRangeVectors: DateRangeVectorSet = {
  accept: [
    { value: { from: '2026-11-09', to: '2026-11-09' }, note: 'equal dates, a one-day range' },
    { value: { from: '2026-11-01', to: '2026-11-09' }, note: 'an ordinary range' },
    { value: { from: '2026-12-31', to: '2027-01-01' }, note: 'across a year end' },
    { value: { from: '2028-02-28', to: '2028-03-01' }, note: 'across a leap day' },
    { value: { from: '0001-01-01', to: '9999-12-31' }, note: 'the widest range' },
    { value: { from: '2026-11-09', to: null }, note: '`from` alone' },
    { value: { from: null, to: '2026-11-09' }, note: '`to` alone (D-04-04)' },
    { value: { from: null, to: null }, note: 'no range: the current week' },
  ],
  reject: [
    { value: { from: '2026-11-10', to: '2026-11-09' }, note: '`from` one day after `to`' },
    { value: { from: '2027-01-01', to: '2026-12-31' }, note: 'across a year end, reversed' },
    { value: { from: '2028-03-01', to: '2028-02-29' }, note: 'leap day, reversed' },
    { value: { from: '9999-12-31', to: '0001-01-01' }, note: 'the widest range, reversed' },
  ],
};
