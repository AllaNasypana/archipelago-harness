import { weeklyFocusHref } from './weekly-focus-href';

describe('weeklyFocusHref (US-06-19-web AC-3, AC-6)', () => {
  it.each([
    ['en', {}, 'plan', '/en/weekly-focus'],
    ['uk', {}, 'plan', '/uk/weekly-focus'],
    ['en', { week: '2026-11-23' }, 'plan', '/en/weekly-focus?week=2026-11-23'],
    ['uk', { week: '2026-11-23' }, 'plan', '/uk/weekly-focus?week=2026-11-23'],
    ['en', {}, 'comparison', '/en/weekly-focus?tab=comparison'],
    ['en', { week: '2026-11-23' }, 'history', '/en/weekly-focus?week=2026-11-23&tab=history'],
    ['uk', { week: '9999-12-20' }, 'comparison', '/uk/weekly-focus?week=9999-12-20&tab=comparison'],
  ] as const)('%s %j with the %s tab is %s (AC-3, AC-6)', (locale, target, tab, href) => {
    expect(weeklyFocusHref(locale, { ...target, tab })).toBe(href);
  });

  it('drops the tab only for Plan, never the week (AC-6)', () => {
    expect(weeklyFocusHref('en', { week: '2026-11-30', tab: 'plan' })).not.toContain('tab');
  });
});
