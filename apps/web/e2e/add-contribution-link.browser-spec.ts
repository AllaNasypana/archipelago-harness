import { expect, test, type Page } from '@playwright/test';

import en from '../src/features/i18n/messages/en.json';
import { dashboardData } from './dashboard-data';
import { signUp } from './sign-up';

const { add, form, list } = en.contributions;
const LINK = '/en/contributions?dialog=add';
const BARE = /\/en\/contributions$/;
const DASHBOARD = /\/en\/dashboard$/;

const dialog = (page: Page) => page.getByRole('dialog', { name: add.action });
const title = (page: Page) => page.getByRole('heading', { level: 1, name: list.heading });
const addButton = (page: Page) => page.getByRole('button', { name: add.action }).first();
const field = (page: Page, name: string) =>
  dialog(page).getByRole('combobox', { name: new RegExp(`^${name}`) });

/** A client navigation through the app's router, as a `Link` of another page makes it. */
async function follow(page: Page, href: string) {
  await page.waitForFunction(() => 'next' in window);
  await page.evaluate((to) => {
    (window as unknown as { next: { router: { push(path: string): void } } }).next.router.push(to);
  }, href);
}

/** The data of one Goal and no plan, from the Dashboard. */
async function openDashboard(page: Page) {
  await signUp(page);
  const data = await dashboardData(page, { hasTime: false, hasPlan: false });
  await page.goto('/en/dashboard');
  await expect(page.getByRole('region', { name: en.dashboard.summary.label })).toBeVisible();
  return data;
}

/** What returning to the tab does: the page reads its data again. */
async function reread(page: Page) {
  const read = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === '/en/contributions' &&
      'rsc' in response.request().headers(),
  );
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await (await read).finished();
  // The answer arrived; give the router time to apply it, or the old page would be asserted.
  await page.waitForTimeout(1_000);
}

async function expectOpenedByLink(page: Page) {
  await expect(dialog(page)).toBeVisible();
  await expect(field(page, form.project)).toBeFocused();
  await expect(field(page, form.project)).toHaveText(form.projectPlaceholder);
  await expect(field(page, form.goal)).toHaveText(form.goalPlaceholder);
  await expect(page).toHaveURL(BARE);
}

async function expectListWithoutDialog(page: Page, url: RegExp = BARE) {
  await expect(addButton(page)).toBeVisible();
  await expect(page).toHaveURL(url);
  await expect(dialog(page)).toHaveCount(0);
}

async function closeByEscape(page: Page) {
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveCount(0);
  await expect(title(page)).toBeFocused();
}

/** Another page of the app and Back. */
async function leaveAndReturn(page: Page) {
  await follow(page, '/en/projects');
  await expect(page).toHaveURL(/\/en\/projects$/);
  await expect(page.getByRole('heading', { level: 1, name: list.heading })).toBeHidden();
  await page.goBack();
}

test('the link followed inside the application opens the dialog once (US-07-04-web AC-1, AC-2)', async ({
  page,
  browserName,
}) => {
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
  await openDashboard(page);

  await follow(page, LINK);

  await expectOpenedByLink(page);
  // More presses than the form has controls, in both directions.
  for (const key of [tab, `Shift+${tab}`]) {
    for (let press = 0; press < 12; press += 1) {
      await page.keyboard.press(key);
      await expect(dialog(page).locator(':focus')).toHaveCount(1);
    }
  }
  await closeByEscape(page);
  await reread(page);
  await expectListWithoutDialog(page);

  await page.goBack();
  await expect(page).toHaveURL(DASHBOARD);
  await page.goForward();
  await expectListWithoutDialog(page);
  await leaveAndReturn(page);
  await expectListWithoutDialog(page);
  await page.reload();
  await expectListWithoutDialog(page);
});

test('the opened address of the link opens the dialog once (US-07-04-web AC-1, AC-2)', async ({
  page,
}) => {
  await openDashboard(page);

  await page.goto(LINK);

  await expectOpenedByLink(page);
  await closeByEscape(page);
  await reread(page);
  await expectListWithoutDialog(page);
  await leaveAndReturn(page);
  await expectListWithoutDialog(page);
  await page.reload();
  await expectListWithoutDialog(page);
});

test('the link opens the dialog on a page visited before without a Goal (US-07-04-web AC-1)', async ({
  page,
}) => {
  await signUp(page);
  await page.goto('/en/contributions');
  await expect(page.getByText(list.noGoal.title)).toBeVisible();
  await follow(page, '/en/dashboard');
  await expect(page).toHaveURL(DASHBOARD);
  const { goal } = await dashboardData(page, { hasTime: false, hasPlan: false });

  await follow(page, LINK);

  await expectOpenedByLink(page);
  await field(page, form.goal).click();
  await expect(page.getByRole('option', { name: goal, exact: true })).toBeVisible();
});

test('a save from the link opening keeps the filter and the saved line (US-07-04-web AC-2)', async ({
  page,
}) => {
  await signUp(page);
  const data = await dashboardData(page, { hasTime: false, versions: 2 });
  const filtered = `/en/contributions?goalId=${data.goalId}`;
  const url = new RegExp(`/en/contributions\\?goalId=${data.goalId}$`);
  const saved = page.getByText(list.saved.outsideFilters.split('{date}')[1]!.trim());

  await page.goto(`${filtered}&dialog=add`);
  await expect(dialog(page)).toBeVisible();
  await field(page, form.goal).click();
  await page.getByRole('option', { name: data.secondGoal, exact: true }).click();
  await dialog(page).getByRole('textbox', { name: form.hours }).fill('1');
  await dialog(page).getByRole('button', { name: add.action }).click();

  await expect(dialog(page)).toHaveCount(0);
  await expect(title(page)).toBeFocused();
  await expect(saved).toBeVisible();
  await reread(page);
  await expect(saved).toBeVisible();
  await expectListWithoutDialog(page, url);
  await leaveAndReturn(page);
  await expectListWithoutDialog(page, url);
});

for (const { name, value, hasGoal } of [
  { name: 'an unknown value', value: 'edit', hasGoal: true },
  { name: 'no Goal that can receive a Contribution', value: 'add', hasGoal: false },
]) {
  test(`${name} leaves the filtered list without a dialog (US-07-04-web AC-3)`, async ({
    page,
  }) => {
    await signUp(page);
    if (hasGoal) await dashboardData(page, { hasTime: false, hasPlan: false });
    const filtered = /\/en\/contributions\?from=2026-01-05&to=2026-01-11$/;
    const fromFilter = page.getByRole('button', { name: new RegExp(`^${list.filters.from}`) });
    const toFilter = page.getByRole('button', { name: new RegExp(`^${list.filters.to}\\b`) });

    await page.goto(`/en/contributions?from=2026-01-05&to=2026-01-11&dialog=${value}`);

    await expect(fromFilter).toContainText('Jan 5, 2026');
    await expect(toFilter).toContainText('Jan 11, 2026');
    await expect(page).toHaveURL(filtered);
    await expect(dialog(page)).toHaveCount(0);
    await reread(page);
    await expect(fromFilter).toContainText('Jan 5, 2026');
    await expect(toFilter).toContainText('Jan 11, 2026');
    await expect(page).toHaveURL(filtered);
    await expect(dialog(page)).toHaveCount(0);
  });
}

test('an unchanged dialog opened by the link is closed after Back and Forward (US-07-04-web AC-4)', async ({
  page,
}) => {
  await openDashboard(page);
  await follow(page, LINK);
  await expect(dialog(page)).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL(DASHBOARD);
  await page.goForward();

  await expectListWithoutDialog(page);
});

test('an unchanged dialog opened by the button is closed after Back and Forward (US-07-04-web AC-4)', async ({
  page,
}) => {
  await openDashboard(page);
  await follow(page, '/en/contributions');
  await addButton(page).click();
  await expect(dialog(page)).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL(DASHBOARD);
  await page.goForward();

  await expectListWithoutDialog(page);
});

test('a changed dialog opened by the link asks before Back and stays closed after Discard (US-07-04-web AC-4)', async ({
  page,
}) => {
  await openDashboard(page);
  await follow(page, LINK);
  await expect(dialog(page)).toBeVisible();
  await dialog(page).getByRole('textbox', { name: form.hours }).fill('1');

  await page.evaluate(() => window.history.back());

  const question = page.getByRole('dialog', { name: en.unsavedChanges.title });
  await expect(question).toBeVisible();
  await question.getByRole('button', { name: en.unsavedChanges.discard }).click();
  await expect(page).toHaveURL(DASHBOARD);
  await page.goForward();
  await expectListWithoutDialog(page);
});
