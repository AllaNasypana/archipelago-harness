import { expect, test, type Page } from '@playwright/test';

import en from '../src/features/i18n/messages/en.json';
import uk from '../src/features/i18n/messages/uk.json';
import { dashboardData } from './dashboard-data';
import { signUp } from './sign-up';

const bannerTitles = { en: en.auth.unverifiedBanner.title, uk: uk.auth.unverifiedBanner.title };

const messages = { en, uk };

test.use({ viewport: { width: 320, height: 640 } });

async function expectNoHorizontalScroll(page: Page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));

  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
}

for (const locale of ['en', 'uk'] as const) {
  test(`Dashboard has no horizontal scroll at 320 px (${locale}) (AC-4)`, async ({ page }) => {
    await signUp(page);
    await page.goto(`/${locale}/dashboard`);
    await expect(page.getByRole('region', { name: bannerTitles[locale] })).toBeVisible();
    await expectNoHorizontalScroll(page);
  });
}

for (const locale of ['en', 'uk'] as const) {
  const summaryName = messages[locale].dashboard.summary.label;

  for (const hasTime of [true, false]) {
    const state = hasTime ? 'a plan and time' : 'a plan and no time';

    test(`Dashboard with ${state} has no horizontal scroll at 320 px (${locale}) (AC-2, AC-3)`, async ({
      page,
    }) => {
      await signUp(page);
      await dashboardData(page, { hasTime });
      const periods = hasTime ? ['current', 'previous'] : ['current'];

      for (const period of periods) {
        await page.goto(`/${locale}/dashboard?period=${period}`);
        await expect(page.getByRole('region', { name: summaryName })).toBeVisible();
        await expectNoHorizontalScroll(page);
      }
    });
  }

  // Without JavaScript the streamed content is never put in place: the skeletons stay.
  test(`Dashboard loading has no horizontal scroll at 320 px (${locale}) (AC-5)`, async ({
    page,
    context,
    browser,
    baseURL,
  }) => {
    await signUp(page);
    const still = await browser.newContext({
      javaScriptEnabled: false,
      ignoreHTTPSErrors: true,
      viewport: { width: 320, height: 640 },
      baseURL,
    });
    try {
      await still.addCookies(await context.cookies());
      const loading = await still.newPage();
      await loading.goto(`/${locale}/dashboard`);
      await expect(
        loading.getByRole('status').filter({ hasText: messages[locale].common.loading }),
      ).toBeVisible();
      await expectNoHorizontalScroll(loading);
    } finally {
      await still.close();
    }
  });
}
