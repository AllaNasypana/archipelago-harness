import { execFile } from 'node:child_process';
import { expect, type Page, type Route } from '@playwright/test';

import en from '../src/features/i18n/messages/en.json';
import uk from '../src/features/i18n/messages/uk.json';
import { bffCall, dashboardData, type DashboardData } from './dashboard-data';

/** The BFF read of the Reflection overview, first page and next pages. */
export const WEEKS_ROUTE = '**/api/reflections/weeks*';

/**
 * Moves the account `weeks` weeks back (US-00-41-api). Call it while no signed-in page is open:
 * those poll, and the account must be idle. The email is never printed.
 */
export async function moveBackWeeks(email: string, weeks: number): Promise<void> {
  // The web `.env` is loaded here, and a set variable wins over the api's own.
  const env = { ...process.env };
  delete env.DATABASE_URL;
  const args = ['--silent', '--filter', '@archipelago/api', 'test-account:move-back'];
  await new Promise<void>((resolve, reject) => {
    execFile('pnpm', [...args, email, String(weeks)], { env }, (error, _stdout, stderr) => {
      if (!error) return resolve();
      // The error of a child process quotes its command line: only these two facts leave here.
      const line = stderr.split('\n').find((text) => text.trim() && !text.includes(email));
      reject(new Error(`move-back exited with ${error.code}: ${line ?? 'no stderr line'}`));
    });
  });
}

/** The Monday and Sunday of last week, by the api's date. */
export async function lastWeek(page: Page) {
  const { weekStart } = await bffCall(page, 'GET', '/api/weeks/today', 200);
  const day = (offset: number) => {
    const date = new Date(`${weekStart}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + offset);
    return date.toISOString().slice(0, 10);
  };
  return { weekStart: day(-7), weekEnd: day(-1) };
}

/**
 * `dashboardData`, then the account moved one week back: the data is in the returned past week. The
 * page is left blank. `beforeMove` changes the data while the week is still the current one.
 */
export async function pastWeekData(
  page: Page,
  email: string,
  options: Parameters<typeof dashboardData>[1],
  beforeMove?: (data: DashboardData) => Promise<unknown>,
) {
  const data = await dashboardData(page, options);
  await beforeMove?.(data);
  const week = await lastWeek(page);
  await page.goto('about:blank');
  await moveBackWeeks(email, 1);
  return { ...data, ...week };
}

/** Finalizes the week whose page is open, through its button and dialog. */
export async function finalizeShownWeek(page: Page, locale: 'en' | 'uk') {
  const messages = locale === 'en' ? en : uk;
  const { finalize } = messages.reflections.week;
  const action = page
    .getByRole('region', { name: finalize.label })
    .getByRole('button', { name: finalize.action });
  const dialog = page.getByRole('dialog', { name: finalize.dialog.title });
  await expect(action).toBeEnabled();
  await action.click();
  await dialog.getByRole('button', { name: finalize.action }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('heading', { level: 1 })).toContainText(messages.common.finalized);
}

/**
 * Keeps the page at `path` in its loading state: its document ends before the streamed segment that
 * holds the page title, and no script file runs.
 */
export async function holdLoading(page: Page, path: string) {
  await page.route('**/*.js*', (route) => route.abort());
  await page.route(
    (url) => url.pathname + url.search === path,
    async (route) => {
      const response = await route.fetch();
      const html = await response.text();
      const cut = html.lastIndexOf('<div hidden id="S:', html.indexOf('id="page-title"'));
      await route.fulfill({ response, body: cut < 0 ? html : html.slice(0, cut) });
    },
  );
}

/** One Contribution on a day of the week that starts on `weekStart`; `0` is Monday. */
export function addTime(
  page: Page,
  goalId: string,
  weekStart: string,
  weekday: number,
  durationMinutes: number,
) {
  const date = new Date(`${weekStart}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + weekday);
  return bffCall(page, 'POST', '/api/contributions', 201, {
    goalId,
    date: date.toISOString().slice(0, 10),
    durationMinutes,
    requestId: crypto.randomUUID(),
  });
}

/** A progress update made in this week; `version` 1 is the first one of the Goal. */
export function updateProgress(page: Page, goalId: string, progress: number, version = 1) {
  const body = { progress, note: null, version };
  return bffCall(page, 'PATCH', `/api/goals/${goalId}/progress`, 200, body);
}

/** The week `n` weeks before 2026-11-23, as the BFF answers it. */
export function pastWeek(n: number, extra: object = {}) {
  const day = (offset: number) =>
    new Date(Date.UTC(2026, 10, 23 - 7 * n + offset)).toISOString().slice(0, 10);
  return {
    weekStart: day(0),
    weekEnd: day(6),
    timeZone: 'Europe/Kyiv',
    status: 'pending',
    finalizedAt: null,
    ...extra,
  };
}

export const finalizedWeek = (n: number) =>
  pastWeek(n, { status: 'finalized', finalizedAt: '2026-11-30T23:30:00.000Z' });

export function answerWeeks(route: Route, items: object[], nextCursor: string | null = null) {
  return route.fulfill({ json: { items, nextCursor, firstWeekEnd: '2026-12-06' } });
}

export function failWeeks(route: Route) {
  return route.fulfill({ status: 500, json: { code: 'unexpected' } });
}

/** `before` is the Start of the Goal in the week, `after` its End; neither may be 0 or repeat. */
export type SeededGoal = {
  name: string;
  before?: number;
  after?: number;
  isInOtherProject?: boolean;
};

/**
 * Makes a finished week without a plan in which these Goals are reviewed: the `before` values a
 * week earlier, the `after` values in the week, then 30 minutes on Monday for every Goal without
 * `after`, or for the first Goal. Costs two moves of the account.
 */
export async function progressWeek(page: Page, email: string, goals: SeededGoal[]) {
  const move = async () => {
    await page.goto('about:blank');
    await moveBackWeeks(email, 1);
    await page.goto('/en/dashboard');
  };
  const project = async () => {
    const body = { name: `Progress project ${crypto.randomUUID()}`, priority: 'P1' };
    return (await bffCall(page, 'POST', '/api/projects', 201, body)).id!;
  };
  await page.goto('/en/dashboard');
  const projects = [await project(), await project()] as const;
  const made: (SeededGoal & { id: string })[] = [];
  for (const goal of goals) {
    const projectId = projects[goal.isInOtherProject ? 1 : 0];
    const body = { name: goal.name, projectId, priority: 'P1' };
    const { id } = await bffCall(page, 'POST', '/api/goals', 201, body);
    made.push({ ...goal, id: id! });
    if (goal.before !== undefined) await updateProgress(page, id!, goal.before);
  }
  await move();
  for (const { id, before, after } of made) {
    if (after !== undefined) {
      await updateProgress(page, id, after, before === undefined ? 1 : 2);
    }
  }
  await move();
  const { weekStart } = await lastWeek(page);
  const idle = made.filter((goal) => goal.after === undefined);
  for (const { id } of idle.length > 0 ? idle : made.slice(0, 1)) {
    await addTime(page, id, weekStart, 0, 30);
  }
  return { weekStart };
}
