import { expect, test, type Page } from '@playwright/test';

import en from '../src/features/i18n/messages/en.json';
import uk from '../src/features/i18n/messages/uk.json';
import { ANSWERS_ROUTE, raiseConflict } from './answers-conflict';
import { bffCall } from './dashboard-data';
import { lastWeek, moveBackWeeks, pastWeekData } from './past-weeks';
import { SIGN_UP_FULL_NAME, signIn, signUp } from './sign-up';

const t = en.reflections.week.answers;

const field = (page: Page, name = t.wentWell) => page.getByRole('textbox', { name, exact: true });
const retry = (page: Page) => page.getByRole('button', { name: t.retry });
const heading = (page: Page) => page.getByRole('heading', { name: t.title });

/** A new account whose last week waits for its reflection, left open on that week. */
async function openPastWeek(page: Page, password?: string) {
  const email = await signUp(page, password);
  const { weekStart } = await lastWeek(page);
  await page.goto('about:blank');
  await moveBackWeeks(email, 1);
  const path = `/en/reflection?week=${weekStart}`;
  await page.goto(path);
  await expect(field(page)).toBeEditable();
  return { email, path, weekStart };
}

/** Waits until the server holds the text. */
async function expectStored(page: Page, weekStart: string, text: string) {
  const path = `/api/reflections/weeks/${weekStart}/answers`;
  await expect.poll(async () => (await bffCall(page, 'GET', path, 200)).wentWell).toBe(text);
}

test('cuts an entry in the middle of an almost full field and keeps its end (AC-1)', async ({
  page,
}) => {
  await openPastWeek(page);
  const box = field(page);
  await box.fill(`${'a'.repeat(1990)}END`);
  await box.evaluate((element: HTMLTextAreaElement) => element.setSelectionRange(10, 10));

  await page.keyboard.insertText('0123456789');

  await expect(box).toHaveValue(`${'a'.repeat(10)}0123456${'a'.repeat(1980)}END`);
  await expect(page.getByText(t.limitReached)).toBeVisible();
});

test('keeps the text and the caret typed during a page re-read (AC-5)', async ({ page }) => {
  await openPastWeek(page);
  const box = field(page);
  await box.fill('first words');
  await box.blur();
  await expect(page.getByText(t.saved, { exact: true })).toBeVisible();
  const held = Promise.withResolvers<void>();
  const asked = Promise.withResolvers<void>();
  await page.route(ANSWERS_ROUTE, async (route) => {
    if (route.request().method() === 'GET') {
      asked.resolve();
      await held.promise;
    }
    await route.continue();
  });
  await box.focus();
  await box.evaluate((element: HTMLTextAreaElement) => element.setSelectionRange(5, 5));

  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await asked.promise;
  await page.keyboard.type(' new');
  const answered = page.waitForResponse((response) => response.url().endsWith('/answers'));
  held.resolve();
  await answered;

  await expect(box).toHaveValue('first new words');
  await expect(box).toBeFocused();
  expect(await box.evaluate((element: HTMLTextAreaElement) => element.selectionStart)).toBe(9);
});

test('sends the text on a link, Back and the language, with no dialog (AC-6, AC-4)', async ({
  page,
}) => {
  const dialogs: string[] = [];
  page.on('dialog', (dialog) => {
    dialogs.push(dialog.type());
    void dialog.accept();
  });
  const { path } = await openPastWeek(page);
  const nav = page.getByRole('navigation', { name: en.appShell.nav.label });
  const weekLink = page.getByRole('table', { name: en.reflections.overview.heading });

  await nav.getByRole('link', { name: en.appShell.nav.reflection }).click();
  await weekLink.getByRole('link').click();
  await field(page).fill('by a link');
  await nav.getByRole('link', { name: en.appShell.nav.dashboard }).click();
  await expect(page).toHaveURL(/\/en\/dashboard$/);
  await nav.getByRole('link', { name: en.appShell.nav.reflection }).click();
  await weekLink.getByRole('link').click();
  await expect(field(page)).toHaveValue('by a link');

  await field(page).fill('by Back');
  await page.goBack();
  await expect(page).toHaveURL(/\/en\/reflection$/);
  await weekLink.getByRole('link').click();
  await expect(field(page)).toHaveValue('by Back');

  await field(page).fill('by the language');
  await page.getByRole('button', { name: en.localeToggle.uk, exact: true }).click();
  await expect(page).toHaveURL(path.replace('/en/', '/uk/'));
  await expect(field(page, uk.reflections.week.answers.wentWell)).toHaveValue('by the language');
  expect(dialogs).toEqual([]);
});

test('sends the text on a full navigation and on Log out (AC-6)', async ({ page }) => {
  const password = `${crypto.randomUUID()}Aa1!`;
  const dialogs: string[] = [];
  page.on('dialog', (dialog) => {
    dialogs.push(dialog.type());
    void dialog.accept();
  });
  const { email, path, weekStart } = await openPastWeek(page, password);

  await field(page).fill('by a full navigation');
  await page.goto('/en/dashboard');
  await expectStored(page, weekStart, 'by a full navigation');

  await page.goto(path);
  await expect(field(page)).toHaveValue('by a full navigation');
  await field(page).fill('by Log out');
  await page.getByRole('button', { name: SIGN_UP_FULL_NAME }).click();
  await page.getByRole('menuitem', { name: en.appShell.logOut }).click();
  await expect(page).toHaveURL(/\/en\/login\?signed-out=1$/);

  await signIn(page, email, password);
  await expectStored(page, weekStart, 'by Log out');
  await page.goto(path);
  await expect(field(page)).toHaveValue('by Log out');
  expect(dialogs).toEqual([]);
});

test('is reached and retried with the keyboard, and Enter adds a line (NFR-005)', async ({
  page,
  browserName,
}) => {
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
  const email = await signUp(page);
  const data = await pastWeekData(page, email, { hasTime: true });
  await page.goto(`/en/reflection?week=${data.weekStart}`);
  const before = page
    .getByRole('region', { name: en.reflections.week.goalProgress.title })
    .getByRole('link', { name: data.goal });
  const fields = [t.wentWell, t.didNotGoAsPlanned, t.willChangeNextWeek].map((name) =>
    field(page, name),
  );
  await expect(fields[0]!).toBeEditable();

  await before.focus();
  for (const next of fields) {
    await page.keyboard.press(tab);
    await expect(next).toBeFocused();
  }
  await fields[0]!.focus();
  await page.keyboard.type('one');
  await page.keyboard.press('Enter');
  await page.keyboard.type('two');
  await expect(fields[0]!).toHaveValue('one\ntwo');

  await expect(page.getByText(t.saved, { exact: true })).toBeVisible();
  await page.route(ANSWERS_ROUTE, (route) =>
    route.fulfill({ status: 500, json: { code: 'unexpected' } }),
  );
  await page.keyboard.type('!');
  await expect(retry(page)).toBeVisible();
  await before.focus();
  for (const next of [retry(page), ...fields]) {
    await page.keyboard.press(tab);
    await expect(next).toBeFocused();
  }

  await page.unroute(ANSWERS_ROUTE);
  await retry(page).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText(t.saved, { exact: true })).toBeVisible();
  await expect(heading(page)).toBeFocused();
});

test('loads the latest answers with the keyboard after a conflict (US-08-07-web NFR-005)', async ({
  page,
  browserName,
}) => {
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
  const email = await signUp(page);
  const data = await pastWeekData(page, email, { hasTime: true });
  await page.goto(`/en/reflection?week=${data.weekStart}`);
  const before = page
    .getByRole('region', { name: en.reflections.week.goalProgress.title })
    .getByRole('link', { name: data.goal });
  const load = page.getByRole('button', { name: t.conflict.load });
  const fields = [t.wentWell, t.didNotGoAsPlanned, t.willChangeNextWeek].map((name) =>
    field(page, name),
  );
  await expect(fields[0]!).toBeEditable();
  await raiseConflict(page, data.weekStart, fields[0]!, 'typed here');
  await expect(load).toBeVisible();

  await before.focus();
  for (const next of [load, ...fields]) {
    await page.keyboard.press(tab);
    await expect(next).toBeFocused();
  }
  await load.focus();
  await page.keyboard.press('Enter');

  await expect(heading(page)).toBeFocused();
  await expect(fields[0]!).toHaveValue('changed elsewhere');
  await page.keyboard.press(tab);
  await expect(fields[0]!).toBeFocused();
  await page.keyboard.type('!');
  await expect(page.getByText(t.saved, { exact: true })).toBeVisible();
});

test('lets the text of a read-only field be copied in a conflict (US-08-07-web AC-1)', async ({
  page,
}) => {
  const { weekStart } = await openPastWeek(page);
  const box = field(page);
  const load = page.getByRole('button', { name: t.conflict.load });
  // Unique per run: parallel browsers may share a clipboard, and stale content must not pass.
  const typed = `typed here ${crypto.randomUUID()}`;
  await raiseConflict(page, weekStart, box, typed);
  await expect(load).toBeVisible();
  await expect(box).not.toBeEditable();
  await expect(box).toHaveValue(typed);
  await page.evaluate(() => {
    const target = document.createElement('textarea');
    target.setAttribute('aria-label', 'Paste target');
    document.body.append(target);
  });
  const target = page.getByRole('textbox', { name: 'Paste target' });

  await box.focus();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.press('ControlOrMeta+C');
  await target.focus();
  await page.keyboard.press('ControlOrMeta+V');

  await expect(target).toHaveValue(typed);
  await expect(box).toHaveValue(typed);
});
