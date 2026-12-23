import type { Page } from '@playwright/test';

/**
 * Creates, from the signed-in page, a Project, a Goal and this week's confirmed plan of 100% on it,
 * with one Contribution when asked.
 */
export async function dashboardData(page: Page, { hasTime }: { hasTime: boolean }): Promise<void> {
  await page.evaluate(async (withTime) => {
    const unique = crypto.randomUUID();

    async function call(method: string, path: string, expected: number, body?: unknown) {
      const response = await fetch(path, {
        method,
        headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      if (response.status !== expected) {
        throw new Error(`${method} ${path} answered ${response.status}, expected ${expected}`);
      }
      // A confirmed plan answers 201 with no body.
      const text = await response.text();
      return (text ? JSON.parse(text) : {}) as Record<string, string>;
    }

    const project = await call('POST', '/api/projects', 201, {
      name: `Dashboard project ${unique}`,
      priority: 'P1',
    });
    const goal = await call('POST', '/api/goals', 201, {
      name: `Dashboard goal ${unique}`,
      projectId: project.id,
      priority: 'P1',
    });
    // The api's date, not the browser's clock.
    const { today, weekStart } = await call('GET', '/api/weeks/today', 200);
    await call('POST', `/api/focus/plans/${weekStart}`, 201, {
      version: 0,
      goals: [{ goalId: goal.id, plannedAttention: 100 }],
    });
    if (!withTime) return;
    await call('POST', '/api/contributions', 201, {
      goalId: goal.id,
      date: today,
      durationMinutes: 90,
      requestId: crypto.randomUUID(),
    });
  }, hasTime);
}
