import type { Locator, Page, Route } from '@playwright/test';

import { bffCall } from './dashboard-data';

export const ANSWERS_ROUTE = '**/api/reflections/weeks/*/answers';

/**
 * Types `typed` into `box` and holds the save of it until other answers are stored, so that the
 * page meets a draft conflict. Stored only then: the revision poll would show them in place while
 * the page holds no unsaved text.
 */
export async function raiseConflict(page: Page, weekStart: string, box: Locator, typed: string) {
  const asked = Promise.withResolvers<void>();
  const stored = Promise.withResolvers<void>();
  const hold = async (route: Route) => {
    const request = route.request();
    if (request.method() === 'PUT' && request.postData()?.includes(typed)) {
      asked.resolve();
      await stored.promise;
    }
    await route.continue();
  };
  await page.route(ANSWERS_ROUTE, hold);
  await box.fill(typed);
  await asked.promise;
  const path = `/api/reflections/weeks/${weekStart}/answers`;
  const current = await bffCall(page, 'GET', path, 200);
  await bffCall(page, 'PUT', path, 200, { ...current, wentWell: 'changed elsewhere' });
  const refused = page.waitForResponse((response) => response.status() === 409);
  stored.resolve();
  await refused;
  await page.unroute(ANSWERS_ROUTE, hold);
}
