import { filterOptions, isSearchable, SELECT_SEARCH_THRESHOLD } from './select-search';

const options = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ value: `v${index}`, label: `Option ${index}` }));

describe('SELECT_SEARCH_THRESHOLD (P-1)', () => {
  it('is 8 (AC-7)', () => {
    expect(SELECT_SEARCH_THRESHOLD).toBe(8);
  });
});

describe('isSearchable (AC-7, P-1, P-2)', () => {
  it.each([
    [0, false],
    [3, false],
    [4, false],
    [8, false],
    [9, true],
    [50, true],
  ])('%i options -> %s (AC-7)', (count, expected) => {
    expect(isSearchable(options(count))).toBe(expected);
  });

  it('counts the "All ..." option like any other (AC-7)', () => {
    const projects = [{ value: '', label: 'All projects' }, ...options(7)];
    expect(isSearchable(projects)).toBe(false);
    expect(isSearchable([...projects, { value: 'x', label: 'One more' }])).toBe(true);
  });
});

describe('filterOptions (AC-7, P-3)', () => {
  const all = [
    { value: '', label: 'All projects' },
    { value: 'a', label: 'Health Plan' },
    { value: 'b', label: 'Old Plan (archived)' },
    { value: 'c', label: 'Проєкт Альфа' },
    { value: 'd', label: 'Career' },
  ];
  const labels = (query: string) => filterOptions(all, query).map((option) => option.label);

  it('matches case-insensitively (AC-7)', () => {
    expect(labels('hEaLtH')).toEqual(['Health Plan']);
    expect(labels('PLAN')).toEqual(['Health Plan', 'Old Plan (archived)']);
  });

  it('matches a substring anywhere in the label, not only its start (AC-7)', () => {
    expect(labels('alth')).toEqual(['Health Plan']);
    expect(labels('eer')).toEqual(['Career']);
  });

  it('trims the query (AC-7)', () => {
    expect(labels('  career  ')).toEqual(['Career']);
  });

  it.each([[''], ['   '], ['\t\n']])('lists every option for the query %j (AC-7)', (query) => {
    const result = filterOptions(all, query);
    expect(result).toEqual(all);
    result.forEach((option, index) => expect(option).toBe(all[index]));
  });

  it('matches the "(archived)" suffix as part of the label (AC-7)', () => {
    expect(labels('(archived)')).toEqual(['Old Plan (archived)']);
    expect(labels('archived')).toEqual(['Old Plan (archived)']);
  });

  it('matches Cyrillic labels in either case (AC-7)', () => {
    expect(labels('проєкт')).toEqual(['Проєкт Альфа']);
    expect(labels('ПРОЄКТ')).toEqual(['Проєкт Альфа']);
    expect(labels('альф')).toEqual(['Проєкт Альфа']);
  });

  it('filters the "All ..." option like any other (AC-7)', () => {
    expect(labels('all')).toEqual(['All projects']);
    expect(labels('career')).not.toContain('All projects');
  });

  it('returns the same option objects, in order (AC-7)', () => {
    const [first] = filterOptions(all, 'health');
    expect(first).toBe(all[1]);
  });

  it('returns nothing when no label matches (AC-7)', () => {
    expect(filterOptions(all, 'zzz')).toEqual([]);
  });
});
