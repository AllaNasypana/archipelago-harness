import { expect, test, type Page } from '@playwright/test';

import en from '../src/features/i18n/messages/en.json';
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
