import { expect, test, type Page } from '@playwright/test';

import en from '../src/features/i18n/messages/en.json';
import { bffCall, dashboardData, previousWeekTime } from './dashboard-data';
import { finalizeShownWeek, pastWeekData } from './past-weeks';
import { signUp } from './sign-up';

const t = en.dashboard;
const banner = en.auth.unverifiedBanner;

const pill = (page: Page, name: string) =>
  page.getByRole('navigation', { name: t.period.label }).getByRole('link', { name, exact: true });
const title = (page: Page) => page.getByRole('heading', { level: 1 });
const badge = (page: Page) => title(page).getByText(t.currentWeekBadge, { exact: true });
const range = (page: Page) => page.locator('main header p:visible');
const summary = (page: Page) => page.getByRole('region', { name: t.summary.label });

test('the period is kept by refresh, Back and Forward (AC-1)', async ({ page }) => {
  await signUp(page);
  await page.goto('/en/dashboard');
  await expect(title(page)).toContainText(t.heading);
  await expect(pill(page, t.period.current)).toHaveAttribute('aria-current', 'page');
  await expect(badge(page)).toBeVisible();
  await expect(summary(page)).toBeVisible();
  await expect(range(page)).toHaveText(/\d/);
  const currentRange = (await range(page).textContent()) ?? '';

  const expectPrevious = async () => {
    await expect(page).toHaveURL(/\/en\/dashboard\?period=previous$/);
    await expect(pill(page, t.period.previous)).toHaveAttribute('aria-current', 'page');
    await expect(badge(page)).toBeHidden();
    await expect(range(page)).not.toHaveText(currentRange);
    await expect(summary(page)).toBeVisible();
  };

  await pill(page, t.period.previous).click();
  await expectPrevious();
  await expect(range(page)).toHaveText(/\d/);
  const previousRange = (await range(page).textContent()) ?? '';

  await page.reload();
  await expectPrevious();
  await expect(range(page)).toHaveText(previousRange);

  await page.goBack();
  await expect(page).toHaveURL(/\/en\/dashboard$/);
  await expect(pill(page, t.period.current)).toHaveAttribute('aria-current', 'page');
  await expect(badge(page)).toBeVisible();
  await expect(range(page)).toHaveText(currentRange);

  await page.goForward();
  await expectPrevious();
  await expect(range(page)).toHaveText(previousRange);
});

test('keyboard path through the banner and the pills, the banner staying away (AC-1, AC-4)', async ({
  page,
  browserName,
}) => {
  // Default Safari skips links on Tab; Option+Tab reaches them.
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
  await signUp(page);
  const region = page.getByRole('region', { name: banner.title });
  for (const path of ['/en/dashboard?period=previous', '/en/dashboard']) {
    await page.goto(path);
    await expect(region).toBeVisible();
    await expect(pill(page, t.period.current)).toBeVisible();
    const bannerBox = await region.boundingBox();
    const titleBox = await title(page).boundingBox();
    expect(bannerBox!.y).toBeLessThan(titleBox!.y);
  }

  await page.getByRole('button', { name: en.appShell.collapse }).focus();
  await page.keyboard.press(tab);
  await expect(region.getByRole('link', { name: banner.goToAccount })).toBeFocused();
  await page.keyboard.press(tab);
  await expect(region.getByRole('button', { name: banner.dismiss })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(region).toBeHidden();
  await expect(title(page)).toBeFocused();
  await page.keyboard.press(tab);
  await expect(pill(page, t.period.current)).toBeFocused();
  await page.keyboard.press(tab);
  await expect(pill(page, t.period.previous)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\?period=previous$/);
  await expect(summary(page)).toBeVisible();
  await expect(pill(page, t.period.previous)).toBeFocused();

  await pill(page, t.period.current).click();
  await expect(badge(page)).toBeVisible();
  await expect(summary(page)).toBeVisible();
  await expect(region).toBeHidden();
});

test('an invalid period ends on the bare URL and Back leaves the page before (AC-7)', async ({
  page,
}) => {
  await signUp(page);
  await page.goto('/en/projects');
  await page.goto('/en/dashboard?period=next');

  await expect(page).toHaveURL(/\/en\/dashboard$/);
  await expect(pill(page, t.period.current)).toHaveAttribute('aria-current', 'page');
  await expect(badge(page)).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL(/\/en\/projects$/);
});

const versionPill = (page: Page, template: string, version: number) =>
  page.getByRole('button', { name: template.replace('{version}', String(version)), exact: true });
const tracked = (page: Page) => summary(page).locator('dd').first();

async function openTwoVersions(page: Page) {
  await signUp(page);
  const data = await dashboardData(page, { hasTime: true, versions: 2 });
  await page.goto('/en/dashboard');
  await expect(page.getByRole('table', { name: t.comparison.title })).toBeVisible();
  return data;
}

test('Original stays chosen over a re-read that brings new time (US-07-02-web AC-3)', async ({
  page,
}) => {
  const { goalId } = await openTwoVersions(page);
  const original = versionPill(page, t.comparison.originalVersion, 1);
  await original.click();
  await expect(tracked(page)).toHaveText('3 h');

  await page.evaluate(async (id) => {
    const today = (await (await fetch('/api/weeks/today')).json()) as { today: string };
    const response = await fetch('/api/contributions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        goalId: id,
        date: today.today,
        durationMinutes: 30,
        requestId: crypto.randomUUID(),
      }),
    });
    if (response.status !== 201) throw new Error(`POST answered ${response.status}`);
    window.dispatchEvent(new Event('focus'));
  }, goalId);

  await expect(tracked(page)).toHaveText('3 h 30 min');
  await expect(original).toHaveAttribute('aria-pressed', 'true');
});

test('a change of the period returns to the Current Plan (US-07-02-web AC-3)', async ({ page }) => {
  await openTwoVersions(page);
  const original = versionPill(page, t.comparison.originalVersion, 1);
  await original.click();
  await expect(original).toHaveAttribute('aria-pressed', 'true');

  await pill(page, t.period.previous).click();
  await expect(badge(page)).toBeHidden();
  await pill(page, t.period.current).click();
  await expect(badge(page)).toBeVisible();

  await expect(versionPill(page, t.comparison.currentVersion, 2)).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('keyboard path through the plan link, the pills and the table (US-07-02-web AC-1, AC-6)', async ({
  page,
  browserName,
}) => {
  const webkit = browserName === 'webkit';
  const tab = webkit ? 'Alt+Tab' : 'Tab';
  const data = await openTwoVersions(page);
  const current = versionPill(page, t.comparison.currentVersion, 2);
  const original = versionPill(page, t.comparison.originalVersion, 1);
  const table = page.getByRole('table', { name: t.comparison.title });
  const rounding = table.getByRole('button', { name: en.focus.comparison.aboutRounding });
  const press = async (key: string, focused: ReturnType<Page['getByRole']>) => {
    await page.keyboard.press(key);
    await expect(focused).toBeFocused();
  };

  await page.getByRole('link', { name: en.focus.plan.edit }).focus();
  await press(tab, pill(page, t.period.current));
  await press(tab, pill(page, t.period.previous));
  await press(tab, current);
  await press(tab, original);
  await press('Enter', original);
  await expect(original).toHaveAttribute('aria-pressed', 'true');
  await press(`Shift+${tab}`, current);
  await press('Enter', current);
  await expect(current).toHaveAttribute('aria-pressed', 'true');
  await press(tab, original);
  await press(tab, table.getByRole('link', { name: data.goal, exact: true }));
  await press(tab, table.getByRole('link', { name: data.secondGoal, exact: true }));
  await press(tab, rounding);
  await expect(page.getByRole('tooltip')).toBeVisible();
  await press('Escape', rounding);
  await expect(page.getByRole('tooltip')).toBeHidden();
});

test('keyboard path from the comparison through the Focus Goals (US-07-03-web AC-4)', async ({
  page,
  browserName,
}) => {
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
  const data = await openTwoVersions(page);
  const original = versionPill(page, t.comparison.originalVersion, 1);
  await original.click();
  await expect(original).toHaveAttribute('aria-pressed', 'true');
  const table = page.getByRole('table', {
    name: `${t.focusGoals.title} ${t.focusGoals.version.replace('{version}', '1')}`,
  });
  const rounding = page
    .getByRole('table', { name: t.comparison.title })
    .getByRole('button', { name: en.focus.comparison.aboutRounding });
  const link = (name: string) => table.getByRole('link', { name, exact: true });

  await rounding.focus();
  await page.keyboard.press(tab);
  await expect(link(data.goal)).toBeFocused();
  await page.keyboard.press(tab);
  await expect(link(data.secondGoal)).toBeFocused();
  await page.keyboard.press('Enter');

  await expect(title(page)).toContainText(data.secondGoal);
});

test('keyboard path from the Focus Goals through the insight links (US-07-05-web AC-4)', async ({
  page,
  browserName,
}) => {
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
  await signUp(page);
  const data = await dashboardData(page, { hasTime: false, plannedAttention: 60 });
  const section = page.getByRole('region', { name: t.insights.title });
  const add = section.getByRole('link', { name: en.contributions.add.action });
  const edit = section.getByRole('link', { name: en.focus.plan.edit });
  const lastGoal = page
    .getByRole('table', {
      name: `${t.focusGoals.title} ${t.focusGoals.version.replace('{version}', '1')}`,
    })
    .getByRole('link', { name: data.goal, exact: true });
  const tabTo = async (...links: (typeof add)[]) => {
    await page.goto('/en/dashboard');
    await expect(section).toBeVisible();
    await lastGoal.focus();
    for (const link of links) {
      await page.keyboard.press(tab);
      await expect(link).toBeFocused();
    }
    await page.keyboard.press('Enter');
  };

  await tabTo(add);
  await expect(page.getByRole('dialog', { name: en.contributions.add.action })).toBeVisible();
  await expect(page).toHaveURL(/\/en\/contributions/);

  const weekStart = await page.evaluate(async () => {
    const response = await fetch('/api/weeks/today');
    return ((await response.json()) as { weekStart: string }).weekStart;
  });
  await tabTo(add, edit);
  await expect(page).toHaveURL(new RegExp(`/en/weekly-focus\\?week=${weekStart}$`));
  await expect(title(page)).toContainText(en.focus.page.heading);
});

/** A current week without a plan, with the focus on the pill before the block. */
async function openWithoutPlan(page: Page) {
  await page.goto('/en/dashboard');
  // The gate streams in after the pills: the cards mean the block is there too.
  await expect(summary(page)).toBeVisible();
  await pill(page, t.period.previous).focus();
}

test('keyboard path from the pills through the block with time (US-07-06-web AC-1)', async ({
  page,
  browserName,
}) => {
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
  await signUp(page);
  await dashboardData(page, { hasTime: true, hasPlan: false });
  const { weekStart } = await bffCall(page, 'GET', '/api/weeks/today', 200);
  const view = t.comparison.noPlan.viewContributions;
  const create = page.getByRole('link', { name: en.focus.plan.empty.create });
  const contributions = page.getByRole('link', { name: view });

  await openWithoutPlan(page);
  await page.keyboard.press(tab);
  await expect(create).toBeFocused();
  await page.keyboard.press(tab);
  await expect(contributions).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/en\/contributions$/);
  await expect(title(page)).toBeVisible();

  await openWithoutPlan(page);
  await page.keyboard.press(tab);
  await expect(create).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(new RegExp(`/en/weekly-focus\\?week=${weekStart}$`));
  await expect(title(page)).toContainText(en.focus.page.heading);
});

test('keyboard path through the Empty Dashboard to Add Contribution (US-07-06-web AC-2)', async ({
  page,
  browserName,
}) => {
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
  await signUp(page);
  await dashboardData(page, { hasTime: false, hasPlan: false });

  await openWithoutPlan(page);
  await page.keyboard.press(tab);
  await expect(page.getByRole('link', { name: en.focus.plan.empty.create })).toBeFocused();
  await page.keyboard.press(tab);
  await expect(page.getByRole('link', { name: en.contributions.add.action })).toBeFocused();
  await page.keyboard.press('Enter');

  await expect(page.getByRole('dialog', { name: en.contributions.add.action })).toBeVisible();
  await expect(page).toHaveURL(/\/en\/contributions/);
});

test('keyboard path to Create First Goal with the one Project chosen (US-07-06-web AC-4)', async ({
  page,
  browserName,
}) => {
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
  await signUp(page);
  const name = `Lonely project ${crypto.randomUUID()}`;
  const project = await bffCall(page, 'POST', '/api/projects', 201, { name, priority: 'P1' });

  await openWithoutPlan(page);
  await page.keyboard.press(tab);
  await expect(page.getByRole('link', { name: t.empty.createFirstGoal })).toBeFocused();
  await page.keyboard.press('Enter');

  await expect(page).toHaveURL(new RegExp(`/en/goals/create\\?projectId=${project.id}$`));
  await expect(title(page)).toHaveText(en.goals.create.heading);
  // The page's back link holds the name too; the chosen Project is the one in the form.
  await expect(page.locator('main form').getByText(name, { exact: true })).toBeVisible();
});

test('keyboard path to the contributions of the previous week (US-07-07-web AC-3)', async ({
  page,
  browserName,
}) => {
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
  await signUp(page);
  const { goalId } = await dashboardData(page, { hasTime: false, hasPlan: false });
  const { weekStart, weekEnd } = await previousWeekTime(page, goalId);

  await page.goto('/en/dashboard?period=previous');
  await expect(summary(page)).toBeVisible();
  const link = page.getByRole('region', { name: t.comparison.title }).getByRole('link');
  await expect(link).toHaveCount(1);
  await expect(link).toHaveText(t.comparison.noPlan.viewPreviousContributions);
  await pill(page, t.period.previous).focus();
  await page.keyboard.press(tab);
  await expect(link).toBeFocused();
  await page.keyboard.press('Enter');

  await expect(page).toHaveURL(new RegExp(`/en/contributions\\?from=${weekStart}&to=${weekEnd}$`));
});

const viewPlan = (page: Page) => page.getByRole('link', { name: t.viewPlan });
const reviewWeek = (page: Page) => page.getByRole('link', { name: t.reviewWeek });
const pastBadge = (page: Page) =>
  title(page).getByText(en.focus.page.badge.finalized, { exact: true });

test('before the first week of use the header has no link and no space for one (US-08-11-web AC-2)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await signUp(page);
  await page.goto('/en/dashboard?period=previous');
  await expect(page.getByText(t.pastWeek.beforeFirstWeek)).toBeVisible();
  await expect(range(page)).toHaveText(/\d/);

  await expect(viewPlan(page)).toHaveCount(0);
  await expect(reviewWeek(page)).toHaveCount(0);
  const bottom = async (locator: ReturnType<Page['locator']>) => {
    const box = await locator.boundingBox();
    return box!.y + box!.height;
  };
  const header = page.locator('main header:visible');
  expect(await bottom(header)).toBeCloseTo(await bottom(range(page)), 0);
});

test('keyboard path through View Plan and Review Week (NFR-005) (US-08-11-web AC-1)', async ({
  page,
  browserName,
}) => {
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
  const email = await signUp(page);
  const { weekStart } = await pastWeekData(page, email, { hasTime: false });
  await page.goto('/en/dashboard?period=previous');
  await expect(reviewWeek(page)).toBeVisible();

  await viewPlan(page).focus();
  await page.keyboard.press(tab);
  await expect(reviewWeek(page)).toBeFocused();
  await page.keyboard.press(tab);
  await expect(pill(page, t.period.current)).toBeFocused();
  await page.keyboard.press(`Shift+${tab}`);
  await expect(reviewWeek(page)).toBeFocused();
  await page.keyboard.press('Enter');

  await expect(page).toHaveURL(new RegExp(`/en/reflection\\?week=${weekStart}$`));
  await expect(title(page)).toContainText(en.reflections.overview.pending);
});

/** A past week with a plan, time and an insight, open on the Dashboard with Review Week. */
async function openWeekToReview(page: Page) {
  const email = await signUp(page);
  const data = await pastWeekData(page, email, { hasTime: true, versions: 2 });
  await page.goto('/en/dashboard?period=previous');
  await expect(reviewWeek(page)).toBeVisible();
  await expect(tracked(page)).toHaveText('3 h');
  return data;
}

/** What the finalization must leave as it was; all-time time and Progress stay live. */
async function figures(page: Page) {
  const insights = page.getByRole('region', { name: t.insights.title });
  await expect(insights.getByRole('listitem').first()).toBeVisible();
  return {
    tracked: await tracked(page).innerText(),
    comparison: await page.getByRole('table', { name: t.comparison.title }).innerText(),
    insights: await insights.innerText(),
  };
}

async function expectFinalizedDashboard(page: Page) {
  await expect(pastBadge(page)).toBeVisible();
  const notice = page.getByText(t.pastWeek.finalized.title, { exact: true });
  await expect(notice.filter({ visible: true })).toBeVisible();
  // Counted once: the line leaves by itself after 5 s, so an assertion that retries would outlast it.
  expect(await page.getByRole('status').filter({ hasText: t.updated.title }).count()).toBe(0);
  await expect(reviewWeek(page)).toHaveCount(0);
}

test('Back from the finalized week shows it Finalized, with the same attention (US-08-11-web AC-3)', async ({
  page,
}) => {
  await openWeekToReview(page);
  const before = await figures(page);
  await reviewWeek(page).click();
  await finalizeShownWeek(page, 'en');

  await page.goBack();

  await expect(page).toHaveURL(/\/en\/dashboard\?period=previous$/);
  await expectFinalizedDashboard(page);
  expect(await figures(page)).toEqual(before);
});

test('the sidebar leads to the finalized week, its plan and time read-only (US-08-11-web AC-3)', async ({
  page,
}) => {
  const { goal } = await openWeekToReview(page);
  await reviewWeek(page).click();
  await finalizeShownWeek(page, 'en');

  await page
    .getByRole('navigation', { name: en.appShell.nav.label })
    .getByRole('link', { name: en.appShell.nav.dashboard, exact: true })
    .click();
  await pill(page, t.period.previous).click();
  await expectFinalizedDashboard(page);

  await viewPlan(page).click();
  const plan = page.getByRole('table', { name: en.focus.page.sections.plan });
  await expect(plan).toContainText(goal);
  await expect(page.getByRole('button', { name: en.focus.plan.edit })).toHaveCount(0);

  await page.goBack();
  await page
    .getByRole('table', { name: t.comparison.title })
    .getByRole('link', { name: goal, exact: true })
    .click();
  const contributions = page.getByRole('table', { name: en.goals.details.contributionsTitle });
  await expect(contributions).toContainText(en.common.finalized);
  await expect(contributions.getByRole('button')).toHaveCount(0);
});
