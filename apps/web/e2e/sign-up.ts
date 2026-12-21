import { expect, type Page } from '@playwright/test';

import en from '../src/features/i18n/messages/en.json';

const t = en.auth.register;
const RULE_COUNT = 5;

/** The full name the form is filled with: the accessible name of the profile menu trigger. */
export const SIGN_UP_FULL_NAME = 'Browser Check';

export async function signUp(page: Page): Promise<void> {
  const password = `${crypto.randomUUID()}Aa1!`;
  await page.goto('/en/register');
  const checklist = page.getByRole('list', { name: t.checklistLabel });
  // The checklist updates only after hydration; an earlier submit would put the password in the URL.
  await expect(async () => {
    await page.getByRole('textbox', { name: t.password, exact: true }).fill(password);
    await expect(checklist.getByText(t.ruleMet, { exact: true })).toHaveCount(RULE_COUNT, {
      timeout: 1_000,
    });
  }).toPass();
  await page.getByRole('textbox', { name: t.confirmPassword, exact: true }).fill(password);
  await page.getByRole('textbox', { name: t.fullName, exact: true }).fill(SIGN_UP_FULL_NAME);
  await page
    .getByRole('textbox', { name: t.email, exact: true })
    .fill(`browser-check-${crypto.randomUUID()}@example.test`);
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: t.submit }).click();
  await page.waitForURL('**/en/welcome');
}
