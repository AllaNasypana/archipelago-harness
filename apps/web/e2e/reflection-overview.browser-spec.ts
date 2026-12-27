import { expect, test } from '@playwright/test';

import en from '../src/features/i18n/messages/en.json';
import { answerWeeks, failWeeks, moveBackWeeks, pastWeek, WEEKS_ROUTE } from './past-weeks';
import { signUp } from './sign-up';

const t = en.reflections.overview;
const loadMore = en.common.loadMore;

test('pages through a year of past weeks with the keyboard (AC-1, AC-7)', async ({
  page,
  browserName,
}) => {
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
  const email = await signUp(page);
  await page.goto('about:blank');
  await moveBackWeeks(email, 52);
  await page.goto('/en/dashboard');
  await page.getByRole('link', { name: en.appShell.nav.reflection, exact: true }).click();
  await expect(page).toHaveURL(/\/en\/reflection$/);

  const table = page.getByRole('table', { name: t.heading });
  const links = table.getByRole('link');
  const more = page.getByRole('button', { name: loadMore.label });
  await expect(links).toHaveCount(25);
  await expect(table.getByText(t.pending, { exact: true }).filter({ visible: true })).toHaveCount(
    25,
  );

  await links.first().focus();
  for (let index = 1; index < 25; index += 1) {
    await page.keyboard.press(tab);
    await expect(links.nth(index)).toBeFocused();
  }
  await page.keyboard.press(tab);
  await expect(more).toBeFocused();

  const held = Promise.withResolvers<void>();
  await page.route(WEEKS_ROUTE, async (route) => {
    await held.promise;
    await route.continue();
  });
  await page.keyboard.press('Enter');
  await expect(more).toHaveAttribute('aria-busy', 'true');
  await expect(more).toBeFocused();
  held.resolve();
  await expect(links).toHaveCount(50);
  await expect(more).toBeFocused();
  await page.unroute(WEEKS_ROUTE);

  await page.keyboard.press('Enter');
  await expect(links).toHaveCount(52);
  await expect(links.nth(50)).toBeFocused();
  await expect(more).toHaveCount(0);

  const href = await links.nth(50).getAttribute('href');
  expect(href).toMatch(/^\/en\/reflection\?week=\d{4}-\d{2}-\d{2}$/);
  const dates = await links.nth(50).innerText();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL((url) => url.pathname + url.search === href);
  await expect(page.getByRole('heading', { level: 1 })).toContainText(dates);
  await expect(
    page.getByRole('main').getByRole('link', { name: t.heading, exact: true }),
  ).toBeVisible();
  await expect(table).toHaveCount(0);
});

test('keeps the focus on Try again of a failed next page (AC-7)', async ({ page }) => {
  await signUp(page);
  await page.route(WEEKS_ROUTE, (route) =>
    route.request().url().includes('cursor=')
      ? failWeeks(route)
      : answerWeeks(route, [pastWeek(0), pastWeek(1)], 'C1'),
  );
  await page.goto('/en/reflection');

  const more = page.getByRole('button', { name: loadMore.label });
  await expect(more).toBeVisible();
  await more.focus();
  await page.keyboard.press('Enter');

  await expect(page.getByRole('button', { name: loadMore.retry })).toBeFocused();
  await expect(page.getByRole('table', { name: t.heading }).getByRole('link')).toHaveCount(2);
});

test('keeps the focus on Try again of a failed first page, then moves it to the title (AC-7)', async ({
  page,
}) => {
  await signUp(page);
  let answer = Promise.withResolvers<'fail' | 'rows'>();
  answer.resolve('fail');
  await page.route(WEEKS_ROUTE, async (route) => {
    if ((await answer.promise) === 'fail') await failWeeks(route);
    else await answerWeeks(route, [pastWeek(0)]);
  });
  await page.goto('/en/reflection');
  const retry = page.getByRole('button', { name: t.loadError.retry });
  await expect(page.getByRole('heading', { name: t.loadError.title })).toBeVisible();

  answer = Promise.withResolvers();
  await retry.focus();
  await page.keyboard.press('Enter');
  await expect(retry).toHaveAttribute('aria-busy', 'true');
  await expect(retry).toBeFocused();
  answer.resolve('fail');
  await expect(retry).not.toHaveAttribute('aria-busy');
  await expect(retry).toBeFocused();

  answer = Promise.withResolvers();
  await page.keyboard.press('Enter');
  answer.resolve('rows');
  await expect(page.getByRole('table', { name: t.heading }).getByRole('link')).toHaveCount(1);
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
});
