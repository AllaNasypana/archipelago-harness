import { readFile } from 'node:fs/promises';

import { expect, test, type Page, type Route } from '@playwright/test';

import { signUp } from './sign-up';

// Forced failures of `signUp`. The register call is stubbed or never sent: no user is created.

const REGISTER_PATH = '/api/auth/register';
const REGISTER_ROUTE = `**${REGISTER_PATH}`;
// Raw or form-encoded, as a URL holds it after a native submit.
const PASSWORD = /[0-9a-f]{12}Aa1(?:!|%21)/;
// Built from parts: the error context quotes this file, so the literal must not be in it.
const SESSION_COOKIE_NAME = ['__Host', 'session'].join('-');
const MARKER = 'MARKER-never-reported';
const ANSWER_DELAY_MS = 1_500;

test.beforeEach(({ page }) => {
  page.setDefaultTimeout(10_000);
});

function countRegisterRequests(page: Page): () => number {
  let count = 0;
  page.on('request', (request) => {
    if (request.method() === 'POST' && new URL(request.url()).pathname === REGISTER_PATH)
      count += 1;
  });
  return () => count;
}

/** Runs `signUp`, which must reject, and hides a password before any matcher can print it. */
async function signUpFailure(page: Page) {
  const thrown: unknown = await signUp(page).then(
    () => null,
    (error: unknown) => error,
  );
  if (!(thrown instanceof Error)) throw new Error('signUp did not reject with an Error');
  const text = `${thrown.message}\n${thrown.stack}`;
  return {
    message: thrown.message.replace(new RegExp(PASSWORD, 'g'), '<LEAKED PASSWORD>'),
    hasPassword: PASSWORD.test(text),
    hasMarker: text.includes(MARKER),
    hasFillLine: text.includes('fill("'),
    ownProperties: Object.getOwnPropertyNames(thrown).sort(),
  };
}

function refuse(route: Route) {
  return route.fulfill({ status: 429, json: { code: 'rate_limited' } });
}

const refusals = [
  {
    name: 'a code',
    answer: {
      status: 429,
      headers: { 'x-marker': MARKER },
      json: { code: 'rate_limited', fieldErrors: { email: [MARKER] }, detail: MARKER },
    },
    reported: 'sign-up: register answered 429 rate_limited after',
  },
  {
    name: 'no code',
    answer: { status: 500, contentType: 'text/plain', body: MARKER },
    reported: 'sign-up: register answered 500 no code after',
  },
];

for (const { name, answer, reported } of refusals) {
  test(`names a refused submit that has ${name}, and nothing else of the answer (AC-3)`, async ({
    page,
  }) => {
    const requestCount = countRegisterRequests(page);
    await page.route(REGISTER_ROUTE, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, ANSWER_DELAY_MS));
      await route.fulfill(answer);
    });

    const failure = await signUpFailure(page);

    expect(requestCount(), 'one register request').toBe(1);
    expect(failure.message).toContain(reported);
    const milliseconds = Number(/ after (\d+) ms/.exec(failure.message)?.[1]);
    expect(milliseconds).toBeGreaterThanOrEqual(ANSWER_DELAY_MS);
    expect(failure.hasMarker, 'the error holds a part of the answer').toBe(false);
  });
}

test('reports a register request that got no HTTP answer (AC-1)', async ({ page }) => {
  const requestCount = countRegisterRequests(page);
  await page.route(REGISTER_ROUTE, (route) => route.abort());

  const failure = await signUpFailure(page);

  expect(requestCount(), 'one register request').toBe(1);
  expect(failure.message).toMatch(/^sign-up: request failed \(.+\) after \d+ ms/);
});

test('reports a register request that stays unanswered (AC-1)', async ({ page }) => {
  const requestCount = countRegisterRequests(page);
  await page.route(REGISTER_ROUTE, () => {});

  const failure = await signUpFailure(page);

  expect(requestCount(), 'one register request').toBe(1);
  expect(failure.message).toContain('sign-up: request pending');
});

test('names the refused field when the form sends no request (AC-1)', async ({ page }) => {
  const requestCount = countRegisterRequests(page);
  await page.route(REGISTER_ROUTE, refuse);
  // Empties Full name when the pointer goes down on the submit button, after the helper typed it.
  await page.addInitScript(() => {
    document.addEventListener(
      'pointerdown',
      ({ target }) => {
        if (!(target instanceof Element) || !target.closest('button[type=submit]')) return;
        const input = document.querySelector('input[name=fullName]');
        const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
        if (!input || !setValue) return;
        setValue.call(input, '');
        input.dispatchEvent(new Event('input', { bubbles: true }));
      },
      true,
    );
  });

  const failure = await signUpFailure(page);

  await expect(page.locator('input[name=fullName]')).toHaveAttribute('aria-invalid', 'true');
  expect(requestCount(), 'no register request').toBe(0);
  expect(failure.message).toContain('sign-up: no request sent; invalid fields: fullName');
});

/** Lays `#test-cover` over one control as soon as the email is typed. */
async function coverControl(page: Page, selector: string) {
  await page.addInitScript((controlSelector) => {
    document.addEventListener(
      'input',
      ({ target }) => {
        if (!(target instanceof HTMLInputElement) || target.name !== 'email') return;
        const control = document.querySelector<HTMLElement>(controlSelector);
        const parent = control?.parentElement;
        if (!control || !parent || document.getElementById('test-cover')) return;
        parent.style.position = 'relative';
        const cover = document.createElement('div');
        cover.id = 'test-cover';
        Object.assign(cover.style, {
          position: 'absolute',
          left: `${control.offsetLeft}px`,
          top: `${control.offsetTop}px`,
          width: `${control.offsetWidth}px`,
          height: `${control.offsetHeight}px`,
          zIndex: '50',
        });
        parent.appendChild(cover);
      },
      true,
    );
  }, selector);
}

const coveredControls = [
  { name: 'checkbox', selector: 'input[type=checkbox]', isTicked: false },
  { name: 'submit button', selector: 'button[type=submit]', isTicked: true },
];

for (const { name, selector, isTicked } of coveredControls) {
  test(`gives the click facts when the ${name} is covered (AC-1)`, async ({ page }) => {
    const requestCount = countRegisterRequests(page);
    await page.route(REGISTER_ROUTE, refuse);
    await coverControl(page, selector);

    const failure = await signUpFailure(page);

    await expect(page.locator('#test-cover')).toBeAttached();
    await expect(page.getByRole('checkbox')).toBeChecked({ checked: isTicked });
    expect(requestCount(), 'no register request').toBe(0);
    expect(failure.message).toMatch(/^topmost: div#test-cover$/m);
    expect(failure.message).toMatch(/^control box: x=-?[\d.]+ y=-?[\d.]+ w=[\d.]+ h=[\d.]+$/m);
    expect(failure.message).toMatch(/^viewport: \d+x\d+; scroll: -?[\d.]+,-?[\d.]+$/m);
    expect(failure.message).toMatch(/^pointer check: landed [\d.]+,[\d.]+$/m);
  });
}

/** Makes the confirm field read-only as soon as the password is typed, so its fill fails. */
async function blockConfirmFill(page: Page) {
  await page.addInitScript(() => {
    document.addEventListener(
      'input',
      ({ target }) => {
        if (!(target instanceof HTMLInputElement) || target.name !== 'password') return;
        const confirm = document.querySelector<HTMLInputElement>(
          'input[name=passwordConfirmation]',
        );
        if (confirm) confirm.readOnly = true;
      },
      true,
    );
  });
}

const passwordFailures = [
  {
    name: 'a refused submit',
    force: async (page: Page) => {
      await page.route(REGISTER_ROUTE, refuse);
    },
    isReached: async (page: Page, requestCount: number) => requestCount === 1,
    expectedFailure: ['429', 'rate_limited'],
    hasFillLine: false,
  },
  {
    name: 'a failed password fill',
    force: blockConfirmFill,
    isReached: (page: Page) =>
      page.locator('input[name=passwordConfirmation][readonly]').isVisible(),
    expectedFailure: ['fill('],
    hasFillLine: true,
  },
];

for (const { name, force, isReached, expectedFailure, hasFillLine } of passwordFailures) {
  test(`throws an error without the password after ${name} (AC-4)`, async ({ page }) => {
    const requestCount = countRegisterRequests(page);
    await force(page);

    const failure = await signUpFailure(page);

    expect(await isReached(page, requestCount()), 'the forced state was reached').toBe(true);
    expect.soft(failure.hasPassword, 'the message or stack holds the password').toBe(false);
    expect.soft(failure.ownProperties).toEqual(['message', 'stack']);
    // The call log of the failed fill stays, with the value replaced.
    expect.soft(failure.hasFillLine, 'the call log line of the fill').toBe(hasFillLine);
  });

  // The pair: a test that fails inside `signUp`, then one that reads the file that failure left.
  test.describe(`the files of a test that failed after ${name}`, () => {
    test.describe.configure({ mode: 'serial' });
    let errorContextPath = '';
    let wasReached = false;

    test(`fails inside signUp after ${name} (AC-4)`, async ({ page }, testInfo) => {
      test.fail();
      errorContextPath = testInfo.outputPath('error-context.md');
      const requestCount = countRegisterRequests(page);
      await force(page);
      try {
        await signUp(page);
      } finally {
        wasReached = await isReached(page, requestCount());
      }
    });

    test(`writes no password or session identifier after ${name} (AC-4)`, async () => {
      const file = await readFile(errorContextPath, 'utf8');
      // Booleans only: a matcher on the text would print what it found.
      const details = file.split('\n# Error details\n')[1]?.split(/\n# (?:Page|Test) /)[0] ?? '';

      expect(wasReached, 'the forced state was reached').toBe(true);
      for (const part of expectedFailure) {
        expect.soft(details.includes(part), `Error details names ${part}`).toBe(true);
      }
      expect.soft(PASSWORD.test(file), 'the file holds the password').toBe(false);
      expect.soft(file.includes(SESSION_COOKIE_NAME), 'the file holds the cookie name').toBe(false);
    });
  });
}
