import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { DashboardVersion, DashboardWeek } from '@/lib/api/get-dashboard';
import {
  dashboardGoal,
  dashboardVersion,
  dashboardWeek,
  noTimeVersion,
} from '@/test/fixtures/dashboard-week';
import { attentionGoal } from '@/test/fixtures/week-attention';
import { renderWithI18n, TestProviders } from '@/test/render-with-i18n';
import { requireDashboard } from '../../utils/require-dashboard';
import { DashboardGate } from './index';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock('../../utils/require-dashboard', () => ({ requireDashboard: vi.fn() }));

const read = vi.mocked(requireDashboard);

const books = dashboardGoal({ minutes: 400, actual: 40 });
const app = { goalId: 'goal-2', name: 'Ship the app' };
const piano = { goalId: 'goal-3', name: 'Learn piano' };
/** Version 1: Read books 50 and Learn piano 30 (sum 80); Ship the app is outside. */
const original = dashboardVersion({
  version: 1,
  focus: 50,
  focusMinutes: 500,
  unplanned: 50,
  unplannedMinutes: 500,
  goals: [
    { ...books, plannedAttention: 50, deviation: -10 },
    dashboardGoal({ ...piano, plannedAttention: 30, minutes: 100, actual: 10, deviation: -20 }),
  ],
  unplannedGoals: [attentionGoal({ ...app, minutes: 500, actual: 50 })],
});
/** Version 2: Read books 60 and Ship the app 40; Learn piano is outside. */
const current = dashboardVersion({
  version: 2,
  focus: 90,
  focusMinutes: 900,
  unplanned: 10,
  unplannedMinutes: 100,
  goals: [
    { ...books, plannedAttention: 60, deviation: -20 },
    dashboardGoal({ ...app, plannedAttention: 40, minutes: 500, actual: 50, deviation: 10 }),
  ],
  unplannedGoals: [attentionGoal({ ...piano, minutes: 100, actual: 10 })],
});
const twoVersions = (patch: Partial<DashboardWeek> = {}) =>
  dashboardWeek({ trackedMinutes: 1000, original, current, ...patch });

const element = async () => (
  <>{await DashboardGate({ locale: 'en', searchParams: Promise.resolve({}) })}</>
);

async function renderSections(week: DashboardWeek) {
  read.mockResolvedValue(week);
  const view = renderWithI18n(await element());
  return {
    ...view,
    reread: async (next: DashboardWeek | null) => {
      read.mockResolvedValue(next);
      view.rerender(<TestProviders>{await element()}</TestProviders>);
    },
  };
}

const pill = (name: string) => screen.getByRole('button', { name });
const card = (index: number) =>
  screen.getByRole('region', { name: 'Summary' }).querySelectorAll<HTMLElement>('dl > div')[index]!;
const value = (index: number) => card(index).querySelector('dd')?.textContent;
const comparisonTable = () => within(screen.getByRole('table', { name: 'Attention Comparison' }));
const goalRows = () =>
  comparisonTable()
    .getAllByRole('rowheader')
    .slice(0, -2)
    .map((header) => within(header).getByRole('link').textContent);
const outside = () =>
  within(screen.getByRole('rowheader', { name: /Unplanned Attention/ }).closest('tr')!)
    .getAllByRole('link')
    .map((link) => link.textContent);
const plannedCells = () =>
  comparisonTable()
    .getAllByRole('row')
    .slice(1, 3)
    .map((row) => within(row).getAllByRole('cell')[0]?.textContent);

function expectCurrent() {
  expect(pill('Current Plan v2')).toHaveAttribute('aria-pressed', 'true');
  expect(pill('Original Plan v1')).toHaveAttribute('aria-pressed', 'false');
  expect(goalRows()).toEqual(['Read books', 'Ship the app']);
  expect(plannedCells()).toEqual(['60%', '40%']);
  expect(outside()).toEqual(['Learn piano']);
  expect(value(1)).toBe('90.0%');
  expect(value(2)).toBe('10.0%');
  expect(screen.queryByText('Needs Review')).toBeNull();
}

beforeEach(() => read.mockReset());

describe('DashboardSections version choice (AC-3)', () => {
  it('starts on Current and Original changes rows, Planned, Needs Review and both cards (AC-3)', async () => {
    const user = userEvent.setup();
    await renderSections(twoVersions());

    const group = screen.getByRole('group', { name: 'Plan version to compare' });
    expect(within(group).getAllByRole('button')).toHaveLength(2);
    expectCurrent();
    const tracked = value(0);

    await user.click(pill('Original Plan v1'));

    expect(pill('Original Plan v1')).toHaveFocus();
    expect(pill('Original Plan v1')).toHaveAttribute('aria-pressed', 'true');
    expect(pill('Current Plan v2')).toHaveAttribute('aria-pressed', 'false');
    expect(goalRows()).toEqual(['Read books', 'Learn piano']);
    expect(plannedCells()).toEqual(['50%', '30%']);
    expect(outside()).toEqual(['Ship the app']);
    expect(value(0)).toBe(tracked);
    expect(value(1)).toBe('50.0%');
    expect(value(2)).toBe('50.0%');
    expect(screen.getByText('Needs Review')).toBeVisible();

    await user.click(pill('Current Plan v2'));
    expectCurrent();
  });

  it('keeps the banner of a past week over the version choice (US-07-07-web AC-1)', async () => {
    const user = userEvent.setup();
    await renderSections(twoVersions({ period: 'previous' }));
    const expectBanner = () => {
      const banner = screen.getByRole('status');
      expect(banner.textContent).toBe(
        'That week is not finalized' +
          'The plan is read-only. Contributions of that week can still change, and the values here change with them.',
      );
      expect(banner.compareDocumentPosition(screen.getByRole('region', { name: 'Summary' }))).toBe(
        Node.DOCUMENT_POSITION_FOLLOWING,
      );
    };
    expectBanner();

    await user.click(pill('Original Plan v1'));

    expect(pill('Original Plan v1')).toHaveAttribute('aria-pressed', 'true');
    expectBanner();
  });

  it('shows no group and no pill with one version (AC-3)', async () => {
    await renderSections(dashboardWeek());

    expect(screen.getByRole('table', { name: 'Attention Comparison' })).toBeVisible();
    expect(screen.queryByRole('group', { name: 'Plan version to compare' })).toBeNull();
    expect(screen.queryByRole('button', { name: /Plan/ })).toBeNull();
  });

  it('keeps Original over a re-read and shows its new values (AC-3)', async () => {
    const user = userEvent.setup();
    const view = await renderSections(twoVersions());
    await user.click(pill('Original Plan v1'));

    const next: DashboardVersion = { ...original, focus: 75, focusMinutes: 825 };
    await view.reread(twoVersions({ trackedMinutes: 1100, original: next }));

    expect(pill('Original Plan v1')).toHaveAttribute('aria-pressed', 'true');
    expect(pill('Original Plan v1')).toHaveFocus();
    expect(value(0)).toBe('18 h 20 min');
    expect(value(1)).toBe('75.0%');
  });

  it('returns to Current when a re-read brings a new week (AC-3)', async () => {
    const user = userEvent.setup();
    const view = await renderSections(twoVersions());
    await user.click(pill('Original Plan v1'));
    expect(pill('Original Plan v1')).toHaveAttribute('aria-pressed', 'true');

    await view.reread(twoVersions({ weekStart: '2026-11-30', weekEnd: '2026-12-06' }));

    expectCurrent();
  });

  it('keeps the table and Original over a failed re-read and a later success (US-07-08-web AC-6)', async () => {
    const user = userEvent.setup();
    const view = await renderSections(twoVersions());
    await user.click(pill('Original Plan v1'));
    const expectOriginal = () => {
      expect(screen.getByRole('table', { name: 'Attention Comparison' })).toBeVisible();
      expect(pill('Original Plan v1')).toHaveAttribute('aria-pressed', 'true');
    };

    await view.reread(null);
    expectOriginal();
    await view.reread(twoVersions());

    expectOriginal();
  });

  it('switches the versions of a plan without tracked time (AC-4)', async () => {
    const user = userEvent.setup();
    const without = (version: DashboardVersion) =>
      noTimeVersion({
        version: version.version,
        goals: version.goals.map((goal) => ({
          ...goal,
          minutes: 0,
          actual: null,
          deviation: null,
        })),
      });
    await renderSections(
      twoVersions({ trackedMinutes: 0, original: without(original), current: without(current) }),
    );
    expect(plannedCells()).toEqual(['60%', '40%']);

    await user.click(pill('Original Plan v1'));

    expect(plannedCells()).toEqual(['50%', '30%']);
  });
});

const focusSection = (version: number) =>
  within(screen.getByRole('region', { name: `Focus Goals (v${version})` }));
const focusNames = (version: number) =>
  focusSection(version)
    .getAllByRole('rowheader')
    .map((header) => within(header).getByRole('link').textContent);
const focusRow = (version: number, name: string) =>
  focusSection(version)
    .getByRole('rowheader', { name: new RegExp(name) })
    .closest('tr') as HTMLElement;
const allTime = (version: number, name: string) =>
  within(focusRow(version, name)).getAllByRole('cell')[3]?.textContent;

describe('DashboardSections Focus Goals (AC-3)', () => {
  it("shows the chosen version's Goals and number, the shared Goal keeping All time (AC-3)", async () => {
    const user = userEvent.setup();
    await renderSections(twoVersions());

    expect(focusNames(2)).toEqual(['Read books', 'Ship the app']);
    expect(allTime(2, 'Read books')).toBe('8 h 20 min');

    await user.click(pill('Original Plan v1'));

    expect(focusNames(1)).toEqual(['Read books', 'Learn piano']);
    expect(allTime(1, 'Read books')).toBe('8 h 20 min');
    expect(screen.queryByRole('region', { name: 'Focus Goals (v2)' })).toBeNull();

    await user.click(pill('Current Plan v2'));

    expect(focusNames(2)).toEqual(['Read books', 'Ship the app']);
    expect(screen.queryByRole('region', { name: 'Focus Goals (v1)' })).toBeNull();
  });

  it('shows the new values of a re-read in the chosen version (AC-3)', async () => {
    const user = userEvent.setup();
    const view = await renderSections(twoVersions());
    await user.click(pill('Original Plan v1'));
    const texts = () => focusRow(1, 'Learn piano').textContent;
    for (const old of ['20%', '1 h 40 min', '8 h 20 min']) expect(texts()).toContain(old);
    expect(texts()).not.toContain('Completed');

    const goals = original.goals.map((goal) =>
      goal.goalId === piano.goalId
        ? { ...goal, progress: 70, completed: true, minutes: 200, allTimeMinutes: 900 }
        : goal,
    );
    await view.reread(twoVersions({ trackedMinutes: 1100, original: { ...original, goals } }));

    for (const next of ['70%', 'Completed', '3 h 20 min', '15 h']) expect(texts()).toContain(next);
    for (const old of ['20%', '1 h 40 min', '8 h 20 min']) expect(texts()).not.toContain(old);
    expect(focusNames(1)).toEqual(['Read books', 'Learn piano']);
  });
});

const insights = () => within(screen.getByRole('region', { name: 'Insights' }));
const items = () =>
  insights()
    .getAllByRole('listitem')
    .map((item) => item.textContent);
const unplannedText = (share: string, duration: string) =>
  `Unplanned attention${share} of the tracked time (${duration}) went to goals outside the plan.`;
const UNDERALLOCATED = '20% of Planned Attention is not allocated to any goal.';
const under = { kind: 'underallocated_plan', unallocated: 20 } as const;

const originalInsights: DashboardVersion = {
  ...original,
  insights: [under, { kind: 'unplanned_attention', unplanned: 50 }],
};
const currentInsights: DashboardVersion = {
  ...current,
  insights: [{ kind: 'unplanned_attention', unplanned: 10 }],
};
const insightWeek = (patch: Partial<DashboardWeek> = {}) =>
  twoVersions({ original: originalInsights, current: currentInsights, ...patch });
const editPlan = () => insights().getByRole('link', { name: 'Edit Plan' });

describe('DashboardSections Insights (US-07-05-web)', () => {
  it("shows the chosen version's insights with its values (AC-2)", async () => {
    const user = userEvent.setup();
    await renderSections(insightWeek());
    expect(items()).toEqual([unplannedText('10.0%', '1 h 40 min')]);

    await user.click(pill('Original Plan v1'));

    expect(items()).toHaveLength(2);
    expect(items()[0]).toContain(UNDERALLOCATED);
    expect(items()[1]).toBe(unplannedText('50.0%', '8 h 20 min'));

    await user.click(pill('Current Plan v2'));

    expect(items()).toEqual([unplannedText('10.0%', '1 h 40 min')]);
  });

  it('shows the new insights of the chosen Original after a re-read (AC-2)', async () => {
    const user = userEvent.setup();
    const view = await renderSections(insightWeek());
    await user.click(pill('Original Plan v1'));

    const next: DashboardVersion = {
      ...original,
      unplannedMinutes: 250,
      insights: [{ kind: 'unplanned_attention', unplanned: 25 }],
    };
    await view.reread(insightWeek({ original: next }));

    expect(items()).toEqual([unplannedText('25.0%', '4 h 10 min')]);
  });

  it('links an underallocated Original to Edit Plan, the Current having none (AC-4)', async () => {
    const user = userEvent.setup();
    await renderSections(insightWeek());
    expect(insights().queryByRole('link')).toBeNull();

    await user.click(pill('Original Plan v1'));

    expect(editPlan()).toHaveAttribute('href', '/en/weekly-focus?week=2026-11-23');
  });

  it('gives an underallocated Current the same Edit Plan link (AC-4)', async () => {
    await renderSections(insightWeek({ current: { ...current, insights: [under] } }));

    expect(editPlan()).toHaveAttribute('href', '/en/weekly-focus?week=2026-11-23');
  });
});
