import { toSavedContribution } from './to-saved-contribution';

const full = {
  id: 'c-1',
  date: '2026-12-10',
  goalId: 'g-1',
  projectId: 'p-1',
  weekStart: '2026-12-07',
  weekEnd: '2026-12-13',
};
const entry = { date: '2026-12-10', goalId: 'g-1', projectId: 'p-1' };

describe('toSavedContribution (AC-1, AC-3, AC-6)', () => {
  it('reads the fields and the week of a full body, dropping the rest (AC-1, AC-3)', () => {
    expect(toSavedContribution({ ...full, extra: 1 })).toEqual({
      ...entry,
      week: { weekStart: '2026-12-07', weekEnd: '2026-12-13' },
    });
  });

  it('sets no week when the body has none, the save still counts (AC-3, AC-6)', () => {
    const noWeek = { id: full.id, ...entry };

    expect(toSavedContribution(noWeek)).toEqual({ ...entry, week: null });
  });

  it.each([
    ['only weekStart', { ...full, weekEnd: undefined }],
    ['only weekEnd', { ...full, weekStart: undefined }],
    ['a numeric weekStart', { ...full, weekStart: 20261207 }],
    ['a null weekEnd', { ...full, weekEnd: null }],
  ])('sets no week for %s (AC-3)', (_name, body) => {
    expect(toSavedContribution(body)).toEqual({ ...entry, week: null });
  });

  it.each([
    ['a numeric date', { ...full, date: 20261210 }],
    ['a missing date', { ...full, date: undefined }],
    ['a null goalId', { ...full, goalId: null }],
    ['a missing projectId', { ...full, projectId: undefined }],
    ['an id-only body', { id: 'c-1' }],
    ['an empty object', {}],
    ['an array', []],
    ['null', null],
    ['a string', 'created'],
    ['a number', 7],
  ])('returns null for %s (AC-1)', (_name, body) => {
    expect(toSavedContribution(body)).toBeNull();
  });
});
