import { errors, expect, type Locator, type Page, type Request } from '@playwright/test';

import en from '../src/features/i18n/messages/en.json';

const t = en.auth.register;
const RULE_COUNT = 5;
const REGISTER_PATH = '/api/auth/register';
/** The limit of one step, so a stuck step is named while the page can still be read. */
const STEP_LIMIT_MS = 10_000;
const READING_LIMIT_MS = 1_000;
const POINTER = { x: 10, y: 10 };

/** The full name the form is filled with: the accessible name of the profile menu trigger. */
export const SIGN_UP_FULL_NAME = 'Browser Check';

/**
 * Returns the email it typed: the move-back command takes it. A check that signs in again passes
 * the password; it is kept out of failure output.
 */
export async function signUp(page: Page, password = newPassword()): Promise<string> {
  return registerOn(page, password, () => page.goto('/en/register'));
}

/** The same on a Register page that is already open. `beforeSubmit` runs after the last field. */
export async function registerHere(
  page: Page,
  password = newPassword(),
  beforeSubmit?: () => Promise<void>,
): Promise<string> {
  return registerOn(page, password, async () => {}, beforeSubmit);
}

const newPassword = () => `${crypto.randomUUID()}Aa1!`;

async function registerOn(
  page: Page,
  password: string,
  open: () => Promise<unknown>,
  beforeSubmit?: () => Promise<void>,
): Promise<string> {
  const email = `browser-check-${crypto.randomUUID()}@example.test`;
  // The page snapshot of a failed test holds the value of a password field. Playwright takes it
  // after the test function ended, so this is removed only when the sign-up succeeded.
  process.env.PLAYWRIGHT_NO_COPY_PROMPT = '1';
  try {
    await open();
    const checklist = page.getByRole('list', { name: t.checklistLabel });
    // The checklist updates only after hydration; an earlier submit would put the password in
    // the URL.
    await expect(async () => {
      await page.getByRole('textbox', { name: t.password, exact: true }).fill(password);
      await expect(checklist.getByText(t.ruleMet, { exact: true })).toHaveCount(RULE_COUNT, {
        timeout: 1_000,
      });
    }).toPass();
    await page
      .getByRole('textbox', { name: t.confirmPassword, exact: true })
      .fill(password, { timeout: STEP_LIMIT_MS });
    await page
      .getByRole('textbox', { name: t.fullName, exact: true })
      .fill(SIGN_UP_FULL_NAME, { timeout: STEP_LIMIT_MS });
    await page
      .getByRole('textbox', { name: t.email, exact: true })
      .fill(email, { timeout: STEP_LIMIT_MS });
    const consent = page.getByRole('checkbox');
    await clickWithFacts(page, consent, () => consent.check({ timeout: STEP_LIMIT_MS }));
    await beforeSubmit?.();
    await submitRegistration(page);
    await page.waitForURL('**/en/welcome');
  } catch (error) {
    throw redacted(error, password);
  }
  delete process.env.PLAYWRIGHT_NO_COPY_PROMPT;
  return email;
}

/** Signs in from the Sign In page, with the password kept out of failure output as above. */
export async function signIn(page: Page, email: string, password: string): Promise<void> {
  await signInOn(page, email, password, async () => {
    await page.goto('/en/login');
    await page.waitForLoadState('networkidle');
  });
}

/** The same on a Sign In page that is already open. `beforeSubmit` runs after the last field. */
export async function signInHere(
  page: Page,
  email: string,
  password: string,
  beforeSubmit?: () => Promise<void>,
): Promise<void> {
  await signInOn(page, email, password, async () => {}, beforeSubmit);
}

async function signInOn(
  page: Page,
  email: string,
  password: string,
  open: () => Promise<unknown>,
  beforeSubmit?: () => Promise<void>,
): Promise<void> {
  const text = en.auth.signIn;
  process.env.PLAYWRIGHT_NO_COPY_PROMPT = '1';
  try {
    await open();
    await page.getByRole('textbox', { name: text.email, exact: true }).fill(email);
    await page.getByRole('textbox', { name: text.password, exact: true }).fill(password);
    await beforeSubmit?.();
    await page.getByRole('button', { name: text.submit, exact: true }).click();
    await page.waitForURL((url) => !url.pathname.endsWith('/login'));
  } catch (error) {
    throw redacted(error, password);
  }
  delete process.env.PLAYWRIGHT_NO_COPY_PROMPT;
}

/** Submits once and returns on `204`; every other outcome throws and says what happened. */
async function submitRegistration(page: Page): Promise<void> {
  const isRegister = (request: Request) =>
    request.method() === 'POST' && new URL(request.url()).pathname === REGISTER_PATH;
  let clickedAt = 0;
  let isSent = false;

  // Each watcher gets a handler at once: a failed click must leave no unhandled rejection.
  page.waitForRequest(isRegister).then(
    () => (isSent = true),
    () => {},
  );
  const answered = page
    .waitForResponse((response) => isRegister(response.request()))
    .then((response) => ({ response, milliseconds: Date.now() - clickedAt }));
  const failed = page
    .waitForEvent('requestfailed', isRegister)
    .then((request) => ({ request, milliseconds: Date.now() - clickedAt }));
  answered.catch(() => {});
  failed.catch(() => {});

  const submit = page.getByRole('button', { name: t.submit });
  clickedAt = Date.now();
  await clickWithFacts(page, submit, () => submit.click({ timeout: STEP_LIMIT_MS }));

  try {
    await expect.poll(() => isSent, { timeout: STEP_LIMIT_MS }).toBe(true);
  } catch {
    const fields = await page
      .locator('[aria-invalid="true"]')
      .evaluateAll((elements) => elements.map((element) => element.getAttribute('name')));
    throw new Error(
      `sign-up: no request sent; invalid fields: ${fields.filter(Boolean).join(', ') || 'none'}`,
    );
  }

  const outcome = await Promise.race([answered, failed]).catch((error: Error) => {
    throw new Error(`sign-up: request pending\n${error.message}`);
  });
  if ('request' in outcome) {
    const reason = outcome.request.failure()?.errorText;
    throw new Error(`sign-up: request failed (${reason}) after ${outcome.milliseconds} ms`);
  }
  const status = outcome.response.status();
  if (status === 204) return;

  // Only the code is taken from the answer: the rest may repeat what was typed.
  const body: unknown = await outcome.response.json().catch(() => null);
  const code =
    typeof body === 'object' && body && 'code' in body && typeof body.code === 'string'
      ? body.code
      : 'no code';
  throw new Error(`sign-up: register answered ${status} ${code} after ${outcome.milliseconds} ms`);
}

/** Runs one click; when it reaches its limit, adds what the page showed at the control. */
async function clickWithFacts(page: Page, control: Locator, act: () => Promise<void>) {
  try {
    await act();
  } catch (error) {
    if (!(error instanceof errors.TimeoutError)) throw error;
    throw new Error(`${error.message}\n${await clickFacts(page, control)}`);
  }
}

async function clickFacts(page: Page, control: Locator): Promise<string> {
  const box = await reading('control box', async () => {
    const found = await control.boundingBox({ timeout: READING_LIMIT_MS });
    return found
      ? `control box: x=${found.x} y=${found.y} w=${found.width} h=${found.height}`
      : 'control box: unavailable';
  });
  const viewport = await reading('viewport', () =>
    page.evaluate(() => `viewport: ${innerWidth}x${innerHeight}; scroll: ${scrollX},${scrollY}`),
  );
  const topmost = await reading('topmost', () =>
    control.evaluate(
      (element) => {
        const { x, y, width, height } = element.getBoundingClientRect();
        const top = document.elementFromPoint(x + width / 2, y + height / 2);
        if (!top) return 'topmost: none';
        if (element.contains(top)) return 'topmost: the control';
        const id = top.id ? `#${top.id}` : '';
        const classes = [...top.classList].map((name) => `.${name}`).join('');
        return `topmost: ${top.tagName.toLowerCase()}${id}${classes}`;
      },
      undefined,
      { timeout: READING_LIMIT_MS },
    ),
  );
  const pointer = await reading('pointer check', () => checkPointer(page));
  return [box, viewport, topmost, pointer].join('\n');
}

/** Moves the pointer once, pressing nothing, and tells where the page received it. */
async function checkPointer(page: Page): Promise<string> {
  await page.evaluate(() => {
    window.addEventListener(
      'mousemove',
      ({ clientX, clientY }) => {
        document.documentElement.dataset.pointerCheck = `${clientX},${clientY}`;
      },
      { capture: true, once: true },
    );
  });
  await page.mouse.move(POINTER.x, POINTER.y);
  const position = await page.evaluate(() => document.documentElement.dataset.pointerCheck);
  if (!position) return 'pointer check: not received';
  const [x, y] = position.split(',').map(Number);
  const hasLanded = Math.abs(x - POINTER.x) <= 1 && Math.abs(y - POINTER.y) <= 1;
  return `pointer check: ${hasLanded ? 'landed' : 'missed'} ${position}`;
}

/** A reading of the page that fails or hangs never replaces the error of the click. */
async function reading(name: string, read: () => Promise<string>): Promise<string> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(reject, READING_LIMIT_MS);
  });
  try {
    return await Promise.race([read(), limit]);
  } catch {
    return `${name}: unavailable`;
  } finally {
    clearTimeout(timer);
  }
}

/** A new error with the message and stack only: a Playwright error also carries page content. */
function redacted(error: unknown, password: string): Error {
  const { message, stack } = error instanceof Error ? error : new Error(String(error));
  // A native form submit puts the password in the URL form-encoded: `!` becomes `%21`.
  const encoded = new URLSearchParams({ p: password }).toString().slice(2);
  const hide = (text: string) =>
    text.replaceAll(password, '<password>').replaceAll(encoded, '<password>');
  const safe = new Error(hide(message));
  if (stack) safe.stack = hide(stack);
  return safe;
}
