import { expect, test, type Locator, type Page } from '@playwright/test';

import en from '../src/features/i18n/messages/en.json';
import uk from '../src/features/i18n/messages/uk.json';
import { bffCall, type DashboardData } from './dashboard-data';
import { addTime, pastWeekData } from './past-weeks';
import { signUp } from './sign-up';

const messages = { en, uk };
/** The approved order of the Goal colours, from the bottom of a bar up; the last is Other goals. */
const COLORS = [
  'rgb(37, 125, 224)',
  'rgb(244, 114, 48)',
  'rgb(0, 184, 148)',
  'rgb(242, 166, 0)',
  'rgb(238, 127, 172)',
  'rgb(0, 138, 23)',
  'rgb(106, 76, 226)',
  'rgb(236, 70, 71)',
  'rgb(134, 142, 150)',
] as const;
const [FIRST, SECOND] = COLORS;
const LONG_NAME = 'W'.repeat(100);

type Time = [goal: number, weekday: number, minutes: number];

/** A past week with `goals` Goals and these Contributions, opened; Goal 0 is the planned one. */
async function openWeek(
  page: Page,
  { goals, times, locale = 'en' }: { goals: string[]; times: Time[]; locale?: 'en' | 'uk' },
) {
  const email = await signUp(page);
  const ids: string[] = [];
  const data = await pastWeekData(page, email, { hasTime: false }, async (made: DashboardData) => {
    ids.push(made.goalId);
    for (const name of goals) {
      const body = { name, projectId: made.projectId, priority: 'P1' };
      ids.push((await bffCall(page, 'POST', '/api/goals', 201, body)).id!);
    }
  });
  await page.goto('/en/dashboard');
  for (const [goal, weekday, minutes] of times) {
    await addTime(page, ids[goal]!, data.weekStart, weekday, minutes);
  }
  const path = `/${locale}/reflection?week=${data.weekStart}`;
  await page.goto(path);
  return { ...data, path };
}

const section = (page: Page, locale: 'en' | 'uk' = 'en') =>
  page.getByRole('region', { name: messages[locale].reflections.week.weeklyAttention.title });
const days = (page: Page, locale: 'en' | 'uk' = 'en') => section(page, locale).getByRole('button');
/** The visible card: Radix also renders a hidden copy of its text inside it. */
const card = (page: Page) => page.locator('[data-radix-popper-content-wrapper] > div');

/** The drawn segments as boxes, each with the index of the day button it stands under. */
async function segments(page: Page) {
  const buttons = await Promise.all((await days(page).all()).map((day) => day.boundingBox()));
  const rects = await section(page)
    .locator('svg rect')
    .evaluateAll((elements) =>
      elements.map((element) => {
        const { x, y, width, height } = element.getBoundingClientRect();
        return { x, y, width, height, fill: getComputedStyle(element).fill };
      }),
    );
  return rects
    .filter(({ fill, height }) => COLORS.some((color) => color === fill) && height > 0)
    .map((rect) => ({
      ...rect,
      day: buttons.findIndex(
        (box) => box && rect.x + rect.width / 2 >= box.x && rect.x < box.x + box.width,
      ),
    }))
    .sort((a, b) => a.day - b.day || b.y - a.y);
}

test('draws a segment per Goal and day, in proportion, the first at the bottom (AC-1)', async ({
  page,
}) => {
  await openWeek(page, {
    goals: ['Second goal'],
    times: [
      [0, 0, 240],
      [1, 0, 120],
      [0, 2, 60],
      [0, 4, 240],
      [1, 4, 1],
    ],
  });
  await expect(section(page)).toBeVisible();

  await expect.poll(async () => (await segments(page)).length).toBe(5);
  const drawn = await segments(page);
  expect(drawn.map(({ day, fill }) => [day, fill])).toEqual([
    [0, FIRST],
    [0, SECOND],
    [2, FIRST],
    [4, FIRST],
    [4, SECOND],
  ]);
  const [monFirst, monSecond, wednesday, friFirst, minute] = drawn;
  const tall = monFirst!.height;
  expect(Math.abs(monSecond!.height - (tall * 120) / 240)).toBeLessThanOrEqual(3);
  expect(Math.abs(wednesday!.height - (tall * 60) / 240)).toBeLessThanOrEqual(3);
  expect(Math.abs(friFirst!.height - tall)).toBeLessThanOrEqual(3);
  expect(wednesday!.height).toBeGreaterThan(10);
  const gap = monFirst!.y - (monSecond!.y + monSecond!.height);
  expect(gap).toBeGreaterThan(1);
  expect(gap).toBeLessThan(3);
  expect(minute!.height).toBeGreaterThanOrEqual(1.5);
});

/** Two Goals on Monday and one on Sunday, the last day, with bars well above the minimum. */
const openThreeBars = (page: Page) =>
  openWeek(page, {
    goals: ['Second goal'],
    times: [
      [0, 0, 120],
      [1, 0, 60],
      [0, 6, 60],
    ],
  });

/** The three segments are `width` pixels wide, within 0.5 px, each inside its day. */
async function expectBarWidth(page: Page, width: number) {
  // The drawing follows a resize a frame or more later.
  await expect
    .poll(async () => (await segments(page)).map((segment) => Math.round(segment.width)))
    .toEqual([width, width, width]);
  const buttons = await Promise.all((await days(page).all()).map((day) => day.boundingBox()));
  const outside = (await segments(page)).filter(({ x, width: drawn, day }) => {
    const box = buttons[day];
    return !box || x < box.x - 0.5 || x + drawn > box.x + box.width + 0.5;
  });
  expect(outside).toEqual([]);
}

test('draws 40 px bars in a page opened at 960 px (AC-1)', async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 720 });

  await openThreeBars(page);

  await expectBarWidth(page, 40);
});

test('draws 24 px bars below 960 px and follows the viewport (AC-1)', async ({ page }) => {
  await page.setViewportSize({ width: 959, height: 720 });
  await openThreeBars(page);
  await expectBarWidth(page, 24);

  for (const [viewport, bar] of [
    [960, 40],
    [959, 24],
  ] as const) {
    await page.setViewportSize({ width: viewport, height: 720 });
    await expectBarWidth(page, bar);
  }
});

test('gives each series its colour in the bar and in the legend (AC-3)', async ({ page }) => {
  const goals = Array.from({ length: 8 }, (_, index) => `Goal ${index + 2}`);
  await openWeek(page, { goals, times: COLORS.map((_, goal): Time => [goal, 0, 30]) });
  const legend = section(page).getByRole('list', { name: en.goals.list.heading });
  await expect(legend.getByRole('listitem')).toHaveCount(9);

  const dots = await legend
    .getByRole('listitem')
    .locator('[aria-hidden="true"]')
    .evaluateAll((elements) => elements.map((dot) => getComputedStyle(dot).backgroundColor));
  expect(dots).toEqual(COLORS);
  await expect.poll(async () => (await segments(page)).map(({ fill }) => fill)).toEqual(COLORS);
});

test('keeps the place of what is under the plot when the drawing appears (AC-1)', async ({
  page,
}) => {
  const { path } = await openWeek(page, { goals: [], times: [[0, 0, 60]] });
  const legend = section(page).getByRole('list', { name: en.goals.list.heading });
  const heading = page.getByRole('heading', { name: en.dashboard.comparison.title });
  const place = async () => {
    // Not `fonts.ready`: WebKit settles it only on load, which the held scripts delay.
    await page.waitForFunction(() => document.fonts.status === 'loaded');
    const top = (element: Locator) =>
      element.evaluate((node) => node.getBoundingClientRect().top + window.scrollY);
    return [await top(legend), await top(heading)];
  };
  const released = Promise.withResolvers<void>();
  await page.goto('about:blank');
  await page.route('**/*.js*', async (route) => {
    await released.promise;
    await route.continue();
  });

  await page.goto(path, { waitUntil: 'commit' });
  await expect(legend).toBeVisible();
  await expect(heading).toBeVisible();
  await expect(section(page).locator('svg rect')).toHaveCount(0);
  const before = await place();
  released.resolve();

  await expect.poll(async () => (await segments(page)).length).toBe(1);
  expect(await place()).toEqual(before);
});

test('shows the card under the pointer, keeps it there, and closes it with Escape (AC-2)', async ({
  page,
}) => {
  await openWeek(page, { goals: [], times: [[0, 0, 60]] });
  await expect(days(page)).toHaveCount(7);
  const monday = days(page).first();

  await monday.hover();
  await expect(card(page)).toContainText(en.focus.plan.total);
  const box = (await card(page).boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height - 8, { steps: 10 });
  // Longer than the close of a card the pointer has left.
  await page.waitForTimeout(500);
  await expect(card(page)).toBeVisible();
  await page.keyboard.press('Escape');

  await expect(card(page)).toHaveCount(0);
});

test('opens and closes each day by keyboard; the drawing is no stop (AC-2)', async ({
  page,
  browserName,
}) => {
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
  const data = await openWeek(page, { goals: [], times: [[0, 0, 60]] });
  await expect(days(page)).toHaveCount(7);
  const monday = days(page).first();

  await page.getByRole('main').getByRole('link', { name: en.reflections.overview.heading }).focus();
  await page.keyboard.press(tab);
  await expect(monday).toBeFocused();
  await expect(card(page)).toHaveCount(0);
  for (const key of ['Enter', 'Space']) {
    for (const close of [key, 'Escape']) {
      await page.keyboard.press(key);
      await expect(card(page)).toContainText(en.focus.plan.total);
      await expect(monday).toBeFocused();
      await page.keyboard.press(close);
      await expect(card(page)).toHaveCount(0);
      await expect(monday).toBeFocused();
    }
  }
  await page.keyboard.press('Enter');
  await expect(card(page)).toHaveCount(1);
  for (let index = 1; index < 7; index += 1) {
    await page.keyboard.press(tab);
    await expect(days(page).nth(index)).toBeFocused();
    await expect(card(page)).toHaveCount(0);
  }
  await page.keyboard.press(tab);
  const table = page.getByRole('table', { name: en.dashboard.comparison.title });
  await expect(table.getByRole('link', { name: data.goal })).toBeFocused();
});

test.describe('with touch', () => {
  test.use({ hasTouch: true });

  test('opens with a tap, closes with a second one and with a tap elsewhere (AC-2)', async ({
    page,
  }) => {
    await openWeek(page, { goals: [], times: [[0, 0, 60]] });
    await expect(days(page)).toHaveCount(7);
    const monday = days(page).first();

    await monday.tap();
    await expect(card(page)).toContainText(en.focus.plan.total);
    await monday.tap();
    await expect(card(page)).toHaveCount(0);
    await monday.tap();
    await expect(card(page)).toHaveCount(1);
    await page.getByRole('heading', { level: 1 }).tap();

    await expect(card(page)).toHaveCount(0);
  });
});

async function expectNoHorizontalScroll(page: Page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));

  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
}

async function expectCardInViewport(page: Page, day: Locator) {
  await day.scrollIntoViewIfNeeded();
  // A Radix card closes on a scroll, whose event comes with the next frame.
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
  await day.focus();
  await page.keyboard.press('Enter');
  await expect(card(page)).toBeVisible();
  await expectNothingCutOff(card(page));
  await expect
    .poll(async () => {
      const { x, y, width, height } = (await card(page).boundingBox())!;
      return x >= 0 && y >= 0 && x + width <= 320 && y + height <= 640;
    })
    .toBe(true);
  await expectNoHorizontalScroll(page);
  await page.keyboard.press('Escape');
  await expect(card(page)).toHaveCount(0);
}

/** A name cut off or scrolled inside its own box would not make the page scroll. */
async function expectNothingCutOff(elements: Locator) {
  const widths = await elements.evaluateAll((nodes) =>
    nodes.map((node) => ({ scroll: node.scrollWidth, client: node.clientWidth })),
  );

  expect(widths.filter(({ scroll, client }) => scroll > client)).toEqual([]);
}

/** Every text of the drawing with its number of lines and whether it is inside the section. */
function axisTexts(region: Locator) {
  return region.evaluate((element) => {
    const bounds = element.getBoundingClientRect();
    return [...element.querySelectorAll('svg text')].map((text) => {
      const { left, right } = text.getBoundingClientRect();
      return {
        text: text.textContent,
        lines: text.querySelectorAll('tspan').length,
        inside: left >= bounds.left && right <= bounds.right,
      };
    });
  });
}

for (const locale of ['en', 'uk'] as const) {
  const hour = locale === 'en' ? 'h' : 'год';
  const tag = locale === 'en' ? 'en-US' : 'uk-UA';
  const weekdays = [16, 17, 18, 19, 20, 21, 22].map((day) =>
    new Intl.DateTimeFormat(tag, { weekday: 'short', timeZone: 'UTC' }).format(
      new Date(Date.UTC(2026, 10, day)),
    ),
  );
  const labels = [...weekdays, '0', ...[6, 12, 18, 24].map((n) => `${n} ${hour}`)];

  for (const count of [2, 9]) {
    test(`fits 320 px with ${count} Goals (${locale}) (AC-4)`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      const names = Array.from({ length: count - 1 }, (_, index) => `Goal ${index + 2}`);
      if (count === 9) names[0] = LONG_NAME;
      // Every Goal on Monday, so its card is as long as it gets; one full day on Tuesday.
      const everyGoal = Array.from({ length: count }, (_, goal): Time => [goal, 0, 30]);
      await openWeek(page, {
        goals: names,
        times: [...everyGoal, [0, 1, 1440], [1, 6, 15]],
        locale,
      });
      const region = section(page, locale);
      await expect(days(page, locale)).toHaveCount(7);
      const legend = region.getByRole('list', { name: messages[locale].goals.list.heading });
      await expect(legend.getByRole('listitem')).toHaveCount(count);
      await expectNoHorizontalScroll(page);
      await expectNothingCutOff(legend);
      await expectNothingCutOff(legend.getByRole('listitem'));
      const box = (await legend.boundingBox())!;
      expect(box.x + box.width).toBeLessThanOrEqual(320);

      await expect.poll(async () => (await axisTexts(region)).length).toBe(labels.length);
      const texts = await axisTexts(region);
      expect(texts.map(({ text }) => text).sort()).toEqual([...labels].sort());
      expect(texts.filter(({ lines, inside }) => lines !== 1 || !inside)).toEqual([]);

      await expectCardInViewport(page, days(page, locale).first());
      await expectCardInViewport(page, days(page, locale).last());
    });
  }
}
