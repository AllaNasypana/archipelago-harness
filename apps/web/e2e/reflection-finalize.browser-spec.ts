import { expect, test, type Page } from '@playwright/test';

import en from '../src/features/i18n/messages/en.json';
import { bffCall } from './dashboard-data';
import { lastWeek, moveBackWeeks } from './past-weeks';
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
  test(`finalizes with the keyboard, ${outcome} (NFR-005) (US-08-09-web AC-2, AC-3, AC-5)`, async ({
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
    await expect(dialog(page).getByRole('alert')).toContainText(t.finalize.dialog.errorTitle);
    await expect(confirm).toHaveCount(0);
    await expect(cancel).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(action(page)).toBeFocused();
  });
}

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
