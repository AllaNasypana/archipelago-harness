import { expect, test, type Page } from '@playwright/test';

import en from '../src/features/i18n/messages/en.json';
import { bffCall, previousWeekTime } from './dashboard-data';
import { pastWeekData, updateProgress } from './past-weeks';
import { signUp } from './sign-up';

const t = en.reflections.overview;
const { comparison, summary } = en.dashboard;

/** The sidebar also links to Reflection, so the back link is looked for in the page. */
const backLink = (page: Page) =>
  page.getByRole('main').getByRole('link', { name: t.heading, exact: true });
const attention = (page: Page) =>
  page.getByRole('region', { name: en.reflections.week.weeklyAttention.title });
const progressPill = (page: Page) =>
  attention(page).getByRole('button', {
    name: en.reflections.week.weeklyAttention.goalProgress,
    exact: true,
  });
const trackedTime = (page: Page) =>
  page.getByRole('region', { name: summary.label }).locator('dd').first();
const pill = (page: Page, template: string, version: number) =>
  page.getByRole('button', { name: template.replace('{version}', String(version)) });

/** The view pills, the seven days, Select all and the chips are the next stops. */
async function tabThroughDays(page: Page, tab: string) {
  const text = en.reflections.week.weeklyAttention;
  const region = page.getByRole('region', { name: text.title });
  const button = (name: string) => region.getByRole('button', { name, exact: true });
  const days = region.getByRole('button', { name: /^(Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day:/ });
  await expect(days).toHaveCount(7);
  await expect(button(text.byDay)).toBeVisible();
  const chips = region.getByRole('group', { name: text.goalsShown }).getByRole('button');
  await expect(chips.first()).toBeVisible();
  const stops = [
    button(text.byDay),
    button(text.byGoal),
    button(text.goalProgress),
    ...(await days.all()),
    button(text.selectAll),
    ...(await chips.all()),
  ];
  for (const stop of stops) {
    await page.keyboard.press(tab);
    await expect(stop).toBeFocused();
  }
}

for (const name of ['a value that is no date', 'the current week']) {
  test(`replaces ${name} with the overview, and Back leaves (AC-5)`, async ({ page }) => {
    await signUp(page);
    const today = await bffCall(page, 'GET', '/api/weeks/today', 200);
    const week = name === 'the current week' ? today.weekStart : 'abc';
    await page.goto('/en/dashboard');

    await page.goto(`/en/reflection?week=${week}`);

    await expect(page).toHaveURL(/\/en\/reflection$/);
    await expect(page.getByRole('heading', { name: t.empty.title })).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/\/en\/dashboard$/);
  });
}

test('opens a past week and compares its versions with the keyboard (AC-1, AC-2, AC-7) (US-08-03-web AC-1, AC-2)', async ({
  page,
  browserName,
}) => {
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
  const email = await signUp(page);
  const data = await pastWeekData(page, email, { hasTime: true, versions: 2 }, (made) =>
    updateProgress(page, made.goalId, 40),
  );
  await page.goto('/en/reflection');
  const weekLink = page.getByRole('table', { name: t.heading }).getByRole('link');
  const dates = await weekLink.innerText();

  await weekLink.focus();
  await page.keyboard.press('Enter');

  await expect(page).toHaveURL(`/en/reflection?week=${data.weekStart}`);
  const title = page.getByRole('heading', { level: 1 });
  await expect(title).toContainText(dates);
  await expect(title).toContainText(t.pending);
  await expect(trackedTime(page)).toHaveText('3 h');

  const table = page.getByRole('table', { name: comparison.title });
  const current = pill(page, comparison.currentVersion, 2);
  const original = pill(page, comparison.originalVersion, 1);
  await backLink(page).focus();
  await tabThroughDays(page, tab);
  for (const control of [
    current,
    original,
    table.getByRole('link', { name: data.goal }),
    table.getByRole('link', { name: data.secondGoal }),
    table.getByRole('button', { name: en.focus.comparison.aboutRounding }),
  ]) {
    await page.keyboard.press(tab);
    await expect(control).toBeFocused();
  }

  await progressPill(page).click();
  const view = attention(page).getByRole('table');
  const updated = view.getByRole('row').filter({ hasText: data.goal }).getByRole('cell');
  await expect(updated.first()).toHaveAccessibleName('Start 0%, End 40%');
  await expect(updated.last()).toHaveText('+40 pp');
  const progressRows = await view.getByRole('row').allInnerTexts();
  const goalRow = table.getByRole('row').filter({ hasText: data.goal });
  await expect(goalRow).toContainText('100%');
  await original.focus();
  await page.keyboard.press('Enter');
  await expect(original).toHaveAttribute('aria-pressed', 'true');
  await expect(original).toBeFocused();
  await expect(goalRow).toContainText('60%');
  await expect(trackedTime(page)).toHaveText('3 h');
  expect(await view.getByRole('row').allInnerTexts()).toEqual(progressRows);

  await backLink(page).focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/en\/reflection$/);
  await expect(weekLink).toHaveCount(1);

  await page.goto(`/en/reflection?week=${data.weekStart}`);
  await table.getByRole('link', { name: data.goal }).focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(`/en/goals/${data.goalId}`);
});

test('reaches the contributions of a week without a plan by keyboard (AC-4, AC-7) (US-08-03-web AC-3)', async ({
  page,
  browserName,
}) => {
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
  const email = await signUp(page);
  const data = await pastWeekData(page, email, { hasTime: true, hasPlan: false });
  await page.goto(`/en/reflection?week=${data.weekStart}`);
  const link = page.getByRole('link', { name: comparison.noPlan.viewPreviousContributions });
  await expect(link).toBeVisible();

  await backLink(page).focus();
  await tabThroughDays(page, tab);
  await page.keyboard.press(tab);
  await expect(link).toBeFocused();
  await page.keyboard.press('Enter');

  await expect(page).toHaveURL(`/en/contributions?from=${data.weekStart}&to=${data.weekEnd}`);
});

test('shows a Contribution added later and keeps the Original chosen (AC-1)', async ({ page }) => {
  const email = await signUp(page);
  const data = await pastWeekData(page, email, { hasTime: true, versions: 2 });
  await page.goto(`/en/reflection?week=${data.weekStart}`);
  const original = pill(page, comparison.originalVersion, 1);
  await expect(original).toBeVisible();
  await original.click();
  await expect(original).toHaveAttribute('aria-pressed', 'true');
  await expect(trackedTime(page)).toHaveText('3 h');

  const added = await previousWeekTime(page, data.goalId);
  expect(added.weekStart).toBe(data.weekStart);
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));

  await expect(trackedTime(page)).toHaveText('4 h 30 min');
  await expect(original).toHaveAttribute('aria-pressed', 'true');
});
