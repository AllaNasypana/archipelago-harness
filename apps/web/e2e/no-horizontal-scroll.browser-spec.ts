import { expect, test } from '@playwright/test';

import en from '../src/features/i18n/messages/en.json';
import uk from '../src/features/i18n/messages/uk.json';
import { signUp } from './sign-up';

const bannerTitles = { en: en.auth.unverifiedBanner.title, uk: uk.auth.unverifiedBanner.title };

test.use({ viewport: { width: 320, height: 640 } });

for (const locale of ['en', 'uk'] as const) {
  test(`Dashboard has no horizontal scroll at 320 px (${locale}) (AC-4)`, async ({ page }) => {
    await signUp(page);
    await page.goto(`/${locale}/dashboard`);
    await expect(page.getByRole('region', { name: bannerTitles[locale] })).toBeVisible();

    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));

    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
  });
}
