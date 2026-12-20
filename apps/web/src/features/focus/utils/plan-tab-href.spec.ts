import { weekView } from '@/test/fixtures/week-view';
import { planTabHref } from './plan-tab-href';

const FUTURE = { kind: 'future', weekStart: '2026-11-30', weekEnd: '2026-12-06' } as const;

describe('planTabHref (US-06-11-web AC-6)', () => {
  it.each([
    ['en', 'the current week', {}, '/en/weekly-focus?week=2026-11-23'],
    ['uk', 'a plannable future week', FUTURE, '/uk/weekly-focus?week=2026-11-30'],
  ] as const)('links the Plan tab of the week in %s for %s (AC-6)', (locale, _n, patch, href) => {
    expect(planTabHref(locale, weekView(patch))).toBe(href);
  });

  it.each([
    ['a past week', { kind: 'past', plannable: false }],
    ['a finalized week', { kind: 'past', finalized: true, plannable: false }],
  ] as const)('answers null for %s (AC-6)', (_name, patch) => {
    expect(planTabHref('en', weekView(patch))).toBeNull();
  });
});
