import { expect, test, type Page, type Request } from '@playwright/test';

import en from '../src/features/i18n/messages/en.json';
import uk from '../src/features/i18n/messages/uk.json';
import { bffCall, dashboardData, type DashboardData } from './dashboard-data';
import { registerHere, signInHere, signUp } from './sign-up';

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
async function openDashboard(page: Page, locale: 'en' | 'uk' = 'en', password?: string) {
  const email = await signUp(page, password);
  const data = await dashboardData(page, { hasTime: false });
  await page.goto(`/${locale}/dashboard`);
  await expect(summary(page, MESSAGES[locale])).toBeVisible();
  return { ...data, email };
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

/** Returns a wait for the moment when no BFF request of the page is running. */
function watchBffRequests(page: Page) {
  const running = new Set<Request>();
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.startsWith('/api/')) running.add(request);
  });
  page.on('requestfinished', (request) => running.delete(request));
  page.on('requestfailed', (request) => running.delete(request));
  return () => expect.poll(() => running.size).toBe(0);
}

/** Marks the document: the mark is gone once another one is loaded. */
const markDocument = (page: Page) =>
  page.evaluate(() => {
    document.documentElement.dataset.sameDocument = 'yes';
  });

/**
 * A sees the Dashboard, saves and does not return to it; the session then ends with no new document
 * loaded, and Login opens. Returns A's email.
 */
async function endSessionAfterSave(page: Page, password?: string) {
  const idle = watchBffRequests(page);
  const data = await openDashboard(page, 'en', password);
  await saveInForm(page, data);
  await expect(page.getByText(data.goal).filter({ visible: true }).first()).toBeVisible();
  await idle();
  await markDocument(page);
  await page.context().clearCookies();
  await nav(page, en, en.appShell.nav.projects).click();
  await expect(page).toHaveURL(/\/en\/login/);
  return data.email;
}

/** Another document would make the check green for nothing. */
const expectSameDocument = async (page: Page) =>
  expect(
    await page.evaluate(() => document.documentElement.dataset.sameDocument),
    'the marked document is still open',
  ).toBe('yes');

/** The form that succeeded opened its next page as a new document (D-08-21). */
const expectNewDocument = async (page: Page) =>
  expect
    .soft(
      await page.evaluate(() => document.documentElement.dataset.sameDocument),
      'the form opened a new document',
    )
    .toBeUndefined();

/** Counted once, without a retry: a line that has already ended must not pass. */
async function expectNoLine(page: Page) {
  // The line is set in an effect of the values just shown.
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
  expect(await line(page).count()).toBe(0);
}

test('A signs in again after the session ended: current values, no line (US-08-13-web AC-1)', async ({
  page,
}) => {
  const password = `${crypto.randomUUID()}Aa1!`;
  const email = await endSessionAfterSave(page, password);

  await signInHere(page, email, password, () => expectSameDocument(page));
  await expectNewDocument(page);

  await expect(tracked(page)).toHaveText(HOUR.en);
  await expectNoLine(page);
});

test('another user registers after the session ended: no line (US-08-13-web AC-1)', async ({
  page,
}) => {
  await endSessionAfterSave(page);
  await page.getByRole('link', { name: en.auth.signIn.createAccount, exact: true }).click();

  await registerHere(page, undefined, () => expectSameDocument(page));
  await expectNewDocument(page);
  await page.getByRole('link', { name: en.auth.welcome.skip, exact: true }).click();

  await expect(summary(page)).toBeVisible();
  await expect(tracked(page)).not.toHaveText(HOUR.en);
  await expectNoLine(page);
});

/** The answer to the client navigation to the Dashboard: not a document, not a prefetch. */
const isDashboardNavigation = (request: Request) => {
  const headers = request.headers();
  return (
    'rsc' in headers &&
    !('next-router-prefetch' in headers) &&
    !('next-router-segment-prefetch' in headers)
  );
};

test('a Delete that ends before the Dashboard is first shown: new time and the line (US-08-13-web AC-2)', async ({
  page,
}) => {
  await signUp(page);
  const data = await dashboardData(page, { hasTime: true });
  const { today } = await bffCall(page, 'GET', '/api/weeks/today', 200);
  await bffCall(page, 'POST', '/api/contributions', 201, {
    goalId: data.goalId,
    date: today,
    durationMinutes: 30,
    requestId: crypto.randomUUID(),
  });
  await page.goto('/en/dashboard');
  await expect(tracked(page)).toHaveText('2 h');
  await markDocument(page);

  const deletion = Promise.withResolvers<void>();
  await page.route('**/api/contributions/**', async (route) => {
    if (route.request().method() === 'DELETE') await deletion.promise;
    await route.continue();
  });
  await nav(page, en, en.appShell.nav.projects).click();
  // A second press before the page is shown would leave no history entry for Back.
  await expect(page).toHaveURL(/\/en\/projects$/);
  await nav(page, en, en.appShell.nav.contributions).click();
  await page.getByRole('button', { name: /^Delete: 30 min,/ }).click();
  const deleteSent = page.waitForRequest((request) => request.method() === 'DELETE');
  await page
    .getByRole('dialog')
    .getByRole('button', { name: en.contributions.delete.confirm, exact: true })
    .click();
  await deleteSent;
  await page.goBack();
  await expect(page).toHaveURL(/\/en\/projects$/);

  const read = Promise.withResolvers<void>();
  const answer = Promise.withResolvers<void>();
  let isHeld = false;
  await page.route(
    (url) => url.pathname === '/en/dashboard',
    async (route) => {
      if (isHeld || !isDashboardNavigation(route.request())) return route.continue();
      isHeld = true;
      const response = await route.fetch();
      read.resolve();
      await answer.promise;
      await route.fulfill({ response });
    },
  );
  await toDashboard(page);
  await read.promise;

  const deleted = page.waitForResponse((response) => response.request().method() === 'DELETE');
  deletion.resolve();
  await (await deleted).finished();
  // One more task, in which the mutation settles and reports the save.
  await page.evaluate(() => new Promise((done) => setTimeout(done)));
  const title = (name: string) => page.getByRole('heading', { level: 1, name, exact: true });
  await expect(title(en.appShell.nav.projects)).toBeVisible();
  expect(await title(en.dashboard.heading).isVisible(), 'the Dashboard is not shown yet').toBe(
    false,
  );
  answer.resolve();

  await expect(tracked(page)).toHaveText('1 h 30 min');
  await expect(line(page)).toContainText(en.dashboard.updated.text);
  await expectSameDocument(page);
});
