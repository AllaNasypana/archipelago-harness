import { expect, test, type Page } from '@playwright/test';

import en from '../src/features/i18n/messages/en.json';
import { finalizeShownWeek, pastWeekData } from './past-weeks';
import { signUp } from './sign-up';

const t = en.focus.page;

const banner = (page: Page, title: string) => page.getByRole('status').filter({ hasText: title });
const reviewLink = (page: Page) =>
  banner(page, t.pastBanner.title).getByRole('link', { name: t.pastBanner.review });
const pageTitle = (page: Page) => page.getByRole('heading', { level: 1 });

/** Last week of a new account moved one week on, open in Weekly Focus. */
async function openPastWeek(page: Page) {
  const email = await signUp(page);
  const { weekStart } = await pastWeekData(page, email, { hasTime: false });
  await page.goto(`/en/weekly-focus?week=${weekStart}`);
  return weekStart;
}

test('keyboard path through the review link (NFR-005) (US-08-12-web AC-1)', async ({
  page,
  browserName,
}) => {
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
  const weekStart = await openPastWeek(page);
  const current = page.getByRole('link', { name: t.currentWeekLink });
  const planTab = page
    .getByRole('navigation', { name: t.tabs.label })
    .getByRole('link', { name: t.tabs.plan, exact: true });
  await expect(reviewLink(page)).toHaveCount(1);
  await expect(planTab).toBeVisible();

  await current.focus();
  await page.keyboard.press(tab);
  await expect(reviewLink(page)).toBeFocused();
  await page.keyboard.press(tab);
  await expect(planTab).toBeFocused();
  await page.keyboard.press(`Shift+${tab}`);
  await expect(reviewLink(page)).toBeFocused();
  await page.keyboard.press('Enter');

  await expect(page).toHaveURL(`/en/reflection?week=${weekStart}`);
  await expect(pageTitle(page)).toContainText(en.reflections.overview.pending);
});

test('Back after the finalization shows the finalized banner without the link (US-08-12-web AC-2)', async ({
  page,
}) => {
  const weekStart = await openPastWeek(page);
  await expect(reviewLink(page)).toHaveCount(1);
  await reviewLink(page).click();
  await finalizeShownWeek(page, 'en');

  await page.goBack();

  await expect(page).toHaveURL(`/en/weekly-focus?week=${weekStart}`);
  const finalized = banner(page, t.finalizedBanner.title);
  await expect(finalized).toBeVisible();
  await expect(finalized.getByRole('link')).toHaveCount(0);
});
