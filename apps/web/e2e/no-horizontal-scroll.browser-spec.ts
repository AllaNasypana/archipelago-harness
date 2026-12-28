import { expect, test, type Locator, type Page, type Route } from '@playwright/test';

import en from '../src/features/i18n/messages/en.json';
import uk from '../src/features/i18n/messages/uk.json';
import { ANSWERS_ROUTE, raiseConflict } from './answers-conflict';
import { bffCall, dashboardData, previousWeekTime } from './dashboard-data';
import {
  answerWeeks,
  failWeeks,
  finalizedWeek,
  finalizeShownWeek,
  holdLoading,
  lastWeek,
  moveBackWeeks,
  pastWeek,
  pastWeekData,
  updateProgress,
  WEEKS_ROUTE,
} from './past-weeks';
import { signUp } from './sign-up';

const bannerTitles = { en: en.auth.unverifiedBanner.title, uk: uk.auth.unverifiedBanner.title };

const messages = { en, uk };

test.use({ viewport: { width: 320, height: 640 } });

type PastWeekSeed = [Parameters<typeof pastWeekData>[2], Parameters<typeof pastWeekData>[3]?];

async function expectNoHorizontalScroll(page: Page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));

  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
}

/** The card hides its overflow, so a cut-off column never makes the page scroll. */
async function expectFitsItsCard(table: Locator) {
  const { scrollWidth, clientWidth } = await table.locator('..').evaluate((card) => ({
    scrollWidth: card.scrollWidth,
    clientWidth: card.clientWidth,
  }));

  expect(scrollWidth, 'the table is wider than its card').toBeLessThanOrEqual(clientWidth);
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

for (const locale of ['en', 'uk'] as const) {
  // 768 px: all four columns stand beside the sidebar.
  for (const width of [320, 768]) {
    test(`Dashboard comparison of two versions has no horizontal scroll at ${width} px (${locale}) (US-07-02-web AC-1, AC-2)`, async ({
      page,
    }) => {
      const { comparison } = messages[locale].dashboard;
      const { aboutRounding } = messages[locale].focus.comparison;
      await page.setViewportSize({ width, height: 640 });
      await signUp(page);
      await dashboardData(page, { hasTime: true, versions: 2 });
      await page.goto(`/${locale}/dashboard`);
      const table = page.getByRole('table', { name: comparison.title });
      await expect(table).toBeVisible();
      await expectNoHorizontalScroll(page);
      await expectFitsItsCard(table);

      const original = page.getByRole('button', {
        name: comparison.originalVersion.replace('{version}', '1'),
      });
      await original.click();
      await expect(original).toHaveAttribute('aria-pressed', 'true');
      await expectNoHorizontalScroll(page);
      await expectFitsItsCard(table);

      const rounding = table.getByRole('button', { name: aboutRounding });
      // A click that scrolls first reports the scroll after it, and a scroll closes the Tooltip.
      await rounding.scrollIntoViewIfNeeded();
      await rounding.click();
      const tooltip = page.getByRole('tooltip');
      await expect(tooltip).toBeVisible();
      // The visible bubble is the parent of the hidden node that holds the role.
      const box = (await tooltip.locator('..').boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
      await expectNoHorizontalScroll(page);
    });
  }

  for (const hasTime of [true, false]) {
    const state = hasTime ? 'with time' : 'without time';

    test(`Dashboard without a plan ${state} has no horizontal scroll at 320 px (${locale}) (US-07-02-web AC-5)`, async ({
      page,
    }) => {
      const { dashboard, focus } = messages[locale];
      await signUp(page);
      await dashboardData(page, { hasTime, hasPlan: false });
      await page.goto(`/${locale}/dashboard`);
      if (hasTime) {
        const section = page.getByRole('region', { name: dashboard.comparison.title });
        await expect(section.getByRole('link', { name: focus.plan.empty.create })).toBeVisible();
        const view = dashboard.comparison.noPlan.viewContributions;
        await expect(section.getByRole('link', { name: view })).toBeVisible();
      } else {
        await expect(
          page.getByRole('heading', { level: 2, name: dashboard.empty.ready.title }),
        ).toBeVisible();
      }
      await expectNoHorizontalScroll(page);
    });
  }
}

for (const locale of ['en', 'uk'] as const) {
  test(`Dashboard Focus Goals show every value once at every width (${locale}) (US-07-03-web AC-1)`, async ({
    page,
  }) => {
    await signUp(page);
    const data = await dashboardData(page, { hasTime: true, versions: 2 });
    await page.goto(`/${locale}/dashboard`);
    const { dashboard, goals } = messages[locale];
    const text = dashboard.focusGoals;
    const nameOf = (version: number) =>
      `${text.title} ${text.version.replace('{version}', String(version))}`;
    const versionPill = (template: string, version: number) =>
      page.getByRole('button', { name: template.replace('{version}', String(version)) });
    const duration = messages[locale].common.duration.hoursMinutes
      .replace('{hours}', '1')
      .replace('{minutes}', '30');
    const timesLine = (label: string) =>
      text.timeLine.replace('{label}', label).replace('{duration}', duration);
    const count = (all: string, part: string) => all.split(part).length - 1;

    for (const width of [320, 640, 768, 1024, 1280]) {
      await page.setViewportSize({ width, height: 640 });
      await versionPill(dashboard.comparison.currentVersion, 2).click();
      const current = page.getByRole('table', { name: nameOf(2) });
      await expect(current).toBeVisible();
      await expectNoHorizontalScroll(page);
      await expectFitsItsCard(current);

      await versionPill(dashboard.comparison.originalVersion, 1).click();
      const table = page.getByRole('table', { name: nameOf(1) });
      await expect(table).toBeVisible();
      await expectNoHorizontalScroll(page);
      await expectFitsItsCard(table);

      const header = (name: string) => table.getByRole('columnheader', { name, exact: true });
      await expect(header(text.weekTime.current)).toBeVisible({ visible: width >= 640 });
      await expect(header(text.allTime)).toBeVisible({ visible: width >= 640 });
      await expect(header(goals.list.columns.priority)).toBeVisible({ visible: width >= 1024 });
      await expect(header(goals.list.columns.project)).toBeVisible({ visible: width >= 1280 });

      for (const name of [data.goal, data.secondGoal]) {
        const row = table.getByRole('row').filter({ hasText: name });
        // `innerText` leaves out what is not displayed.
        const shown = await row.innerText();
        expect(count(shown, data.project), `Project at ${width}`).toBe(1);
        expect(count(shown, 'P1'), `Priority at ${width}`).toBe(1);
        expect(shown.match(/\b0%/g), `Progress at ${width}`).toHaveLength(1);
        expect(count(shown, duration), `both times at ${width}`).toBe(2);
        for (const label of [text.weekTime.current, text.allTime]) {
          expect(count(shown, timesLine(label)), `${label} line at ${width}`).toBe(
            width < 640 ? 1 : 0,
          );
        }
        await expect(row.locator('progress')).toBeVisible({ visible: width >= 1024 });
      }
    }
  });
}

for (const locale of ['en', 'uk'] as const) {
  test(`Add Contribution opened by the link has no horizontal scroll at 320 px (${locale}) (US-07-04-web AC-1)`, async ({
    page,
  }) => {
    await signUp(page);
    await dashboardData(page, { hasTime: false, hasPlan: false });
    await page.goto(`/${locale}/contributions?dialog=add`);
    await expect(
      page.getByRole('dialog', { name: messages[locale].contributions.add.action }),
    ).toBeVisible();
    await expectNoHorizontalScroll(page);
  });
}

for (const locale of ['en', 'uk'] as const) {
  const openInsights = async (page: Page, options: Parameters<typeof dashboardData>[1]) => {
    await signUp(page);
    await dashboardData(page, options);
    await page.goto(`/${locale}/dashboard`);
    const { insights } = messages[locale].dashboard;
    const section = page.getByRole('region', { name: insights.title });
    await expect(section).toBeVisible();
    return section;
  };

  test(`Dashboard insights with both links have no horizontal scroll at 320 px (${locale}) (US-07-05-web AC-4)`, async ({
    page,
  }) => {
    const section = await openInsights(page, { hasTime: false, plannedAttention: 60 });
    const { contributions, focus } = messages[locale];
    await expect(section.getByRole('link', { name: contributions.add.action })).toBeVisible();
    await expect(section.getByRole('link', { name: focus.plan.edit })).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test(`Dashboard without an insight has no horizontal scroll at 320 px (${locale}) (US-07-05-web AC-3)`, async ({
    page,
  }) => {
    const section = await openInsights(page, { hasTime: true });
    const { insights } = messages[locale].dashboard;
    await expect(section.getByText(insights.none.current)).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test(`Dashboard insights of two versions have no horizontal scroll at 320 px (${locale}) (US-07-05-web AC-1)`, async ({
    page,
  }) => {
    const section = await openInsights(page, { hasTime: true, versions: 2 });
    const { comparison, insights } = messages[locale].dashboard;
    const unplanned = section.getByText(insights.unplannedAttention.title, { exact: true });
    // Current: Unplanned Attention and one deviation; Original: two deviations.
    await expect(section.getByRole('listitem')).toHaveCount(2);
    await expect(unplanned).toBeVisible();
    await expectNoHorizontalScroll(page);

    const original = page.getByRole('button', {
      name: comparison.originalVersion.replace('{version}', '1'),
    });
    await original.click();
    await expect(original).toHaveAttribute('aria-pressed', 'true');
    await expect(section.getByRole('listitem')).toHaveCount(2);
    await expect(unplanned).toHaveCount(0);
    await expectNoHorizontalScroll(page);
  });
}

for (const locale of ['en', 'uk'] as const) {
  test(`Dashboard without a plan and without an eligible Goal has no horizontal scroll at 320 px (${locale}) (US-07-06-web AC-1)`, async ({
    page,
  }) => {
    await signUp(page);
    const { goalId } = await dashboardData(page, { hasTime: true, hasPlan: false });
    await bffCall(page, 'POST', `/api/goals/${goalId}/archive`, 200);
    await page.goto(`/${locale}/dashboard`);

    await expect(
      page.getByRole('link', { name: messages[locale].contributions.list.noGoal.action }),
    ).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  const createProject = (page: Page, name: string) =>
    bffCall(page, 'POST', '/api/projects', 201, { name, priority: 'P1' });
  // The longest name a Project may have, with no place to break it.
  const longName = () => crypto.randomUUID().replaceAll('-', '').padEnd(100, 'W');

  const states: {
    state: string;
    ac: string;
    seed: (page: Page) => Promise<unknown>;
    title: () => string;
  }[] = [
    {
      state: 'noProject',
      ac: 'AC-3',
      seed: async () => {},
      title: () => messages[locale].dashboard.empty.noProject.title,
    },
    {
      state: 'oneProject',
      ac: 'AC-4',
      seed: (page) => createProject(page, longName()),
      // The name is random, so the title is matched by the text after it.
      title: () => messages[locale].dashboard.empty.oneProject.title.split('{project}')[1]!,
    },
    {
      state: 'severalProjects',
      ac: 'AC-4',
      seed: async (page) => {
        await createProject(page, 'First area');
        await createProject(page, 'Second area');
      },
      title: () => {
        const { title } = messages[locale].dashboard.empty.severalProjects;
        return (
          locale === 'uk' ? uk.dashboard.empty.severalProjects.title.few : title.other
        ).replace('{count}', '2');
      },
    },
    {
      state: 'noActiveGoals',
      ac: 'AC-5',
      seed: async (page) => {
        const { goalId } = await dashboardData(page, { hasTime: false, hasPlan: false });
        await bffCall(page, 'POST', `/api/goals/${goalId}/archive`, 200);
      },
      title: () => messages[locale].dashboard.empty.noActiveGoals.title,
    },
    {
      state: 'noActiveProjects',
      ac: 'AC-5',
      seed: async (page) => {
        const { id } = await createProject(page, 'Old area');
        await bffCall(page, 'POST', `/api/projects/${id}/archive`, 200);
      },
      title: () => messages[locale].dashboard.empty.noActiveProjects.title,
    },
  ];

  for (const { state, ac, seed, title } of states) {
    test(`Empty Dashboard ${state} has no horizontal scroll at 320 px (${locale}) (US-07-06-web ${ac})`, async ({
      page,
    }) => {
      await signUp(page);
      await seed(page);
      await page.goto(`/${locale}/dashboard`);

      await expect(page.getByRole('heading', { level: 2, name: title() })).toBeVisible();
      await expectNoHorizontalScroll(page);
    });
  }
}

for (const locale of ['en', 'uk'] as const) {
  for (const hasTime of [true, false]) {
    const state = hasTime ? 'with time' : 'without time';

    test(`Dashboard before the first week of use ${state} has no horizontal scroll at 320 px (${locale}) (US-07-07-web AC-3, AC-4)`, async ({
      page,
    }) => {
      await signUp(page);
      const { goalId } = await dashboardData(page, { hasTime: false, hasPlan: false });
      if (hasTime) await previousWeekTime(page, goalId);
      await page.goto(`/${locale}/dashboard?period=previous`);
      const { dashboard } = messages[locale];
      await expect(page.getByRole('region', { name: dashboard.summary.label })).toBeVisible();

      await expect(page.getByText(dashboard.pastWeek.beforeFirstWeek)).toBeVisible();
      const section = page.getByRole('region', { name: dashboard.comparison.title });
      if (hasTime) {
        const name = dashboard.comparison.noPlan.viewPreviousContributions;
        await expect(section.getByRole('link', { name })).toBeVisible();
      } else {
        await expect(section.getByRole('link')).toHaveCount(0);
      }
      await expectNoHorizontalScroll(page);
    });
  }
}

for (const locale of ['en', 'uk'] as const) {
  const { overview } = messages[locale].reflections;
  const { loadMore } = messages[locale].common;

  test(`Reflection overview, Load more and its failure have no horizontal scroll at 320 px (${locale}) (US-08-01-web AC-7)`, async ({
    page,
  }) => {
    await signUp(page);
    const next = Promise.withResolvers<void>();
    await page.route(WEEKS_ROUTE, async (route) => {
      if (!route.request().url().includes('cursor=')) {
        return answerWeeks(route, [pastWeek(0), finalizedWeek(1)], 'C1');
      }
      await next.promise;
      return failWeeks(route);
    });
    await page.goto(`/${locale}/reflection`);
    const table = page.getByRole('table', { name: overview.heading });
    await expect(table.getByRole('link')).toHaveCount(2);
    await expectNoHorizontalScroll(page);
    await expectFitsItsCard(table);

    const more = page.getByRole('button', { name: loadMore.label });
    await more.click();
    await expect(more).toHaveAttribute('aria-busy', 'true');
    await expectNoHorizontalScroll(page);

    next.resolve();
    await expect(page.getByRole('button', { name: loadMore.retry })).toBeVisible();
    await expect(page.getByText(overview.loadMore.failed)).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test(`Reflection in the first week has no horizontal scroll at 320 px (${locale}) (US-08-01-web AC-7)`, async ({
    page,
  }) => {
    await signUp(page);
    await page.goto(`/${locale}/reflection`);
    await expect(page.getByRole('heading', { name: overview.empty.title })).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test(`Reflection loading, load error and retrying have no horizontal scroll at 320 px (${locale}) (US-08-01-web AC-7)`, async ({
    page,
  }) => {
    await signUp(page);
    let held = Promise.withResolvers<void>();
    await page.route(WEEKS_ROUTE, async (route) => {
      await held.promise;
      await failWeeks(route);
    });
    await page.goto(`/${locale}/reflection`);
    await expect(
      page.getByRole('status').filter({ hasText: messages[locale].common.loading }),
    ).toBeVisible();
    await expectNoHorizontalScroll(page);

    held.resolve();
    const retry = page.getByRole('button', { name: overview.loadError.retry });
    await expect(page.getByRole('heading', { name: overview.loadError.title })).toBeVisible();
    await expectNoHorizontalScroll(page);

    held = Promise.withResolvers();
    await retry.click();
    await expect(retry).toHaveAttribute('aria-busy', 'true');
    await expectNoHorizontalScroll(page);
    held.resolve();
    await expect(retry).not.toHaveAttribute('aria-busy');
  });

  test(`Reflection table fits its card and shows each value once at every width (${locale}) (US-08-01-web AC-1, AC-7)`, async ({
    page,
  }) => {
    await signUp(page);
    // A week over two years, the longest range a row can hold.
    const overYears = pastWeek(0, { weekStart: '2026-12-28', weekEnd: '2027-01-03' });
    await page.route(WEEKS_ROUTE, (route) => answerWeeks(route, [overYears, finalizedWeek(1)]));
    await page.goto(`/${locale}/reflection`);
    const table = page.getByRole('table', { name: overview.heading });
    const rows = table.locator('tbody tr');
    const badges = [overview.pending, messages[locale].common.finalized];

    for (const width of [320, 640, 768]) {
      await page.setViewportSize({ width, height: 640 });
      await expect(rows).toHaveCount(2);
      await expectNoHorizontalScroll(page);
      await expectFitsItsCard(table);
      for (const [index, badge] of badges.entries()) {
        const shown = rows.nth(index).getByText(badge, { exact: true }).filter({ visible: true });
        await expect(shown, `badge of row ${index + 1} at ${width}`).toHaveCount(1);
      }
      const time = rows.nth(1).locator('time').filter({ visible: true });
      await expect(time, `time at ${width}`).toHaveCount(1);
    }
  });
}

for (const locale of ['en', 'uk'] as const) {
  const { dashboard, contributions, focus, common, goals, reflections } = messages[locale];
  const { comparison, summary } = dashboard;
  const { goalProgress } = reflections.week;
  const progressOf = (page: Page) => page.getByRole('region', { name: goalProgress.title });
  const expectProgressFits = async (page: Page) => {
    const table = progressOf(page).getByRole('table', { name: goalProgress.title });
    await expect(table).toBeVisible();
    await expectNoHorizontalScroll(page);
    await expectFitsItsCard(table);
  };

  /** A past week made through the application, opened at 320 px. */
  const openWeek = async (page: Page, ...[options, beforeMove]: PastWeekSeed) => {
    const email = await signUp(page);
    const data = await pastWeekData(page, email, options, beforeMove);
    await page.goto(`/${locale}/reflection?week=${data.weekStart}`);
    await expect(page.getByRole('region', { name: summary.label })).toBeVisible();
    return page.getByRole('region', { name: comparison.title });
  };

  test(`Reflection week of two versions has no horizontal scroll at 320 px (${locale}) (US-08-02-web AC-7) (US-08-03-web AC-4)`, async ({
    page,
  }) => {
    await openWeek(page, { hasTime: true, versions: 2 }, (data) =>
      updateProgress(page, data.goalId, 100),
    );
    await expectProgressFits(page);
    const table = page.getByRole('table', { name: comparison.title });
    await expect(table).toBeVisible();
    await expectNoHorizontalScroll(page);
    await expectFitsItsCard(table);

    const original = page.getByRole('button', {
      name: comparison.originalVersion.replace('{version}', '1'),
    });
    await original.click();
    await expect(original).toHaveAttribute('aria-pressed', 'true');
    await expectNoHorizontalScroll(page);
    await expectFitsItsCard(table);
    await expectProgressFits(page);
  });

  for (const hasTime of [true, false]) {
    const state = hasTime ? 'with time' : 'without time';

    test(`Reflection week without a plan ${state} has no horizontal scroll at 320 px (${locale}) (US-08-02-web AC-7) (US-08-03-web AC-4)`, async ({
      page,
    }) => {
      const section = await openWeek(page, { hasTime, hasPlan: false });
      await expect(section.getByText(summary.noPlan, { exact: true })).toBeVisible();
      await expect(section.getByRole('link')).toHaveCount(hasTime ? 1 : 0);
      await expectNoHorizontalScroll(page);
      if (hasTime) await expectProgressFits(page);
      else await expect(progressOf(page).getByText(goalProgress.empty)).toBeVisible();
      await expectNoHorizontalScroll(page);
    });
  }

  test(`Reflection week without actual data has no horizontal scroll at 320 px (${locale}) (US-08-02-web AC-7) (US-08-03-web AC-4)`, async ({
    page,
  }) => {
    const section = await openWeek(page, { hasTime: false });
    await expect(section.getByText(comparison.noTime.previous)).toBeVisible();
    await expectNoHorizontalScroll(page);
    await expectFitsItsCard(section.getByRole('table'));
    await expectProgressFits(page);
  });

  test(`Reflection week with Needs Review and an archived Project has no horizontal scroll at 320 px (${locale}) (US-08-02-web AC-7) (US-08-03-web AC-4)`, async ({
    page,
  }) => {
    const section = await openWeek(page, { hasTime: true, plannedAttention: 60 }, (data) =>
      bffCall(page, 'POST', `/api/projects/${data.projectId}/archive`, 200),
    );
    await expect(section.getByText(focus.plan.needsReview)).toBeVisible();
    await expect(section.getByText(contributions.list.restriction.projectArchived)).toBeVisible();
    await expectNoHorizontalScroll(page);
    await expectFitsItsCard(section.getByRole('table'));
    await expectProgressFits(page);
  });

  test(`Reflection week with the progress of a long name has no horizontal scroll at 320 px (${locale}) (US-08-03-web AC-4)`, async ({
    page,
  }) => {
    // The longest name a Goal may have, with no place to break it.
    const name = crypto.randomUUID().replaceAll('-', '').padEnd(100, 'W');
    await openWeek(page, { hasTime: false, hasPlan: false }, async (data) => {
      const goal = await bffCall(page, 'POST', '/api/goals', 201, {
        name,
        projectId: data.projectId,
        priority: 'P1',
      });
      await updateProgress(page, goal.id!, 100);
    });

    await expect(progressOf(page).getByRole('link', { name })).toBeVisible();
    await expectProgressFits(page);
  });

  test(`Reflection Goal Progress shows each value once at every width (${locale}) (US-08-03-web AC-4)`, async ({
    page,
  }) => {
    await openWeek(page, { hasTime: true }, (data) => updateProgress(page, data.goalId, 40));
    const progress = progressOf(page);
    const header = (name: string) => progress.getByRole('columnheader', { name, exact: true });
    const line = progress.getByRole('rowheader').getByText(goalProgress.start, { exact: true });

    for (const width of [320, 640, 768]) {
      await page.setViewportSize({ width, height: 640 });
      await expect(
        header(goals.details.history.columns.change),
        `Change at ${width}`,
      ).toBeVisible();
      if (width < 640) {
        await expect(line, `line at ${width}`).toBeVisible();
        for (const name of [goalProgress.start, goalProgress.end]) {
          await expect(header(name), `${name} column at ${width}`).toBeHidden();
        }
      } else {
        await expect(line, `line at ${width}`).toBeHidden();
        for (const name of [goalProgress.start, goalProgress.end]) {
          await expect(header(name), `${name} column at ${width}`).toBeVisible();
        }
      }
      await expectProgressFits(page);
    }
  });

  test(`Reflection week loading has no horizontal scroll at 320 px (${locale}) (US-08-02-web AC-7)`, async ({
    page,
  }) => {
    const email = await signUp(page);
    const { weekStart } = await lastWeek(page);
    await page.goto('about:blank');
    await moveBackWeeks(email, 1);
    const path = `/${locale}/reflection?week=${weekStart}`;
    await holdLoading(page, path);

    await page.goto(path);

    await expect(page.getByRole('status').filter({ hasText: common.loading })).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(0);
    await expectNoHorizontalScroll(page);
  });
}

for (const locale of ['en', 'uk'] as const) {
  const { common, reflections } = messages[locale];
  const text = reflections.week.answers;

  test(`Your Reflection has no horizontal scroll at 320 px in any state (${locale}) (US-08-06-web NFR-006)`, async ({
    page,
  }) => {
    const email = await signUp(page);
    const { weekStart } = await lastWeek(page);
    await page.goto('about:blank');
    await moveBackWeeks(email, 1);
    const fail = { status: 500, json: { code: 'unexpected' } };
    const loaded = Promise.withResolvers<void>();
    await page.route(ANSWERS_ROUTE, async (request) => {
      await loaded.promise;
      await request.fulfill(fail);
    });
    await page.goto(`/${locale}/reflection?week=${weekStart}`);
    const section = page.getByRole('region', { name: text.title });

    await expect(section.getByRole('status').filter({ hasText: common.loading })).toBeVisible();
    await expectNoHorizontalScroll(page);

    loaded.resolve();
    await expect(section.getByText(text.loadErrorTitle)).toBeVisible();
    await expectNoHorizontalScroll(page);

    await page.unroute(ANSWERS_ROUTE);
    await section.getByRole('button', { name: reflections.overview.loadError.retry }).click();
    const box = section.getByRole('textbox', { name: text.wentWell, exact: true });
    const saved = Promise.withResolvers<void>();
    await page.route(ANSWERS_ROUTE, async (request) => {
      if (request.request().method() === 'PUT') await saved.promise;
      await request.continue();
    });
    // A word with no place to break it, up to the limit.
    await box.fill('W'.repeat(2000));
    await expect(section.getByText(text.saving, { exact: true })).toBeVisible();
    await expect(section.getByText(text.limitReached)).toBeVisible();
    await expectNoHorizontalScroll(page);

    await box.blur();
    saved.resolve();
    await expect(section.getByText(text.saved, { exact: true })).toBeVisible();
    await expectNoHorizontalScroll(page);

    await page.unroute(ANSWERS_ROUTE);
    await page.route(ANSWERS_ROUTE, (request) =>
      request.request().method() === 'PUT' ? request.fulfill(fail) : request.continue(),
    );
    await box.fill('failed');
    await expect(section.getByRole('button', { name: text.retry })).toBeVisible();
    await expect(section.getByText(text.saveFailed, { exact: true })).toBeVisible();
    await expectNoHorizontalScroll(page);

    await page.unroute(ANSWERS_ROUTE);
    const refused = { status: 409, json: { code: 'week_finalized' } };
    await page.route(ANSWERS_ROUTE, (request) =>
      request.request().method() === 'PUT' ? request.fulfill(refused) : request.continue(),
    );
    await box.fill('locked');
    await expect(section.getByText(text.finalizedTitle, { exact: true })).toBeVisible();
    await expect(box).not.toBeEditable();
    await expectNoHorizontalScroll(page);
  });
}

for (const locale of ['en', 'uk'] as const) {
  const text = messages[locale].reflections.week.answers;

  test(`Your Reflection in a draft conflict has no horizontal scroll at 320 px (${locale}) (US-08-07-web NFR-006)`, async ({
    page,
  }) => {
    const email = await signUp(page);
    const { weekStart } = await lastWeek(page);
    await page.goto('about:blank');
    await moveBackWeeks(email, 1);
    await page.goto(`/${locale}/reflection?week=${weekStart}`);
    const section = page.getByRole('region', { name: text.title });
    const box = section.getByRole('textbox', { name: text.wentWell, exact: true });
    const load = section.getByRole('button', { name: text.conflict.load });
    const expectLabelInside = async () => {
      const size = await load.evaluate((button) => ({
        width: button.scrollWidth - button.clientWidth,
        height: button.scrollHeight - button.clientHeight,
      }));
      expect(size.width, 'the label is wider than the button').toBeLessThanOrEqual(0);
      expect(size.height, 'the label is taller than the button').toBeLessThanOrEqual(0);
    };
    await expect(box).toBeEditable();
    await raiseConflict(page, weekStart, box, 'typed here');

    await expect(load).toBeVisible();
    await expectNoHorizontalScroll(page);
    await expectLabelInside();

    const held = Promise.withResolvers<void>();
    await page.route(ANSWERS_ROUTE, async (route) => {
      await held.promise;
      await route.fulfill({ status: 500, json: { code: 'unexpected' } });
    });
    await load.click();
    await expect(load).toHaveAttribute('aria-busy', 'true');
    await expectNoHorizontalScroll(page);
    await expectLabelInside();

    held.resolve();
    const toast = page.locator('[data-sonner-toast]').filter({ hasText: text.conflict.loadFailed });
    await expect(toast).toBeVisible();
    await expect(async () => {
      const bounds = (await toast.boundingBox())!;
      expect(bounds.x).toBeGreaterThanOrEqual(0);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(320);
    }).toPass();
    await expectNoHorizontalScroll(page);
  });
}

for (const locale of ['en', 'uk'] as const) {
  const { common, reflections } = messages[locale];
  const { answers, finalize } = reflections.week;
  const fail = { status: 500, json: { code: 'unexpected' } };
  const open = async (page: Page) => {
    const email = await signUp(page);
    const { weekStart } = await lastWeek(page);
    await page.goto('about:blank');
    await moveBackWeeks(email, 1);
    return {
      weekStart,
      path: `/${locale}/reflection?week=${weekStart}`,
      row: page.getByRole('region', { name: finalize.label }),
      box: page.getByRole('textbox', { name: answers.wentWell, exact: true }),
    };
  };
  const expectLine = async (page: Page, line: string) => {
    await expect(page.getByRole('region', { name: finalize.label }).getByText(line)).toBeVisible();
    await expectNoHorizontalScroll(page);
  };

  test(`Finalize row and dialog have no horizontal scroll at 320 px (${locale}) (US-08-09-web NFR-006)`, async ({
    page,
  }) => {
    const { path, row, box } = await open(page);
    const loaded = Promise.withResolvers<void>();
    await page.route(ANSWERS_ROUTE, async (route) => {
      await loaded.promise;
      await route.continue();
    });
    await page.goto(path);
    await expectLine(page, finalize.loading);
    loaded.resolve();
    await expectLine(page, finalize.ready);
    await page.unroute(ANSWERS_ROUTE);

    const saved = Promise.withResolvers<void>();
    await page.route(ANSWERS_ROUTE, async (route) => {
      if (route.request().method() !== 'PUT') return route.continue();
      await saved.promise;
      await route.fulfill(fail);
    });
    await box.fill('typed');
    await expectLine(page, finalize.saving);
    saved.resolve();
    await expectLine(page, finalize.failed);
    await page.unroute(ANSWERS_ROUTE);
    await page.getByRole('button', { name: answers.retry }).click();
    await expectLine(page, finalize.ready);

    const finalized = Promise.withResolvers<void>();
    await page.route('**/api/reflections/weeks/*/finalize', async (route) => {
      await finalized.promise;
      await route.fulfill(fail);
    });
    await expect(row.getByRole('button', { name: finalize.action })).toBeEnabled();
    await row.getByRole('button', { name: finalize.action }).click();
    const dialog = page.getByRole('dialog', { name: finalize.dialog.title });
    await expect(dialog).toBeVisible();
    await expectNoHorizontalScroll(page);
    await dialog.getByRole('button', { name: finalize.action }).click();
    await expect(
      dialog.getByRole('status').filter({ hasText: finalize.dialog.finalizing }),
    ).toHaveCount(1);
    await expectNoHorizontalScroll(page);
    finalized.resolve();
    await expect(dialog).toBeHidden();
    await expect(
      page.getByRole('alert').filter({ hasText: finalize.outcome.failedTitle }),
    ).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test(`Finalization outcomes have no horizontal scroll at 320 px (${locale}) (US-08-10-web NFR-006)`, async ({
    page,
    context,
  }) => {
    test.setTimeout(90_000);
    const { path, row, box } = await open(page);
    const { outcome } = finalize;
    const calls: Route[] = [];
    await page.route('**/api/reflections/weeks/*/finalize', (route) => {
      calls.push(route);
    });
    const nextCall = async () => {
      await expect.poll(() => calls.length).toBeGreaterThan(0);
      return calls.shift()!;
    };
    const confirm = async () => {
      await row.getByRole('button', { name: finalize.action }).click();
      await page
        .getByRole('dialog', { name: finalize.dialog.title })
        .getByRole('button', { name: finalize.action })
        .click();
      return nextCall();
    };
    const retry = async () => {
      await row.getByRole('button', { name: finalize.retry }).click();
      return nextCall();
    };
    const expectOutcome = async (text: string) => {
      // After a reconnect the page waits some seconds before it reads again.
      await expect(page.getByRole('alert').filter({ hasText: text })).toBeVisible({
        timeout: 15_000,
      });
      await expectNoHorizontalScroll(page);
    };
    const refusal = { status: 409, json: { code: 'week_review_changed' } };
    await page.goto(path);
    await expect(box).toBeEditable();

    await (await confirm()).fulfill(refusal);
    await expectOutcome(outcome.changedText);
    await (await confirm()).fulfill(fail);
    await expectOutcome(outcome.failedText);

    const busy = await retry();
    await expect(row.getByRole('button', { name: finalize.retry })).toHaveAttribute(
      'aria-busy',
      'true',
    );
    await expectNoHorizontalScroll(page);
    await context.setOffline(true);
    await busy.abort();
    await expectOutcome(outcome.uncheckedText);
    await context.setOffline(false);
    await expectOutcome(outcome.failedText);

    const refusedOffline = await retry();
    await context.setOffline(true);
    await refusedOffline.fulfill(refusal);
    await expectOutcome(outcome.changedOfflineText);
    await context.setOffline(false);
    await expectOutcome(outcome.changedText);

    await page.route(ANSWERS_ROUTE, (route) => route.fulfill(fail));
    await (await confirm()).fulfill(refusal);
    await expect(page.getByText(answers.loadErrorTitle)).toBeVisible();
    await expectOutcome(outcome.changedText);
  });

  test(`Finalize row in a conflict has no horizontal scroll at 320 px (${locale}) (US-08-09-web NFR-006)`, async ({
    page,
  }) => {
    const { weekStart, path, box } = await open(page);
    await page.goto(path);
    await expect(box).toBeEditable();

    await raiseConflict(page, weekStart, box, 'typed here');

    await expectLine(page, finalize.conflict);
  });

  for (const content of ['a long answer', 'no plan and no answers'] as const) {
    test(`A finalized week with ${content} has no horizontal scroll at 320 px (${locale}) (US-08-09-web NFR-006)`, async ({
      page,
    }) => {
      const { path, row, box } = await open(page);
      await page.goto(path);
      await expect(box).toBeEditable();
      // A word with no place to break it, up to the limit.
      const text = content === 'a long answer' ? 'W'.repeat(2000) : '';
      if (text) {
        await box.fill(text);
        await box.blur();
        await expect(page.getByText(answers.saved, { exact: true })).toBeVisible();
      }

      await expect(row.getByRole('button', { name: finalize.action })).toBeEnabled();
      await row.getByRole('button', { name: finalize.action }).click();
      await page
        .getByRole('dialog', { name: finalize.dialog.title })
        .getByRole('button', { name: finalize.action })
        .click();

      await expect(page.getByRole('heading', { level: 1 })).toContainText(common.finalized);
      await expect(page.getByText(text || answers.noAnswer, { exact: true }).first()).toBeVisible();
      await expectNoHorizontalScroll(page);
    });
  }
}

for (const locale of ['en', 'uk'] as const) {
  for (const hasPlan of [true, false]) {
    const state = hasPlan ? 'with a plan' : 'without a plan';

    test(`Dashboard of a week ${state}, before and after it is finalized, has no horizontal scroll at 320 px (${locale}) (US-08-11-web AC-1, AC-2)`, async ({
      page,
    }) => {
      const { dashboard } = messages[locale];
      const summary = page.getByRole('region', { name: dashboard.summary.label });
      const viewPlan = page.getByRole('link', { name: dashboard.viewPlan });
      const reviewWeek = page.getByRole('link', { name: dashboard.reviewWeek });
      const email = await signUp(page);
      await pastWeekData(page, email, { hasTime: true, hasPlan });
      await page.goto(`/${locale}/dashboard?period=previous`);

      await expect(summary).toBeVisible();
      await expect(reviewWeek).toBeVisible();
      await expect(viewPlan).toHaveCount(hasPlan ? 1 : 0);
      await expectNoHorizontalScroll(page);

      await reviewWeek.click();
      await finalizeShownWeek(page, locale);
      await page.goto(`/${locale}/dashboard?period=previous`);

      await expect(
        page.getByText(dashboard.pastWeek.finalized.title, { exact: true }),
      ).toBeVisible();
      await expect(reviewWeek).toHaveCount(0);
      await expect(viewPlan).toHaveCount(hasPlan ? 1 : 0);
      await expectNoHorizontalScroll(page);
    });
  }
}

for (const locale of ['en', 'uk'] as const) {
  const { page: text } = messages[locale].focus;
  const banner = (page: Page, title: string) => page.getByRole('status').filter({ hasText: title });

  test(`Weekly Focus of a past week, before and after it is finalized, has no horizontal scroll at 320 px (${locale}) (US-08-12-web AC-1, AC-2)`, async ({
    page,
  }) => {
    const email = await signUp(page);
    const { weekStart } = await pastWeekData(page, email, { hasTime: false });
    const path = `/${locale}/weekly-focus?week=${weekStart}`;
    await page.goto(path);
    const past = banner(page, text.pastBanner.title);
    const link = past.getByRole('link', { name: text.pastBanner.review });
    await expect(link).toHaveCount(1);
    await expectNoHorizontalScroll(page);

    await link.click();
    await finalizeShownWeek(page, locale);
    await page.goto(path);

    const finalized = banner(page, text.finalizedBanner.title);
    await expect(finalized).toBeVisible();
    await expect(finalized.getByRole('link')).toHaveCount(0);
    await expectNoHorizontalScroll(page);
  });

  test(`Weekly Focus before the first week of use has no link and no horizontal scroll at 320 px (${locale}) (US-08-12-web AC-2)`, async ({
    page,
  }) => {
    await signUp(page);
    const { weekStart } = await lastWeek(page);
    await page.goto(`/${locale}/weekly-focus?week=${weekStart}`);

    const past = banner(page, text.pastBanner.title);
    await expect(past).toBeVisible();
    await expect(past.getByRole('link')).toHaveCount(0);
    await expectNoHorizontalScroll(page);
  });
}
