import { expect, test, type Locator, type Page } from '@playwright/test';

import en from '../src/features/i18n/messages/en.json';
import uk from '../src/features/i18n/messages/uk.json';
import { bffCall, type DashboardData } from './dashboard-data';
import { addTime, pastWeekData, progressWeek, type SeededGoal } from './past-weeks';
import { signUp } from './sign-up';

const messages = { en, uk };
/** The approved order of the eleven Goal colours, from the bottom of a bar up, then Other goals. */
const COLORS = [
  'rgb(37, 125, 224)',
  'rgb(244, 114, 48)',
  'rgb(0, 184, 148)',
  'rgb(242, 166, 0)',
  'rgb(238, 127, 172)',
  'rgb(0, 138, 23)',
  'rgb(106, 76, 226)',
  'rgb(236, 70, 71)',
  'rgb(92, 59, 30)',
  'rgb(18, 63, 140)',
  'rgb(138, 18, 80)',
  'rgb(134, 142, 150)',
] as const;
const [FIRST, SECOND] = COLORS;
const GREY = COLORS[11];
const LONG_NAME = 'W'.repeat(100);

type Time = [goal: number, weekday: number, minutes: number];

type Week = {
  goals: string[];
  times: Time[];
  locale?: 'en' | 'uk';
  /** How many of the first Goals the plan has. */
  planned?: number;
  /** A second Project and its Goals, which follow `goals`. */
  elsewhere?: { project: string; goals: string[] };
};

/** A past week with these Goals and Contributions, opened; Goal 0 is always planned. */
async function openWeek(page: Page, { goals, times, locale = 'en', planned = 1, elsewhere }: Week) {
  const email = await signUp(page);
  const ids: string[] = [];
  const options = { hasTime: false, hasPlan: planned === 1 };
  const data = await pastWeekData(page, email, options, async (made: DashboardData) => {
    ids.push(made.goalId);
    const createGoals = async (names: string[], projectId: string) => {
      for (const name of names) {
        const body = { name, projectId, priority: 'P1' };
        ids.push((await bffCall(page, 'POST', '/api/goals', 201, body)).id!);
      }
    };
    await createGoals(goals, made.projectId);
    if (elsewhere) {
      const body = { name: elsewhere.project, priority: 'P1' };
      const project = await bffCall(page, 'POST', '/api/projects', 201, body);
      await createGoals(elsewhere.goals, project.id!);
    }
    if (planned > 1) {
      const { weekStart } = await bffCall(page, 'GET', '/api/weeks/today', 200);
      // The api keeps this order as the order of the plan.
      const plan = ids.slice(0, planned).map((goalId) => ({ goalId, plannedAttention: 8 }));
      const body = { version: 0, goals: plan };
      await bffCall(page, 'POST', `/api/focus/plans/${weekStart}`, 201, body);
    }
  });
  await page.goto('/en/dashboard');
  for (const [goal, weekday, minutes] of times) {
    await addTime(page, ids[goal]!, data.weekStart, weekday, minutes);
  }
  const path = `/${locale}/reflection?week=${data.weekStart}`;
  await page.goto(path);
  return { ...data, ids, path };
}

const section = (page: Page, locale: 'en' | 'uk' = 'en') =>
  page.getByRole('region', { name: messages[locale].reflections.week.weeklyAttention.title });
const tags = { en: 'en-US', uk: 'uk-UA' } as const;
/** Monday 16 to Sunday 22 November 2026, only to name the weekdays. */
const weekdayNames = (locale: 'en' | 'uk', weekday: 'long' | 'short') =>
  [16, 17, 18, 19, 20, 21, 22].map((day) =>
    new Intl.DateTimeFormat(tags[locale], { weekday, timeZone: 'UTC' }).format(
      new Date(Date.UTC(2026, 10, day)),
    ),
  );
const days = (page: Page, locale: 'en' | 'uk' = 'en') =>
  section(page, locale).getByRole('button', {
    name: new RegExp(`^(${weekdayNames(locale, 'long').join('|')}):`),
  });
const text = (locale: 'en' | 'uk' = 'en') => messages[locale].reflections.week.weeklyAttention;
const button = (page: Page, name: string, locale: 'en' | 'uk' = 'en') =>
  section(page, locale).getByRole('button', { name, exact: true });
const chips = (page: Page, locale: 'en' | 'uk' = 'en') =>
  section(page, locale)
    .getByRole('group', { name: text(locale).goalsShown })
    .getByRole('button');
const table = (page: Page, locale: 'en' | 'uk' = 'en') => section(page, locale).getByRole('table');
const row = (page: Page, label: string, locale: 'en' | 'uk' = 'en') =>
  table(page, locale)
    .getByRole('row')
    .filter({ has: page.getByRole('rowheader', { name: label, exact: true }) });
/** The visible text of a cell; the other one is read to assistive technology. */
const shown = (cell: Locator) => cell.locator('[aria-hidden="true"]').first();
const dotColor = (dot: Locator) =>
  dot.evaluate((element) => getComputedStyle(element).backgroundColor);
const dotColors = (elements: Locator) =>
  elements
    .locator('[aria-hidden="true"]')
    .evaluateAll((dots) => dots.map((dot) => getComputedStyle(dot).backgroundColor));

/** Chooses By goal once the drawing is there, which says that the page takes presses. */
async function chooseByGoal(page: Page, locale: 'en' | 'uk' = 'en') {
  const pill = button(page, text(locale).byGoal, locale);
  await expect(pill).toBeVisible();
  await expect.poll(() => section(page, locale).locator('svg rect').count()).toBeGreaterThan(0);
  await pill.click();
  await expect(table(page, locale)).toBeVisible();
}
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

/** A Radix card closes on a scroll, whose event comes with the next frame. */
const settle = (page: Page) =>
  page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );

/** Twelve planned Goals and one outside the plan, all with 30 minutes on Monday. */
async function openThirteen(page: Page) {
  const goals = Array.from({ length: 12 }, (_, index) => `Goal ${index + 2}`);
  const times = Array.from({ length: 13 }, (_, goal): Time => [goal, 0, 30]);
  return openWeek(page, { goals, times, planned: 12 });
}

/** The eleven colours, the first again for the twelfth Goal, then Other goals. */
const THIRTEEN = [...COLORS.slice(0, 11), FIRST, GREY];
const segmentFills = async (page: Page) => (await segments(page)).map(({ fill }) => fill);
const rowDots = (page: Page) => dotColors(table(page).locator('tbody th'));

test('gives each series its colour in every view and keeps it when others are off (AC-1, AC-3, AC-5)', async ({
  page,
}) => {
  test.slow();
  await openThirteen(page);
  await expect(chips(page)).toHaveCount(13);

  expect(await dotColors(chips(page))).toEqual(THIRTEEN);
  await expect.poll(() => segmentFills(page)).toEqual(THIRTEEN);
  await days(page).first().scrollIntoViewIfNeeded();
  await settle(page);
  await days(page).first().focus();
  await page.keyboard.press('Enter');
  await expect(card(page)).toBeVisible();
  expect(await dotColors(card(page).locator(':scope > ul > li'))).toEqual(THIRTEEN);
  await page.keyboard.press('Escape');
  await chooseByGoal(page);
  expect(await rowDots(page)).toEqual(THIRTEEN);

  await chips(page).nth(0).click();
  await chips(page).nth(10).click();

  const isKept = (_: unknown, place: number) => place !== 0 && place !== 10;
  const kept = THIRTEEN.filter(isKept);
  await expect(table(page).locator('tbody tr')).toHaveCount(11);
  expect(await rowDots(page)).toEqual(kept);
  await button(page, text().byDay).click();
  await expect.poll(() => segmentFills(page)).toEqual(kept);
  const others = (await chips(page).all()).filter(isKept);
  const chipDots = await Promise.all(others.map((chip) => dotColors(chip)));
  expect(chipDots.flat()).toEqual(kept);
});

test('keeps the place of what is under the plot when the drawing appears (AC-1)', async ({
  page,
}) => {
  const { path } = await openWeek(page, { goals: [], times: [[0, 0, 60]] });
  const legend = section(page).getByRole('group', { name: text().goalsShown });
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
  for (const pill of [text().byDay, text().byGoal, text().goalProgress]) {
    await page.keyboard.press(tab);
    await expect(button(page, pill)).toBeFocused();
  }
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
  for (const control of [
    button(page, text().selectAll),
    chips(page).first(),
    page
      .getByRole('table', { name: en.dashboard.comparison.title })
      .getByRole('link', { name: data.goal }),
  ]) {
    await page.keyboard.press(tab);
    await expect(control).toBeFocused();
  }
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
      const legend = region.getByRole('group', { name: text(locale).goalsShown });
      await expect(legend.getByRole('button')).toHaveCount(count);
      await expectNoHorizontalScroll(page);
      await expectNothingCutOff(legend);
      await expectNothingCutOff(legend.getByRole('button'));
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

/** The first colour behind a cell's text, from the cell itself or what it holds. */
const surfaceOf = (cell: Locator) =>
  cell.evaluate((element) => {
    const colors = [element, ...element.querySelectorAll('*')].map(
      (node) => getComputedStyle(node).backgroundColor,
    );
    return colors.find((color) => color !== 'rgba(0, 0, 0, 0)');
  });

test('draws each cell of a row in its step of one hue (US-08-05-web AC-1)', async ({ page }) => {
  const data = await openWeek(page, {
    goals: [],
    times: [10, 20, 40, 60, 100].map((minutes, weekday): Time => [0, weekday, minutes]),
  });
  await chooseByGoal(page);

  const cells = await row(page, data.goal).getByRole('cell').all();

  expect(await Promise.all(cells.slice(0, 6).map(surfaceOf))).toEqual([
    'rgb(204, 227, 253)',
    'rgb(157, 200, 247)',
    'rgb(106, 171, 241)',
    'rgb(35, 112, 205)',
    'rgb(15, 74, 150)',
    'rgb(243, 244, 246)',
  ]);
});

/** The boxes of the section, of the name of the first row and of its seven cells. */
async function firstRowBoxes(page: Page, goal: string) {
  const line = row(page, goal);
  const name = (await line.getByRole('rowheader').boundingBox())!;
  const cells = await Promise.all(
    (await line.getByRole('cell').all()).map(async (cell) => (await cell.boundingBox())!),
  );
  return { bounds: (await section(page).boundingBox())!, name, cells };
}

test('puts the name above its cells only below 640 px (US-08-05-web AC-1)', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 720 });
  const data = await openWeek(page, { goals: [], times: [[0, 0, 60]] });
  await chooseByGoal(page);

  for (const width of [768, 640, 639]) {
    await page.setViewportSize({ width, height: 720 });
    await expect(row(page, data.goal).getByRole('cell')).toHaveCount(7);
    const { bounds, name, cells } = await firstRowBoxes(page, data.goal);

    expect(new Set(cells.map((cell) => Math.round(cell.y))).size).toBe(1);
    for (const box of [name, ...cells]) {
      expect(box.x).toBeGreaterThanOrEqual(bounds.x);
      expect(box.x + box.width).toBeLessThanOrEqual(bounds.x + bounds.width);
    }
    if (width >= 640) {
      expect(name.x + name.width).toBeLessThanOrEqual(cells[0]!.x + 1);
      expect(cells[0]!.y).toBeLessThan(name.y + name.height);
      expect(name.y).toBeLessThan(cells[0]!.y + cells[0]!.height);
    } else {
      expect(name.y + name.height).toBeLessThanOrEqual(cells[0]!.y + 1);
    }
  }
});

test('keeps the colour of each series when one is switched off (US-08-05-web AC-2)', async ({
  page,
}) => {
  const data = await openWeek(page, {
    goals: ['Second goal', 'Third goal'],
    times: [
      [0, 0, 60],
      [1, 0, 60],
      [2, 0, 30],
    ],
  });
  const [first, second, third] = COLORS;
  const fills = async () => (await segments(page)).map(({ fill }) => fill);
  await expect(chips(page)).toHaveCount(3);
  await expect.poll(fills).toEqual([first, second, third]);

  await button(page, data.goal).click();

  await expect.poll(fills).toEqual([second, third]);
  const others = [chips(page).nth(1), chips(page).nth(2)];
  expect(await Promise.all(others.map((chip) => dotColors(chip).then(([color]) => color)))).toEqual(
    [second, third],
  );
  await chooseByGoal(page);
  for (const [label, color] of [
    ['Second goal', second],
    ['Third goal', third],
  ] as const) {
    const dot = row(page, label).getByRole('rowheader').locator('[aria-hidden="true"]').first();
    expect(await dotColor(dot)).toBe(color);
  }
  await button(page, text().byDay).click();
  await button(page, data.goal).click();
  await expect.poll(fills).toEqual([first, second, third]);
  expect(await dotColors(chips(page))).toEqual([first, second, third]);
});

test('keeps view and filter over a re-read, not in the URL nor over a reload (US-08-05-web AC-5)', async ({
  page,
}) => {
  const data = await openWeek(page, {
    goals: ['Second goal'],
    times: [
      [0, 0, 120],
      [1, 0, 60],
    ],
  });
  await chooseByGoal(page);
  await button(page, 'Second goal').click();
  await expect(page).toHaveURL(data.path);
  const monday = shown(row(page, data.goal).getByRole('cell').first());
  await expect(monday).toHaveText('120');

  await addTime(page, data.goalId, data.weekStart, 0, 30);
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));

  await expect(monday).toHaveText('150');
  await expect(button(page, text().byGoal)).toHaveAttribute('aria-pressed', 'true');
  await expect(button(page, 'Second goal')).toHaveAttribute('aria-pressed', 'false');
  await expect(row(page, 'Second goal')).toHaveCount(0);
  await expect(page).toHaveURL(data.path);

  await page.reload();

  await expect(button(page, text().byDay)).toHaveAttribute('aria-pressed', 'true');
  await expect(button(page, 'Second goal')).toHaveAttribute('aria-pressed', 'true');
  await expect(table(page)).toHaveCount(0);
});

test('reaches the pills, Select all and the chips by keyboard (US-08-05-web AC-2, AC-3)', async ({
  page,
  browserName,
}) => {
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
  const data = await openWeek(page, {
    goals: ['Second goal'],
    times: [
      [0, 0, 60],
      [1, 0, 30],
    ],
  });
  const byDay = button(page, text().byDay);
  const byGoal = button(page, text().byGoal);
  const selectAll = button(page, text().selectAll);
  const first = button(page, data.goal);
  const second = button(page, 'Second goal');
  await expect(byGoal).toBeVisible();
  await expect.poll(async () => (await segments(page)).length).toBe(2);

  async function expectStops(stops: Locator[]) {
    await page
      .getByRole('main')
      .getByRole('link', { name: en.reflections.overview.heading })
      .focus();
    for (const stop of stops) {
      await page.keyboard.press(tab);
      await expect(stop).toBeFocused();
    }
  }
  const after = page
    .getByRole('table', { name: en.dashboard.comparison.title })
    .getByRole('link', { name: data.goal });
  const progress = button(page, text().goalProgress);
  const stops = [byDay, byGoal, progress, selectAll, first, second, after];
  async function press(control: Locator, key: string) {
    await control.focus();
    await page.keyboard.press(key);
    await expect(control).toBeFocused();
  }

  await press(byGoal, 'Enter');
  await expect(table(page)).toBeVisible();
  await expectStops(stops);

  await press(first, 'Space');
  await expect(first).toHaveAttribute('aria-pressed', 'false');
  await press(second, 'Enter');
  await expect(section(page).getByText(text().noneSelected)).toBeVisible();
  await expectStops(stops);

  for (const key of ['Space', 'Enter']) {
    await press(selectAll, key);
    await expect(first).toHaveAttribute('aria-pressed', 'true');
    await expect(second).toHaveAttribute('aria-pressed', 'true');
    await expect(selectAll).toHaveAttribute('aria-disabled', 'true');
    if (key === 'Space') await press(first, 'Enter');
  }
  await press(byDay, 'Space');
  await expect(days(page)).toHaveCount(7);
});

/**
 * Every box of the section but the drawing, the texts for assistive technology only and the texts
 * that are cut: those of a chip and of a row header.
 */
async function expectNothingWiderThanItsBox(region: Locator) {
  const wider = await region.evaluate((element) =>
    [element, ...element.querySelectorAll('*')]
      .filter((node) => node instanceof HTMLElement && !node.closest('.sr-only, .recharts-wrapper'))
      .filter(
        (node) =>
          getComputedStyle(node).textOverflow !== 'ellipsis' ||
          !node.closest('[aria-pressed], [role="rowheader"]'),
      )
      .filter((node) => node.clientWidth > 0 && node.scrollWidth > node.clientWidth)
      .map((node) => `${node.tagName} ${node.textContent}`),
  );

  expect(wider).toEqual([]);
}

async function expectOneLineInside(cell: Locator, expected: RegExp) {
  await expect(shown(cell)).toHaveText(expected);
  const drawn = await shown(cell).evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const rects = [...range.getClientRects()];
    const { left, right } = range.getBoundingClientRect();
    return { lines: new Set(rects.map((rect) => Math.round(rect.top))).size, left, right };
  });
  const box = (await cell.boundingBox())!;

  expect(drawn.lines).toBe(1);
  expect(drawn.left).toBeGreaterThanOrEqual(box.x - 0.5);
  expect(drawn.right).toBeLessThanOrEqual(box.x + box.width + 0.5);
}

const LONG_PROJECT = 'P'.repeat(100);

/** Each of these elements lies inside the section from side to side. */
async function expectInsideSection(page: Page, elements: Locator, locale: 'en' | 'uk') {
  const bounds = (await section(page, locale).boundingBox())!;
  for (const element of await elements.all()) {
    const box = (await element.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(bounds.x - 0.5);
    expect(box.x + box.width).toBeLessThanOrEqual(bounds.x + bounds.width + 0.5);
  }
}

for (const locale of ['en', 'uk'] as const) {
  test(`fits 320 px in both views and with a filter, 12 Goals (${locale}) (AC-5)`, async ({
    page,
  }) => {
    test.slow();
    await page.setViewportSize({ width: 320, height: 640 });
    const goals = [LONG_NAME, ...Array.from({ length: 9 }, (_, index) => `Goal ${index + 2}`)];
    // Nine Goals have more than 1,440 minutes; Goals 9 and 10 are then Other goals.
    const nine = [1, 2, 3, 4, 5, 6, 7, 8, 11].flatMap((goal): Time[] => [
      [goal, 0, 10],
      [goal, 3, 1440],
    ]);
    const data = await openWeek(page, {
      goals,
      elsewhere: { project: LONG_PROJECT, goals: [LONG_NAME] },
      times: [[0, 0, 10], [0, 2, 1440], ...nine, [9, 1, 1440], [10, 0, 10]],
      locale,
    });
    const fits = async () => {
      await expectNoHorizontalScroll(page);
      await expectNothingWiderThanItsBox(section(page, locale));
      await expectInsideSection(page, chips(page, locale), locale);
      const headers = section(page, locale).getByRole('rowheader');
      await expectInsideSection(page, headers, locale);
    };
    const four = locale === 'en' ? /^1,440$/ : /^1\s440$/;
    await expect(button(page, text(locale).byGoal, locale)).toBeVisible();
    await expect(chips(page, locale)).toHaveCount(11);
    await expect.poll(() => section(page, locale).locator('svg rect').count()).toBeGreaterThan(0);
    await fits();

    await chooseByGoal(page, locale);

    await fits();
    const own = row(page, data.goal, locale).getByRole('cell').nth(2);
    await expectOneLineInside(own, four);
    const other = row(page, text(locale).otherGoals, locale).getByRole('cell').nth(1);
    await expectOneLineInside(other, four);

    const all = await chips(page, locale).all();
    await all[0]!.click();
    await expect(all[0]!).toHaveAttribute('aria-pressed', 'false');
    await fits();
    for (const chip of all.slice(1)) await chip.click();
    await expect(section(page, locale).getByText(text(locale).noneSelected)).toBeVisible();
    await fits();
  });
}

/** The box of a text of a chip, and whether it is one line that is cut with an ellipsis. */
const lineOf = (element: Locator) =>
  element.evaluate((node) => {
    const { top, bottom, height } = node.getBoundingClientRect();
    const style = getComputedStyle(node);
    return {
      top,
      bottom,
      isOneLine: height < 1.5 * Number.parseFloat(style.lineHeight),
      isWider: node.scrollWidth > node.clientWidth,
      overflow: style.textOverflow,
    };
  });

for (const width of [320, 1280]) {
  test(`keeps a chip at most 240 px wide and cuts its texts at ${width} px (AC-4)`, async ({
    page,
  }) => {
    test.slow();
    await page.setViewportSize({ width, height: 720 });
    const data = await openWeek(page, {
      goals: [LONG_NAME, 'Run'],
      elsewhere: { project: LONG_PROJECT, goals: [LONG_NAME] },
      times: [0, 1, 2, 3].map((goal): Time => [goal, 0, 30]),
    });
    await expect(chips(page)).toHaveCount(4);
    const chip = button(page, `${LONG_NAME} ${LONG_PROJECT}`);
    await expect(chip).toHaveCount(1);
    await expect(button(page, `${LONG_NAME} ${data.project}`)).toHaveCount(1);

    const group = (await section(page)
      .getByRole('group', { name: text().goalsShown })
      .boundingBox())!;
    for (const one of await chips(page).all()) {
      const box = (await one.boundingBox())!;
      expect(box.width).toBeLessThanOrEqual(Math.min(240, group.width) + 0.5);
      await expect(one).not.toHaveAttribute('title');
    }
    const name = await lineOf(chip.getByText(LONG_NAME, { exact: true }));
    const project = await lineOf(chip.getByText(LONG_PROJECT, { exact: true }));
    for (const line of [name, project]) {
      expect(line).toMatchObject({ isOneLine: true, isWider: true, overflow: 'ellipsis' });
    }
    expect(project.top).toBeGreaterThanOrEqual(name.bottom - 1);
    const short = button(page, 'Run');
    await expect(short).toHaveText('Run');
    expect(await lineOf(short.getByText('Run', { exact: true }))).toMatchObject({
      isOneLine: true,
      isWider: false,
    });
  });
}

test('colours the Project of a chip for rest, hover and press (AC-4)', async ({ page }) => {
  await openWeek(page, {
    goals: ['Twin'],
    elsewhere: { project: 'Elsewhere', goals: ['Twin'] },
    times: [0, 1, 2].map((goal): Time => [goal, 0, 30]),
  });
  await expect(chips(page)).toHaveCount(3);
  const chip = button(page, 'Twin Elsewhere');
  await expect(chip).toHaveCount(1);
  const project = chip.getByText('Elsewhere', { exact: true });
  const [muted, foreground] = await Promise.all(
    ['muted-foreground', 'foreground'].map((name) => token(page, name)),
  );

  await expect(project).toHaveCSS('color', muted!);
  await chip.hover();
  await expect(project).toHaveCSS('color', foreground!);
  await page.mouse.down();
  await page.mouse.move(1, 1);

  expect(await chip.evaluate((node) => [node.matches(':active'), node.matches(':hover')])).toEqual([
    true,
    false,
  ]);
  await expect(project).toHaveCSS('color', foreground!);
  await page.mouse.up();
});

test('reaches and switches every chip of thirteen Goals by keyboard at 320 px (AC-5)', async ({
  page,
  browserName,
}) => {
  test.slow();
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
  await page.setViewportSize({ width: 320, height: 640 });
  await openThirteen(page);
  await expect(chips(page)).toHaveCount(13);
  await expect.poll(async () => (await segments(page)).length).toBe(13);

  await button(page, text().selectAll).focus();
  for (let index = 0; index < 13; index += 1) {
    await page.keyboard.press(tab);
    await expect(chips(page).nth(index)).toBeFocused();
  }
  await page.keyboard.press(tab);
  await expect(page.locator(':focus')).toHaveCount(1);
  await expect(section(page).locator(':focus')).toHaveCount(0);

  const last = chips(page).last();
  await last.focus();
  for (const [key, pressed] of [
    ['Enter', 'false'],
    ['Space', 'true'],
  ] as const) {
    await page.keyboard.press(key);
    await expect(last).toHaveAttribute('aria-pressed', pressed);
    await expect(last).toBeFocused();
  }
});

/** The card of Monday of the thirteen Goals, Monday in the middle of a 320 px wide viewport. */
async function openTallCard(page: Page, height: number) {
  await page.setViewportSize({ width: 320, height });
  await openThirteen(page);
  await expect.poll(async () => (await segments(page)).length).toBeGreaterThan(0);
  const monday = days(page).first();
  await monday.evaluate((element) => element.scrollIntoView({ block: 'center' }));
  await settle(page);
  await monday.focus();
  await page.keyboard.press('Enter');
  await expect(card(page)).toBeVisible();
  await expect
    .poll(async () => {
      const box = (await card(page).boundingBox())!;
      return box.y >= 0 && box.y + box.height <= height;
    })
    .toBe(true);
  return {
    monday,
    day: card(page).locator(':scope > p').first(),
    total: card(page).locator(':scope > p').last(),
    lines: card(page).locator(':scope > ul > li'),
    scrollY: await page.evaluate(() => window.scrollY),
  };
}

const boxOf = async (element: Locator) => {
  const { x, y, width, height } = (await element.boundingBox())!;
  return { x, y, width, height, bottom: y + height };
};

test('keeps the day and the total in view while the Goals of a tall card scroll (AC-6)', async ({
  page,
  browserName,
}) => {
  test.slow();
  const { monday, day, total, lines, scrollY } = await openTallCard(page, 640);
  const tall = card(page);
  expect(await tall.evaluate((node) => node.scrollHeight > node.clientHeight)).toBe(true);
  const before = [await boxOf(day), await boxOf(total)];
  const over = await boxOf(tall);
  await page.mouse.move(over.x + over.width / 2, over.y + over.height / 2);
  const rest = () =>
    tall.evaluate((node) => node.scrollHeight - node.clientHeight - node.scrollTop);

  await page.mouse.wheel(0, 2000);
  await expect.poll(rest).toBeLessThan(1);
  await page.mouse.wheel(0, 200);
  await page.waitForTimeout(500);

  expect(await page.evaluate(() => window.scrollY)).toBe(scrollY);
  await expect(tall).toBeVisible();
  const after = [await boxOf(day), await boxOf(total)];
  for (const [index, box] of after.entries()) {
    expect(Math.abs(box.y - before[index]!.y)).toBeLessThanOrEqual(1);
  }
  const frame = await boxOf(tall);
  const [top, bottom] = after;
  expect(top!.y).toBeGreaterThanOrEqual(frame.y - 0.5);
  expect(bottom!.bottom).toBeLessThanOrEqual(frame.bottom + 0.5);
  const last = await boxOf(lines.last());
  expect(last.y).toBeGreaterThanOrEqual(top!.bottom - 0.5);
  expect(last.bottom).toBeLessThanOrEqual(bottom!.y + 0.5);
  await expect(monday).toBeFocused();
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
  await expect(days(page).nth(1)).toBeFocused();
});

/** The total is whole inside the card and the viewport, with nothing over it. */
async function expectTotalInView(page: Page, total: Locator, height: number) {
  const frame = await boxOf(card(page));
  const box = await boxOf(total);
  expect(box.y).toBeGreaterThanOrEqual(Math.max(frame.y, 0) - 0.5);
  expect(box.bottom).toBeLessThanOrEqual(Math.min(frame.bottom, height) + 0.5);
  const isOnTop = await total.evaluate((node) => {
    const { left, right, top, bottom } = node.getBoundingClientRect();
    // At the right edge WebKit may answer with the card: the hit area of its overlay scrollbar.
    return [left + 2, (left + right) / 2, right - 2].every((x) =>
      [top + 2, (top + bottom) / 2, bottom - 2].every((y) => {
        const hit = document.elementFromPoint(x, y);
        return node.contains(hit) || (x === right - 2 && hit === node.parentElement);
      }),
    );
  });
  expect(isOnTop).toBe(true);
}

for (const height of [420, 360]) {
  test(`keeps the total in view in a card with no room for the Goals, 320 x ${height} (AC-6)`, async ({
    page,
  }) => {
    test.slow();
    const { day, total, scrollY } = await openTallCard(page, height);
    await expectTotalInView(page, total, height);
    const frame = await boxOf(card(page));
    const top = await boxOf(day);
    const bottom = await boxOf(total);
    // At 420 px a part of the list shows between them; at 360 px the two do not both fit.
    const part = bottom.y - top.bottom;
    if (height === 420) expect(part).toBeGreaterThan(0);
    else expect(part).toBeLessThan(0);
    const y = height === 420 ? top.bottom + part / 2 : frame.y + frame.height / 2;
    await page.mouse.move(frame.x + frame.width / 2, y);

    await page.mouse.wheel(0, 2000);
    await expect
      .poll(() =>
        card(page).evaluate((node) => node.scrollHeight - node.clientHeight - node.scrollTop),
      )
      .toBeLessThan(1);
    await page.mouse.wheel(0, 200);
    await page.waitForTimeout(500);

    expect(await page.evaluate(() => window.scrollY)).toBe(scrollY);
    await expect(card(page)).toBeVisible();
    await expectTotalInView(page, total, height);
  });
}

/** Every state of a row, a 100-character name, a repeated name and more than eight Goals. */
const PROGRESS: SeededGoal[] = [
  { name: 'Rise', before: 20, after: 35 },
  { name: 'Fall', before: 55, after: 45 },
  { name: 'Zero' },
  { name: 'Forty', before: 40 },
  { name: 'Full', before: 100 },
  { name: 'Whole', after: 100 },
  { name: 'Step', after: 1 },
  { name: LONG_NAME, after: 50 },
  { name: 'Twin' },
  { name: 'twin', isInOtherProject: true },
];
const UNEQUAL = 5;

/** Chooses Goal progress once the drawing is there, which says that the page takes presses. */
async function chooseProgress(page: Page, locale: 'en' | 'uk' = 'en') {
  const pill = button(page, text(locale).goalProgress, locale);
  await expect(pill).toBeVisible();
  await expect.poll(() => section(page, locale).locator('svg rect').count()).toBeGreaterThan(0);
  await pill.click();
  await expect(table(page, locale).getByRole('columnheader')).toHaveCount(3);
}

async function openProgress(page: Page, locale: 'en' | 'uk' = 'en') {
  const email = await signUp(page);
  const { weekStart } = await progressWeek(page, email, PROGRESS);
  await page.goto(`/${locale}/reflection?week=${weekStart}`);
  await chooseProgress(page, locale);
}

/** A colour token of the theme as the browser computes it. */
const token = (page: Page, name: string) =>
  page.evaluate((property) => {
    const probe = document.body.appendChild(document.createElement('i'));
    probe.style.color = `var(--${property})`;
    const { color } = getComputedStyle(probe);
    probe.remove();
    return color;
  }, name);
const part = (within: Locator, name: string) => within.locator(`[data-part="${name}"]`);
const paint = (element: Locator) =>
  element.evaluate((node) => {
    const { fill, stroke, strokeDasharray } = getComputedStyle(node);
    return { fill, stroke, strokeDasharray };
  });
/** The horizontal middle of an element; an SVG line may have no width or height. */
const middle = (element: Locator) =>
  element.evaluate((node) => {
    const { x, width } = node.getBoundingClientRect();
    return x + width / 2;
  });
/** The colour of the innermost element of a cell. */
const textColor = (cell: Locator) =>
  cell.evaluate((element) => {
    let node: Element = element;
    while (node.firstElementChild) node = node.firstElementChild;
    return getComputedStyle(node).color;
  });

async function expectAt(element: Locator, scale: Locator, percent: number) {
  const box = await scale.evaluate((node) => {
    const { x, width } = node.getBoundingClientRect();
    return { x, width };
  });

  expect(Math.abs((await middle(element)) - (box.x + (box.width * percent) / 100))).toBeLessThan(1);
}

test('draws each row on its scale, in its tone, and the legend (US-08-14-web AC-1, AC-2)', async ({
  page,
}) => {
  await openProgress(page);
  const [info, destructive, muted, card] = await Promise.all(
    ['info', 'destructive', 'muted-foreground', 'card'].map((name) => token(page, name)),
  );

  for (const [name, start, end, tone] of [
    ['Rise', 20, 35, info],
    ['Fall', 55, 45, destructive],
  ] as const) {
    const line = row(page, name);
    const scale = part(line, 'scale');
    expect((await paint(part(line, 'line'))).stroke).toBe(tone);
    expect((await paint(part(line, 'end'))).fill).toBe(tone);
    expect(await paint(part(line, 'start'))).toMatchObject({ fill: card, stroke: tone });
    expect(await textColor(line.getByRole('cell').nth(1))).toBe(tone);
    await expectAt(part(line, 'start'), scale, start);
    await expectAt(part(line, 'end'), scale, end);
  }
  for (const [name, value] of [
    ['Zero', 0],
    ['Forty', 40],
    ['Full', 100],
  ] as const) {
    const line = row(page, name);
    await expect(part(line, 'line')).toHaveCount(0);
    await expect(part(line, 'start')).toHaveCount(0);
    await expect(part(line, 'end')).toHaveCount(1);
    await expect(part(line, 'percent')).toHaveText([`${value}%`]);
    expect((await paint(part(line, 'end'))).fill).toBe(muted);
    expect(await textColor(line.getByRole('cell').nth(1))).toBe(muted);
    await expectAt(part(line, 'end'), part(line, 'scale'), value);
  }

  const guides = part(row(page, 'Rise'), 'guide');
  await expect(guides).toHaveCount(5);
  for (const [index, percent] of [0, 25, 50, 75, 100].entries()) {
    const guide = guides.nth(index);
    expect((await paint(guide)).strokeDasharray).not.toBe('none');
    await expect(guide).toHaveText('');
    await expectAt(guide, part(row(page, 'Rise'), 'scale'), percent);
  }

  await expect(part(table(page), 'start')).toHaveCount(UNEQUAL);
  await expect(part(section(page), 'start')).toHaveCount(UNEQUAL + 1);
  const legendStart = await paint(part(section(page), 'start').last());
  expect(legendStart.stroke).toBe(muted);
  expect(legendStart.fill).not.toBe(muted);
  expect((await paint(part(section(page), 'end').last())).fill).toBe(muted);
  await expect(section(page).getByText(text().start, { exact: true })).toBeVisible();
  await expect(section(page).getByText(text().end, { exact: true })).toBeVisible();
});

test('gives a percent over the scale a ground of its own (US-08-14-web AC-5)', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openProgress(page);
  const card = await token(page, 'card');

  const overGuides = await table(page).evaluate((element) => {
    const rect = (node: Element) => node.getBoundingClientRect();
    return [...element.querySelectorAll('[data-part="percent"]')].flatMap((ground) => {
      const line = ground.closest('tr')!;
      const box = rect(ground);
      const guides = [...line.querySelectorAll('[data-part="guide"]')].filter((guide) => {
        const x = rect(guide).x + rect(guide).width / 2;
        return x > box.left && x < box.right;
      });
      if (guides.length === 0) return [];
      const range = document.createRange();
      range.selectNodeContents(ground);
      const digits = range.getBoundingClientRect();
      const under = [...guides, line.querySelector('[data-part="scale"]')!];
      const drawn = line.querySelectorAll(
        '[data-part="start"], [data-part="end"], [data-part="line"]',
      );
      return {
        background: getComputedStyle(ground).backgroundColor,
        holdsText: digits.left >= box.left - 0.5 && digits.right <= box.right + 0.5,
        isAbove: under.every(
          (node) => node.compareDocumentPosition(ground) & Node.DOCUMENT_POSITION_FOLLOWING,
        ),
        met: [...drawn].filter((node) => {
          const other = rect(node);
          return (
            other.left < box.right - 0.5 &&
            other.right > box.left + 0.5 &&
            other.top < box.bottom - 0.5 &&
            other.bottom > box.top + 0.5
          );
        }).length,
      };
    });
  });

  expect(overGuides.length).toBeGreaterThan(0);
  for (const ground of overGuides) {
    expect(ground).toEqual({ background: card, holdsText: true, isAbove: true, met: 0 });
  }
});

/** Each row's percents from left to right, and whether they meet or leave the Progress cell. */
const percentsOf = (view: Locator) =>
  view.evaluate((element) =>
    [...element.querySelectorAll('tbody tr')].map((line) => {
      const cell = line.querySelector('[role="cell"]')!.getBoundingClientRect();
      const boxes = [...line.querySelectorAll('[data-part="percent"]')]
        .map((node) => ({ text: node.textContent, box: node.getBoundingClientRect() }))
        .sort((a, b) => a.box.left - b.box.left);
      return {
        texts: boxes.map(({ text }) => text),
        areApart: boxes.every(
          ({ box }, index) => index === 0 || box.left >= boxes[index - 1]!.box.right,
        ),
        areInside: boxes.every(
          ({ box }) => box.left >= cell.left - 0.5 && box.right <= cell.right + 0.5,
        ),
      };
    }),
  );

/** What is wrong with the placing of name, track and Change in the rows at this width. */
const misplaced = (view: Locator, width: number) =>
  view.evaluate((element, viewport) => {
    return [...element.querySelectorAll('tbody tr')].flatMap((line) => {
      const [name, track, change] = [...line.children].map((cell) => cell.getBoundingClientRect());
      const range = document.createRange();
      range.selectNodeContents(line.children[2]!);
      const lines = new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size;
      const rules =
        viewport < 640
          ? {
              'Change beside the name': change!.left >= name!.right - 1,
              'Change at the top': Math.abs(change!.top - name!.top) <= 1,
              'track under both': track!.top >= Math.max(name!.bottom, change!.bottom) - 1,
              'track over the width':
                track!.left <= name!.left + 1 && track!.right >= change!.right - 1,
            }
          : {
              'name, then track': name!.right <= track!.left + 1,
              'track, then Change': track!.right <= change!.left + 1,
              'side by side': track!.top < name!.bottom && change!.top < track!.bottom,
            };
      return Object.entries({ ...rules, 'Change on one line': lines === 1 })
        .filter(([, holds]) => !holds)
        .map(([rule]) => `${rule}: ${line.textContent?.slice(0, 20)}`);
    });
  }, width);

for (const locale of ['en', 'uk'] as const) {
  test(`keeps the column headers of the view at every width (${locale}) (US-08-14-web AC-2)`, async ({
    page,
  }) => {
    await openProgress(page, locale);
    const { columns } = messages[locale].goals.details.history;
    const names = [
      messages[locale].contributions.list.columns.goal,
      columns.progress,
      columns.change,
    ];

    for (const width of [320, 639, 640, 768]) {
      await page.setViewportSize({ width, height: 720 });
      for (const name of names) {
        const header = table(page, locale).getByRole('columnheader', { name, exact: true });
        await expect(header).toHaveCount(1);
        const box = await header.evaluate((element) => {
          const own = element.getBoundingClientRect().width;
          const line = element.closest('tr')!.getBoundingClientRect().width;
          return {
            isClipped: Math.min(own, line) <= 1,
            holdsText: own > 1 && element.scrollWidth <= element.clientWidth,
          };
        });
        expect(width < 640 ? box.isClipped : box.holdsText, `${name} at ${width}`).toBe(true);
      }
    }
  });

  test(`keeps the percents apart and inside the track at 320 px (${locale}) (US-08-14-web AC-5)`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await openProgress(page, locale);
    const view = table(page, locale);

    const rows = await percentsOf(view);

    expect(rows.filter(({ areApart, areInside }) => !areApart || !areInside)).toEqual([]);
    expect(rows.map(({ texts }) => texts.join(' ')).sort()).toEqual(
      ['20% 35%', '45% 55%', '0%', '40%', '100%', '0% 100%', '0% 1%', '0% 50%', '0%', '0%'].sort(),
    );
  });

  test(`places name, track and Change at every width (${locale}) (US-08-14-web AC-5)`, async ({
    page,
  }) => {
    await openProgress(page, locale);
    const view = table(page, locale);

    for (const width of [320, 639, 640, 768]) {
      await page.setViewportSize({ width, height: 720 });
      await expect(view.getByRole('rowheader', { name: LONG_NAME })).toBeVisible();
      expect(await misplaced(view, width), `at ${width}`).toEqual([]);
      const rows = await percentsOf(view);
      expect(rows.filter(({ areApart, areInside }) => !areApart || !areInside)).toEqual([]);
      await expectNothingWiderThanItsBox(section(page, locale));
    }
  });

  test(`has no horizontal scroll in Goal progress at 320 px (${locale}) (US-08-14-web AC-5)`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await openProgress(page, locale);

    await expect(table(page, locale).getByRole('rowheader')).toHaveCount(PROGRESS.length);
    await expectNoHorizontalScroll(page);
    await expectNothingWiderThanItsBox(section(page, locale));
  });
}

for (const [name, options] of [
  ['two versions', { hasTime: true, versions: 2 }],
  ['one version', { hasTime: true }],
  ['no plan', { hasTime: true, hasPlan: false }],
] as const) {
  test(`chooses the views by keyboard and leaves the section, ${name} (US-08-14-web AC-5)`, async ({
    page,
    browserName,
  }) => {
    const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
    const email = await signUp(page);
    const data = await pastWeekData(page, email, options);
    await page.goto(`/en/reflection?week=${data.weekStart}`);
    const { comparison } = en.dashboard;
    const after =
      name === 'two versions'
        ? page.getByRole('button', { name: comparison.currentVersion.replace('{version}', '2') })
        : name === 'one version'
          ? page
              .getByRole('table', { name: comparison.title })
              .getByRole('link', { name: data.goal })
          : page.getByRole('link', { name: comparison.noPlan.viewPreviousContributions });
    const byDay = button(page, text().byDay);
    const progress = button(page, text().goalProgress);
    await expect(progress).toBeVisible();
    await expect.poll(() => section(page).locator('svg rect').count()).toBeGreaterThan(0);

    await page
      .getByRole('main')
      .getByRole('link', { name: en.reflections.overview.heading })
      .focus();
    for (const pill of [byDay, button(page, text().byGoal), progress]) {
      await page.keyboard.press(tab);
      await expect(pill).toBeFocused();
    }
    for (const key of ['Enter', 'Space']) {
      await byDay.focus();
      await page.keyboard.press(key);
      await expect(days(page)).toHaveCount(7);
      await progress.focus();
      await page.keyboard.press(key);
      await expect(progress).toHaveAttribute('aria-pressed', 'true');
      await expect(progress).toBeFocused();
      await expect(table(page).getByRole('columnheader')).toHaveCount(3);
      await page.keyboard.press(tab);
      await expect(after).toBeFocused();
    }
  });
}

test('keeps Goal progress out of the URL and over no reload (US-08-14-web AC-7)', async ({
  page,
}) => {
  const data = await openWeek(page, { goals: [], times: [[0, 0, 60]] });
  await chooseProgress(page);
  await expect(page).toHaveURL(data.path);

  await page.reload();

  await expect(button(page, text().byDay)).toHaveAttribute('aria-pressed', 'true');
  await expect(button(page, text().goalProgress)).toHaveAttribute('aria-pressed', 'false');
  await expect(table(page)).toHaveCount(0);
});

/** How the text `value` of a row header is drawn: its lines, its cut and its element. */
const textIn = (header: Locator, value: string) =>
  header.evaluate((cell, wanted) => {
    const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
    let node = walker.nextNode();
    while (node && node.textContent !== wanted) node = walker.nextNode();
    const element = node!.parentElement!;
    const range = document.createRange();
    range.selectNodeContents(node!);
    const box = element.getBoundingClientRect();
    const own = cell.getBoundingClientRect();
    return {
      lines: new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size,
      isWider: element.scrollWidth > element.clientWidth,
      overflow: getComputedStyle(element).textOverflow,
      isInside: box.left >= own.left - 0.5 && box.right <= own.right + 0.5,
      width: box.width,
      top: box.top,
      bottom: box.bottom,
    };
  }, value);

/** Switches between the two tables of a page that already takes presses. */
async function switchTo(page: Page, view: 'byGoal' | 'goalProgress', locale: 'en' | 'uk') {
  await button(page, text(locale)[view], locale).click();
  const columns = view === 'byGoal' ? 8 : 3;
  await expect(table(page, locale).getByRole('columnheader')).toHaveCount(columns);
}

const CUT = { lines: 1, isWider: true, overflow: 'ellipsis', isInside: true };
const WHOLE = { lines: 1, isWider: false, isInside: true };
/** A name of 100 characters that two Goals share. */
const TWIN_NAME = 'M'.repeat(100);
const dotWidth = (header: Locator) =>
  header
    .locator('[aria-hidden="true"]')
    .evaluate((element) => element.getBoundingClientRect().width);

for (const locale of ['en', 'uk'] as const) {
  test(`keeps each name of a row on one line at every width (${locale}) (AC-7)`, async ({
    page,
  }) => {
    test.slow();
    const data = await openWeek(page, {
      goals: ['Run', LONG_NAME, TWIN_NAME],
      elsewhere: { project: LONG_PROJECT, goals: [TWIN_NAME] },
      times: [0, 1, 2, 3, 4].map((goal): Time => [goal, 0, 30]),
      locale,
    });
    const view = table(page, locale);
    const header = (name: string) => view.getByRole('rowheader', { name, exact: true });
    const withText = (value: string) => view.getByRole('rowheader').filter({ hasText: value });

    await chooseByGoal(page, locale);

    for (const width of [320, 640, 768, 1280]) {
      await test.step(`By goal at ${width} px`, async () => {
        await page.setViewportSize({ width, height: 720 });
        await switchTo(page, 'byGoal', locale);
        for (const name of [
          LONG_NAME,
          `${TWIN_NAME} (${data.project})`,
          `${TWIN_NAME} (${LONG_PROJECT})`,
        ]) {
          expect(await textIn(header(name), name)).toMatchObject(CUT);
          expect(await dotWidth(header(name))).toBe(await dotWidth(header('Run')));
        }
        expect(await textIn(header('Run'), 'Run')).toMatchObject(WHOLE);
        await expectNoHorizontalScroll(page);
      });

      await test.step(`Goal progress at ${width} px`, async () => {
        await switchTo(page, 'goalProgress', locale);
        expect(await textIn(withText(LONG_NAME), LONG_NAME)).toMatchObject(CUT);
        const twin = withText(LONG_PROJECT);
        const name = await textIn(twin, TWIN_NAME);
        const project = await textIn(twin, LONG_PROJECT);
        expect(name).toMatchObject(CUT);
        expect(project).toMatchObject(CUT);
        expect(project.top).toBeGreaterThanOrEqual(name.bottom - 1);
        expect(await textIn(header('Run'), 'Run')).toMatchObject(WHOLE);
        await expectNoHorizontalScroll(page);
      });
    }
  });

  test(`keeps a usual name whole from 1024 px (${locale}) (AC-7)`, async ({ page }) => {
    test.slow();
    const usual = 'Prepare the spring conference!';
    const email = await signUp(page);
    // The first Goal gets the time of the week, so it alone is in By goal.
    const { weekStart } = await progressWeek(page, email, [
      { name: usual, before: 20, after: 35 },
      { name: 'Fall', before: 55, after: 45 },
      { name: 'Close', before: 45, after: 46 },
      { name: 'Whole', after: 100 },
    ]);
    await page.goto(`/${locale}/reflection?week=${weekStart}`);
    const view = table(page, locale);
    const header = view.getByRole('rowheader', { name: usual, exact: true });

    await chooseByGoal(page, locale);

    for (const width of [1024, 1280]) {
      await test.step(`at ${width} px`, async () => {
        await page.setViewportSize({ width, height: 720 });
        await switchTo(page, 'byGoal', locale);
        expect(await textIn(header, usual)).toMatchObject(WHOLE);

        await switchTo(page, 'goalProgress', locale);
        const name = await textIn(header, usual);
        expect(name).toMatchObject(WHOLE);
        expect(name.width).toBeGreaterThanOrEqual(239.5);
        const rows = await percentsOf(view);
        expect(rows).toHaveLength(4);
        expect(rows.filter(({ areApart, areInside }) => !areApart || !areInside)).toEqual([]);
        await expectNoHorizontalScroll(page);
      });
    }
  });
}
