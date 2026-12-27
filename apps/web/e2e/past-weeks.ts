import { execFile } from 'node:child_process';
import type { Route } from '@playwright/test';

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
