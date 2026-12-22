import { expect, test, type BrowserContext, type Page } from '@playwright/test';

import en from '../src/features/i18n/messages/en.json';
import { archivedContribution } from './archived-contribution';
import { SIGN_UP_FULL_NAME, signUp } from './sign-up';

const restriction = en.contributions.list.restriction;
const RECONNECT_WAIT_MS = 6_000;

/** What the page sent: loads of the main frame, writes, and soft refreshes of one page path. */
function recordRequests(page: Page, pagePath: string) {
  const navigations: string[] = [];
  const writes: string[] = [];
  const refreshes: string[] = [];
  page.on('request', (request) => {
    const { pathname } = new URL(request.url());
    const label = `${request.method()} ${pathname}`;
    if (request.isNavigationRequest() && request.frame() === page.mainFrame()) {
      navigations.push(label);
    } else if (request.method() !== 'GET') {
      // Dev-overlay requests follow a failed RSC fetch; they are not writes of the app.
      if (!pathname.startsWith('/__nextjs_')) writes.push(label);
    } else if (pathname === pagePath && 'rsc' in request.headers()) {
      refreshes.push(label);
    }
  });
  return {
    navigations,
    writes,
    refreshes,
    clear() {
      navigations.length = writes.length = refreshes.length = 0;
    },
  };
}

/** What returning from DevTools does: the browser is offline and the window gets a focus. */
async function goOfflineAndFocus(context: BrowserContext, page: Page) {
  await context.setOffline(true);
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
}

async function reconnect(context: BrowserContext, page: Page, requests: { clear(): void }) {
  await context.setOffline(false);
  requests.clear();
  await page.waitForTimeout(RECONNECT_WAIT_MS);
}

test.describe('offline', () => {
  test.setTimeout(60_000);

  for (const target of ['goal', 'project'] as const) {
    test(`Restore ${target} fails in place offline and nothing is sent after the connection returns (AC-1, AC-3, AC-4)`, async ({
      page,
      context,
    }) => {
      await signUp(page);
      const names = await archivedContribution(page, target);
      await page.goto('/en/contributions');
      const label =
        target === 'goal'
          ? restriction.restoreGoalLabel.replace('{goal}', names.goalName)
          : restriction.restoreProjectLabel.replace('{project}', names.projectName);
      const restore = page.getByRole('button', { name: label });
      await expect(restore).toBeVisible();
      const requests = recordRequests(page, '/en/contributions');

      await goOfflineAndFocus(context, page);
      await page.waitForTimeout(1_000);
      expect(requests.navigations).toEqual([]);
      await restore.click();

      await expect(page.getByText(en.errors.unexpected)).toBeVisible();
      await expect(restore).toBeEnabled();
      expect(requests.navigations).toEqual([]);

      await reconnect(context, page, requests);
      expect(requests.navigations).toEqual([]);
      expect(requests.writes).toEqual([]);
      expect(requests.refreshes).toHaveLength(1);
      await page.goto('/en/contributions');
      await expect(page.getByRole('button', { name: label })).toBeVisible();
    });
  }

  test('Log out fails in place offline, can be chosen again, and the session is kept (AC-2, AC-3, AC-4)', async ({
    page,
    context,
  }) => {
    await signUp(page);
    await page.goto('/en/dashboard');
    const profile = page.getByRole('button', { name: SIGN_UP_FULL_NAME });
    await expect(profile).toBeVisible();
    const requests = recordRequests(page, '/en/dashboard');
    const signOuts = () => requests.writes.filter((write) => write === 'POST /api/auth/sign-out');

    await goOfflineAndFocus(context, page);
    await page.waitForTimeout(1_000);
    expect(requests.navigations).toEqual([]);
    await profile.click();
    await page.getByRole('menuitem', { name: en.appShell.logOut }).click();

    await expect(page.getByText(en.errors.unexpected)).toBeVisible();
    expect(requests.navigations).toEqual([]);
    expect(signOuts()).toHaveLength(1);

    await profile.click();
    await page.getByRole('menuitem', { name: en.appShell.logOut }).click();
    await expect.poll(() => signOuts().length).toBe(2);
    expect(requests.navigations).toEqual([]);

    await reconnect(context, page, requests);
    expect(requests.navigations).toEqual([]);
    expect(requests.writes).toEqual([]);
    expect(requests.refreshes).toHaveLength(1);
    await page.goto('/en/dashboard');
    await expect(page).toHaveURL(/\/en\/dashboard$/);
  });

  test('re-reads once after a real reconnect with no other trigger (AC-6)', async ({
    page,
    context,
  }) => {
    await signUp(page);
    await page.goto('/en/dashboard');
    const requests = recordRequests(page, '/en/dashboard');

    await page.waitForTimeout(2_000);
    await context.setOffline(true);
    await page.waitForTimeout(1_000);
    await reconnect(context, page, requests);

    expect(requests.refreshes).toHaveLength(1);
    expect(requests.navigations).toEqual([]);
  });
});
