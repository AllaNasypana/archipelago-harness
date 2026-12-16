import { weekView } from '@/test/fixtures/week-view';
import { weekStepHrefs } from './week-step-hrefs';

const PAST = weekView({
  kind: 'past',
  plannable: false,
  weekStart: '2026-11-09',
  weekEnd: '2026-11-15',
  previousWeekStart: '2026-11-02',
  nextWeekStart: '2026-11-16',
});
const FUTURE = weekView({
  kind: 'future',
  weekStart: '2026-12-07',
  weekEnd: '2026-12-13',
  previousWeekStart: '2026-11-30',
  nextWeekStart: '2026-12-14',
});
const href = (week: string, tab = '') => `/en/weekly-focus?week=${week}${tab}`;

describe('weekStepHrefs (US-06-19-web AC-3)', () => {
  it('links the neighbours and hides the current-week link on the current week (AC-3)', () => {
    expect(weekStepHrefs('en', weekView(), 'plan')).toEqual({
      previous: href('2026-11-16'),
      next: href('2026-11-30'),
      current: null,
    });
  });

  it('links the neighbours and the current week from a past week (AC-3)', () => {
    expect(weekStepHrefs('en', PAST, 'plan')).toEqual({
      previous: href('2026-11-02'),
      next: href('2026-11-16'),
      current: href('2026-11-23'),
    });
  });

  it('links the neighbours and the current week from a future week (AC-3)', () => {
    expect(weekStepHrefs('en', FUTURE, 'plan')).toEqual({
      previous: href('2026-11-30'),
      next: href('2026-12-14'),
      current: href('2026-11-23'),
    });
  });

  it.each(['comparison', 'history'] as const)('keeps the %s tab in every link (AC-3)', (tab) => {
    expect(weekStepHrefs('en', PAST, tab)).toEqual({
      previous: href('2026-11-02', `&tab=${tab}`),
      next: href('2026-11-16', `&tab=${tab}`),
      current: href('2026-11-23', `&tab=${tab}`),
    });
  });

  it('prefixes the locale (AC-3)', () => {
    expect(weekStepHrefs('uk', PAST, 'plan').next).toBe('/uk/weekly-focus?week=2026-11-16');
  });

  it('opens Next on the week before the last plannable one (AC-3)', () => {
    const view = weekView({
      kind: 'future',
      weekStart: '2026-12-14',
      weekEnd: '2026-12-20',
      previousWeekStart: '2026-12-07',
      nextWeekStart: '2026-12-21',
    });

    expect(weekStepHrefs('en', view, 'plan').next).toBe(href('2026-12-21'));
  });

  it('disables Next on the last plannable week, though the api names a next Monday (AC-3)', () => {
    const view = weekView({
      kind: 'future',
      weekStart: '2026-12-21',
      weekEnd: '2026-12-27',
      previousWeekStart: '2026-12-14',
      nextWeekStart: '2026-12-28',
    });

    expect(weekStepHrefs('en', view, 'plan')).toEqual({
      previous: href('2026-12-14'),
      next: null,
      current: href('2026-11-23'),
    });
  });

  it('disables Next on a week beyond the plannable range, keeping Previous (AC-3, AC-5)', () => {
    const view = weekView({
      kind: 'future',
      plannable: false,
      weekStart: '2027-01-11',
      weekEnd: '2027-01-17',
      previousWeekStart: '2027-01-04',
      nextWeekStart: '2027-01-18',
    });

    expect(weekStepHrefs('en', view, 'plan')).toEqual({
      previous: href('2027-01-04'),
      next: null,
      current: href('2026-11-23'),
    });
  });

  it('disables Next when the api names no next Monday (AC-3)', () => {
    const view = weekView({ kind: 'future', weekStart: '2026-12-07', nextWeekStart: null });

    expect(weekStepHrefs('en', view, 'plan').next).toBeNull();
  });

  it('disables Previous only when the api names no previous Monday (AC-3)', () => {
    const first = weekView({
      kind: 'past',
      plannable: false,
      weekStart: '0001-01-01',
      weekEnd: '0001-01-07',
      previousWeekStart: null,
      nextWeekStart: '0001-01-08',
    });

    expect(weekStepHrefs('en', first, 'plan')).toEqual({
      previous: null,
      next: href('0001-01-08'),
      current: href('2026-11-23'),
    });
  });
});
