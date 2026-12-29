import { expect, test } from '@playwright/test';

import { signUp } from './sign-up';

test('signs a new user up through the registration page (AC-2)', async ({ page }) => {
  await signUp(page);

  await expect(page).toHaveURL(/\/en\/welcome$/);
});
