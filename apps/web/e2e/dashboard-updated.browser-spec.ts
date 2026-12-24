import { expect, test, type Page } from '@playwright/test';

import en from '../src/features/i18n/messages/en.json';
import uk from '../src/features/i18n/messages/uk.json';
import { bffCall, dashboardData, type DashboardData } from './dashboard-data';
import { signUp } from './sign-up';

type Messages = typeof en;
const MESSAGES = { en, uk: uk as unknown as Messages };
const HOUR = { en: '1 h', uk: '1 год' } as const;

const nav = (page: Page, t: Messages, name: string) =>
  page
    .getByRole('navigation', { name: t.appShell.nav.label })
    .getByRole('link', { name, exact: true });
const summary = (page: Page, t: Messages = en) =>
  page.getByRole('region', { name: t.dashboard.summary.label });
const tracked = (page: Page, t: Messages = en) => summary(page, t).locator('dd').first();
/** Read inside a case, so that a missing text fails the case and not the file. */
const line = (page: Page, t: Messages = en) =>
  page.getByRole('status').filter({ hasText: t.dashboard.updated.title });

/** A plan without time, on the Dashboard; every later step is a client navigation. */
async function openDashboard(page: Page, locale: 'en' | 'uk' = 'en') {
  await signUp(page);
  const data = await dashboardData(page, { hasTime: false });
  await page.goto(`/${locale}/dashboard`);
  await expect(summary(page, MESSAGES[locale])).toBeVisible();
  return data;
}

/** One hour saved in the Add Contribution dialog of the Contributions page. */
async function saveInForm(page: Page, data: DashboardData, t: Messages = en) {
  const { add, form } = t.contributions;
  await nav(page, t, t.appShell.nav.contributions).click();
  await page.getByRole('button', { name: add.action }).first().click();
  const dialog = page.getByRole('dialog', { name: add.action });
  await dialog.getByRole('combobox', { name: new RegExp(`^${form.goal}`) }).click();
  await page.getByRole('option', { name: data.goal, exact: true }).click();
  await dialog.getByRole('textbox', { name: form.hours }).fill('1');
  await dialog.getByRole('button', { name: add.action }).click();
  await expect(dialog).toHaveCount(0);
}

const toDashboard = (page: Page) => nav(page, en, en.appShell.nav.dashboard).click();

test('a save in the form, then the sidebar link: new values and the line (AC-1, AC-2)', async ({
  page,
}) => {
  const data = await openDashboard(page);
  await saveInForm(page, data);

  await toDashboard(page);

  await expect(tracked(page)).toHaveText(HOUR.en);
  await expect(line(page)).toContainText(en.dashboard.updated.text);
  await expect(line(page).locator(':focus')).toHaveCount(0);
  await expect(line(page)).toHaveCount(0, { timeout: 7_000 });
});

test('a save in the form, then Back: new values and the line (AC-1, AC-2)', async ({ page }) => {
  const data = await openDashboard(page);
  await saveInForm(page, data);

  await page.goBack();

  await expect(tracked(page)).toHaveText(HOUR.en);
  await expect(line(page)).toBeVisible();
});

test('an older entry reached by Back shows the new values, with no second line (AC-1, AC-4)', async ({
  page,
}) => {
  const data = await openDashboard(page);
  await page
    .getByRole('navigation', { name: en.dashboard.period.label })
    .getByRole('link', { name: en.dashboard.period.current, exact: true })
    .click();
  await expect(page).toHaveURL(/\/en\/dashboard\?period=current$/);
  await saveInForm(page, data);
  await toDashboard(page);
  await expect(line(page)).toBeVisible();
  await expect(line(page)).toHaveCount(0, { timeout: 7_000 });

  await page.goBack();
  await expect(page).toHaveURL(/\/en\/contributions$/);
  await page.goBack();

  await expect(page).toHaveURL(/\/en\/dashboard\?period=current$/);
  await expect(tracked(page)).toHaveText(HOUR.en);
  await expect(line(page)).toHaveCount(0);
});

test('no line after a save made elsewhere, or after a reload (AC-3)', async ({ page }) => {
  const data = await openDashboard(page);
  await saveInForm(page, data);
  await toDashboard(page);
  await expect(line(page)).toBeVisible();
  await expect(line(page)).toHaveCount(0, { timeout: 7_000 });

  await nav(page, en, en.appShell.nav.contributions).click();
  const { today } = await bffCall(page, 'GET', '/api/weeks/today', 200);
  await bffCall(page, 'POST', '/api/contributions', 201, {
    goalId: data.goalId,
    date: today,
    durationMinutes: 30,
    requestId: crypto.randomUUID(),
  });
  await toDashboard(page);
  await expect(tracked(page)).toHaveText('1 h 30 min');
  await expect(line(page)).toHaveCount(0);

  await saveInForm(page, data);
  // The page may re-read itself for the save above just now, which aborts a reload in Firefox.
  await expect(() => page.reload()).toPass();
  await toDashboard(page);
  await expect(tracked(page)).toHaveText('2 h 30 min');
  await expect(line(page)).toHaveCount(0);
});

for (const locale of ['en', 'uk'] as const) {
  test(`at 320 px the line fits without horizontal scroll in ${locale} (AC-2)`, async ({
    page,
  }) => {
    const t = MESSAGES[locale];
    const data = await openDashboard(page, locale);
    await saveInForm(page, data, t);
    await page.setViewportSize({ width: 320, height: 800 });

    await page.goBack();

    await expect(tracked(page, t)).toHaveText(HOUR[locale]);
    await expect(line(page, t)).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
}
