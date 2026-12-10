import {
  contributionListHref,
  filtersAfterDatePick,
  filtersAfterProjectChoice,
  hasContributionFilters,
  shownDates,
} from './contribution-filters';

const WEEK = { today: '2026-12-10', weekStart: '2026-12-07', weekEnd: '2026-12-13' };
const P1 = '0f8fad5b-d9cb-469f-a165-70867728950e';
const G1 = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
const G2 = '11111111-1111-4111-8111-111111111111';

describe('contributionListHref (AC-1, F9)', () => {
  it('is the bare locale path with no filter (AC-1)', () => {
    expect(contributionListHref('en', {})).toBe('/en/contributions');
    expect(contributionListHref('uk', {})).toBe('/uk/contributions');
  });

  it('writes from, to, projectId, goalId in that order, whatever the object order (AC-1)', () => {
    expect(
      contributionListHref('uk', {
        goalId: G1,
        projectId: P1,
        to: '2026-12-09',
        from: '2026-12-01',
      }),
    ).toBe(`/uk/contributions?from=2026-12-01&to=2026-12-09&projectId=${P1}&goalId=${G1}`);
  });

  it('writes only what is present, so a lone date stays lone (AC-2)', () => {
    expect(contributionListHref('en', { to: '2026-12-09' })).toBe(
      '/en/contributions?to=2026-12-09',
    );
  });
});

describe('hasContributionFilters (AC-6a)', () => {
  it('is false for none and true for any one key', () => {
    expect(hasContributionFilters({})).toBe(false);
    expect(hasContributionFilters({ from: '2026-12-01' })).toBe(true);
    expect(hasContributionFilters({ to: '2026-12-01' })).toBe(true);
    expect(hasContributionFilters({ projectId: P1 })).toBe(true);
    expect(hasContributionFilters({ goalId: G1 })).toBe(true);
  });
});

describe('shownDates (AC-2)', () => {
  it('shows the api week with no date in the URL', () => {
    expect(shownDates({}, WEEK)).toEqual({ from: '2026-12-07', to: '2026-12-13' });
  });

  it('shows the URL dates when both are present', () => {
    expect(shownDates({ from: '2026-12-01', to: '2026-12-03' }, WEEK)).toEqual({
      from: '2026-12-01',
      to: '2026-12-03',
    });
  });

  it('leaves the absent counterpart empty (placeholder) when one date is in the URL', () => {
    expect(shownDates({ from: '2026-12-01' }, WEEK)).toEqual({ from: '2026-12-01', to: '' });
    expect(shownDates({ to: '2026-12-03' }, WEEK)).toEqual({ from: '', to: '2026-12-03' });
  });

  it('ignores the Project and Goal filters', () => {
    expect(shownDates({ projectId: P1, goalId: G1 }, WEEK)).toEqual({
      from: '2026-12-07',
      to: '2026-12-13',
    });
  });
});

describe('filtersAfterDatePick (AC-2, AC-3, C1)', () => {
  it('writes both shown dates after a pick with no date in the URL (C1)', () => {
    expect(filtersAfterDatePick({}, WEEK, 'from', '2026-12-08')).toEqual({
      ok: true,
      filters: { from: '2026-12-08', to: '2026-12-13' },
    });
    expect(filtersAfterDatePick({}, WEEK, 'to', '2026-12-09')).toEqual({
      ok: true,
      filters: { from: '2026-12-07', to: '2026-12-09' },
    });
  });

  it('keeps the other filters in the result', () => {
    expect(filtersAfterDatePick({ projectId: P1, goalId: G1 }, WEEK, 'from', '2026-12-08')).toEqual(
      {
        ok: true,
        filters: { from: '2026-12-08', to: '2026-12-13', projectId: P1, goalId: G1 },
      },
    );
  });

  it('keeps a lone date lone when it is picked again (D-04-04)', () => {
    expect(filtersAfterDatePick({ from: '2026-12-01' }, WEEK, 'from', '2026-12-02')).toEqual({
      ok: true,
      filters: { from: '2026-12-02' },
    });
    expect(filtersAfterDatePick({ to: '2026-12-09' }, WEEK, 'to', '2026-12-05')).toEqual({
      ok: true,
      filters: { to: '2026-12-05' },
    });
  });

  it('adds the absent date on a pick in its field (D-04-04)', () => {
    expect(filtersAfterDatePick({ from: '2026-12-01' }, WEEK, 'to', '2026-12-05')).toEqual({
      ok: true,
      filters: { from: '2026-12-01', to: '2026-12-05' },
    });
    expect(filtersAfterDatePick({ to: '2026-12-09' }, WEEK, 'from', '2026-12-01')).toEqual({
      ok: true,
      filters: { from: '2026-12-01', to: '2026-12-09' },
    });
  });

  it.each([
    ['From after the To of the URL', { to: '2026-12-03' }, 'from', '2026-12-05'],
    ['To before the From of the URL', { from: '2026-12-05' }, 'to', '2026-12-03'],
    ['From after the default week end', {}, 'from', '2026-12-14'],
    ['To before the default week start', {}, 'to', '2026-12-06'],
  ] as const)(
    'rejects %s, against the value the other field shows (AC-3)',
    (_n, filters, field, value) => {
      expect(filtersAfterDatePick(filters, WEEK, field, value)).toEqual({ ok: false });
    },
  );

  it.each([
    ['equal dates', { to: '2026-12-03' }, 'from', '2026-12-03'],
    ['From equal to the default week end', {}, 'from', '2026-12-13'],
    ['To equal to the default week start', {}, 'to', '2026-12-07'],
  ] as const)('accepts %s (AC-3)', (_n, filters, field, value) => {
    expect(filtersAfterDatePick(filters, WEEK, field, value).ok).toBe(true);
  });
});

describe('filtersAfterProjectChoice (AC-7d, F8)', () => {
  it('drops a goalId that is not one of the chosen Project (AC-7d)', () => {
    expect(filtersAfterProjectChoice({ goalId: G2 }, P1, [G1])).toEqual({ projectId: P1 });
  });

  it('keeps a goalId that is one of the chosen Project (AC-7d)', () => {
    expect(filtersAfterProjectChoice({ goalId: G1 }, P1, [G1, G2])).toEqual({
      projectId: P1,
      goalId: G1,
    });
  });

  it('drops a goalId when the Project has no Goal option at all (F8b)', () => {
    expect(filtersAfterProjectChoice({ goalId: G1 }, P1, [])).toEqual({ projectId: P1 });
  });

  it('removes the Project for "" and keeps the goalId (F8a)', () => {
    expect(filtersAfterProjectChoice({ projectId: P1, goalId: G1 }, '', [])).toEqual({
      goalId: G1,
    });
  });

  it('keeps the dates', () => {
    expect(
      filtersAfterProjectChoice({ from: '2026-12-01', to: '2026-12-03', goalId: G2 }, P1, [G1]),
    ).toEqual({ from: '2026-12-01', to: '2026-12-03', projectId: P1 });
  });
});
