import { expect, test, type Locator, type Page, type Route } from '@playwright/test';

import en from '../src/features/i18n/messages/en.json';
import { bffCall } from './dashboard-data';
import { addTime, lastWeek, moveBackWeeks, pastWeekData } from './past-weeks';
import { signUp } from './sign-up';

const t = en.reflections.week;
const FINALIZE_ROUTE = '**/api/reflections/weeks/*/finalize';

const title = (page: Page) => page.getByRole('heading', { level: 1 });
const field = (page: Page, name = t.answers.wentWell) =>
  page.getByRole('textbox', { name, exact: true });
const action = (page: Page) =>
  page
    .getByRole('region', { name: t.finalize.label })
    .getByRole('button', { name: t.finalize.action });
const dialog = (page: Page) => page.getByRole('dialog', { name: t.finalize.dialog.title });
const retry = (page: Page) =>
  page
    .getByRole('region', { name: t.finalize.label })
    .getByRole('button', { name: t.finalize.retry });
/** By text: the route announcer of Next.js is an alert too. */
const banner = (page: Page, title: string) => page.getByRole('alert').filter({ hasText: title });

async function tabTo(page: Page, key: string, target: Locator) {
  for (let presses = 0; presses < 60; presses += 1) {
    await page.keyboard.press(key);
    if (await target.evaluate((element) => element === document.activeElement)) break;
  }
  await expect(target).toBeFocused();
}

/** The outcome banner, under the title that has the focus and is in view. */
async function expectOutcome(page: Page, heading: string, text: string) {
  await expect(dialog(page)).toBeHidden();
  await expect(banner(page, heading)).toContainText(text);
  await expect(title(page)).toBeFocused();
  await expect(title(page)).toBeInViewport();
}

/** A new account moved `weeks` back, left on last week with its answers loaded. */
async function openPastWeek(page: Page, weeks = 1) {
  const email = await signUp(page);
  const { weekStart } = await lastWeek(page);
  await page.goto('about:blank');
  await moveBackWeeks(email, weeks);
  await page.goto(`/en/reflection?week=${weekStart}`);
  await expect(field(page)).toBeEditable();
  return weekStart;
}

for (const outcome of ['a success', 'a failed call'] as const) {
  test(`finalizes with the keyboard, ${outcome} (NFR-005) (US-08-09-web AC-2, AC-3) (US-08-10-web AC-2, AC-3)`, async ({
    page,
    browserName,
  }) => {
    const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
    await openPastWeek(page);
    const cancel = dialog(page).getByRole('button', { name: t.finalize.dialog.cancel });
    const confirm = dialog(page).getByRole('button', { name: t.finalize.action });
    if (outcome === 'a failed call') {
      await page.route(FINALIZE_ROUTE, (route) =>
        route.fulfill({ status: 500, json: { code: 'unexpected' } }),
      );
    }
    await field(page, t.answers.willChangeNextWeek).focus();
    await expect(action(page)).toBeEnabled();

    await page.keyboard.press(tab);
    await expect(action(page)).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(cancel).toBeFocused();
    await page.keyboard.press(tab);
    await expect(confirm).toBeFocused();
    // The wrap is the dialog's own, on a plain Tab: it leaves Option+Tab to the browser.
    await page.keyboard.press('Tab');
    await expect(cancel).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(action(page)).toBeFocused();

    await page.keyboard.press('Enter');
    await expect(cancel).toBeFocused();
    await page.keyboard.press(tab);
    await page.keyboard.press('Enter');

    if (outcome === 'a success') {
      await expect(dialog(page)).toBeHidden();
      await expect(title(page)).toBeFocused();
      await expect(title(page)).toContainText(en.common.finalized);
      return;
    }
    const { failedTitle, failedText } = t.finalize.outcome;
    await expectOutcome(page, failedTitle, failedText);
    await expect(action(page)).toHaveCount(0);
    await tabTo(page, tab, retry(page));
    await page.keyboard.press('Enter');
    await expectOutcome(page, failedTitle, failedText);
  });
}

test('takes a refused finalization back to Finalize Week by keyboard (NFR-005) (US-08-10-web AC-1)', async ({
  page,
  browserName,
}) => {
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
  await openPastWeek(page);
  await page.route(FINALIZE_ROUTE, (route) =>
    route.fulfill({ status: 409, json: { code: 'week_review_changed' } }),
  );
  const cancel = dialog(page).getByRole('button', { name: t.finalize.dialog.cancel });

  await action(page).click();
  await dialog(page).getByRole('button', { name: t.finalize.action }).click();

  await expectOutcome(page, t.finalize.outcome.changedTitle, t.finalize.outcome.changedText);
  await tabTo(page, tab, action(page));
  await page.keyboard.press('Enter');
  await expect(cancel).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(action(page)).toBeFocused();
});

test('refuses the finalization of a week changed under the dialog (US-08-10-web AC-1)', async ({
  page,
}) => {
  const email = await signUp(page);
  const { goalId, weekStart } = await pastWeekData(page, email, { hasTime: true });
  await page.goto(`/en/reflection?week=${weekStart}`);
  const summary = page.getByRole('region', { name: en.dashboard.summary.label });
  await expect(action(page)).toBeEnabled();
  await action(page).click();
  await expect(dialog(page)).toBeVisible();
  // The open dialog holds the re-read of the revision poll: the page is still the old one.
  await addTime(page, goalId, weekStart, 0, 30);

  await dialog(page).getByRole('button', { name: t.finalize.action }).click();

  await expectOutcome(page, t.finalize.outcome.changedTitle, t.finalize.outcome.changedText);
  await expect(summary).toContainText('2 h');
  await action(page).click();
  await dialog(page).getByRole('button', { name: t.finalize.action }).click();
  await expect(title(page)).toContainText(en.common.finalized);
  await expect(banner(page, t.finalize.outcome.changedTitle)).toHaveCount(0);
});

test('says after a loss of connection that it could not check, then retries (US-08-10-web AC-5)', async ({
  page,
  context,
}) => {
  test.setTimeout(60_000);
  await openPastWeek(page);
  const held = Promise.withResolvers<Route>();
  await page.route(FINALIZE_ROUTE, (route) => held.resolve(route));
  await page.evaluate(() => Object.assign(window, { sameDocument: true }));
  await expect(action(page)).toBeEnabled();
  await action(page).click();
  await dialog(page).getByRole('button', { name: t.finalize.action }).click();
  const call = await held.promise;

  await context.setOffline(true);
  await call.abort();

  const { uncheckedTitle, uncheckedText, failedTitle, failedText } = t.finalize.outcome;
  await expectOutcome(page, uncheckedTitle, uncheckedText);
  await expect(action(page)).toBeDisabled();
  await context.setOffline(false);
  await expect(banner(page, failedTitle)).toContainText(failedText, { timeout: 15_000 });
  await page.unroute(FINALIZE_ROUTE);
  await retry(page).click();
  await expect(title(page)).toContainText(en.common.finalized);
  expect(await page.evaluate(() => 'sameDocument' in window)).toBe(true);
});

test('finalizes a week while an older one is pending, and shows it read-only (US-08-09-web AC-3, AC-4)', async ({
  page,
}) => {
  // Two weeks back: the week before last and last week both wait for their reflection.
  const weekStart = await openPastWeek(page, 2);
  await field(page).fill('kept for good');
  await field(page).blur();
  await expect(page.getByText(t.answers.saved, { exact: true })).toBeVisible();
  const path = `/api/reflections/weeks/${weekStart}/answers`;
  expect((await bffCall(page, 'GET', path, 200)).wentWell).toBe('kept for good');

  await expect(action(page)).toBeEnabled();
  await action(page).click();
  await dialog(page).getByRole('button', { name: t.finalize.action }).click();

  const answer = page.getByRole('region', { name: t.answers.title }).getByText('kept for good');
  const expectReadOnly = async () => {
    await expect(title(page)).toContainText(en.common.finalized);
    await expect(answer).toBeVisible();
    await expect(page.getByRole('textbox')).toHaveCount(0);
    await expect(action(page)).toHaveCount(0);
  };
  await expect(dialog(page)).toBeHidden();
  await expectReadOnly();
  await page.reload();
  await expectReadOnly();

  await page.goto('/en/reflection');
  const rows = page.getByRole('table', { name: en.reflections.overview.heading }).getByRole('row');
  const row = rows.filter({ has: page.locator(`a[href="/en/reflection?week=${weekStart}"]`) });
  await expect(row).toContainText(en.common.finalized);
  await expect(rows.filter({ hasText: en.reflections.overview.pending })).toHaveCount(1);
});
