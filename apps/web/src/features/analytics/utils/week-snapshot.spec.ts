import type { DashboardVersion, DashboardWeek } from '@/lib/api/get-dashboard';
import { dashboardGoal, dashboardVersion, dashboardWeek } from '@/test/fixtures/dashboard-week';
import { attentionGoal } from '@/test/fixtures/week-attention';
import { weekSnapshot } from './week-snapshot';

type Planned = DashboardVersion['goals'][number];
type Unplanned = DashboardVersion['unplannedGoals'][number];

const base = dashboardVersion();
const [first, second] = base.goals as [Planned, Planned];
const [outside] = base.unplannedGoals as [Unplanned];
/** The week of the fixture with `version` as its Original and its Current. */
const weekOf = (version: DashboardVersion, patch: Partial<DashboardWeek> = {}) =>
  dashboardWeek({ current: version, ...patch });
const withFirst = (patch: Partial<Planned>, goal = first) =>
  weekOf({ ...base, goals: [dashboardGoal({ ...goal, ...patch }), second] });
const withOutside = (patch: Partial<Unplanned>) =>
  weekOf({ ...base, unplannedGoals: [attentionGoal({ ...outside, ...patch })] });

describe('weekSnapshot (US-07-08-web AC-2, AC-3)', () => {
  it('is a string, equal for two equal weeks', () => {
    const snapshot = weekSnapshot(weekOf(base));

    expect(typeof snapshot).toBe('string');
    expect(weekSnapshot(structuredClone(weekOf(base)))).toBe(snapshot);
  });

  it.each([
    ['another period and finalization', weekOf(base, { period: 'previous' })],
    ['another finalization', weekOf(base, { finalization: 'finalized' })],
    ['an Unplanned Goal now completed', withOutside({ completed: true })],
    ['an Unplanned Goal now archived', withOutside({ archived: true })],
    [
      'another Project of an Unplanned Goal',
      withOutside({ project: { name: 'Else', archived: true } }),
    ],
  ])('is equal for %s, which the page does not draw (AC-3)', (_name, week) => {
    expect(weekSnapshot(week)).toBe(weekSnapshot(weekOf(base)));
  });

  it('is equal for a planned Goal completed while already archived (AC-3)', () => {
    const archived = dashboardGoal({ ...first, archived: true });

    expect(weekSnapshot(withFirst({ completed: true }, archived))).toBe(
      weekSnapshot(withFirst({}, archived)),
    );
  });

  it.each([
    ['the tracked time alone', weekOf(base, { trackedMinutes: 1231 })],
    ['the order of the rows', weekOf({ ...base, goals: [second, first] })],
    ['the progress of a Goal', withFirst({ progress: 21 })],
    ['the name of a Goal', withFirst({ name: 'Read more books' })],
    ['the name of its Project', withFirst({ project: { name: 'Study', archived: false } })],
    ['a Goal now completed', withFirst({ completed: true })],
    ['a Goal now archived', withFirst({ archived: true })],
    ['its Project now archived', withFirst({ project: { ...first.project, archived: true } })],
    ['the time of a Goal in all weeks', withFirst({ allTimeMinutes: 501 })],
    ['the Original version alone', weekOf(base, { original: { ...base, version: 0 } })],
    ['the name of an Unplanned Goal', withOutside({ name: 'Walk the cat' })],
    ['the minutes of an Unplanned Goal', withOutside({ minutes: 491 })],
  ])('differs for a change in %s (AC-2)', (_name, week) => {
    expect(weekSnapshot(week)).not.toBe(weekSnapshot(weekOf(base)));
  });
});
