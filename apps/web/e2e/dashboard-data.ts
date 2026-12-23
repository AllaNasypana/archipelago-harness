import type { Page } from '@playwright/test';

type Options = {
  hasTime: boolean;
  /** `false`: no weekly plan. */
  hasPlan?: boolean;
  /** `2`: version 1 also plans a second Goal with time, which version 2 drops. */
  versions?: 1 | 2;
  /** Planned Attention of the one-Goal plan; under 100 leaves the plan underallocated. */
  plannedAttention?: number;
};
export type DashboardData = { goalId: string; goal: string; secondGoal: string; project: string };

/**
 * Creates, from the signed-in page, a Project, a Goal and this week's confirmed plan on it, with
 * one Contribution of 90 minutes per planned Goal when asked.
 */
export async function dashboardData(page: Page, options: Options): Promise<DashboardData> {
  return page.evaluate(async (chosen) => {
    const { hasTime, hasPlan = true, versions = 1, plannedAttention = 100 } = chosen;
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

    const projectName = `Dashboard project ${unique}`;
    const project = await call('POST', '/api/projects', 201, {
      name: projectName,
      priority: 'P1',
    });
    const createGoal = (name: string) =>
      call('POST', '/api/goals', 201, { name, projectId: project.id, priority: 'P1' });
    const data = {
      project: projectName,
      goal: `Dashboard goal ${unique}`,
      secondGoal: `Second goal ${unique}`,
    };
    const goal = await createGoal(data.goal);
    const second = versions === 2 ? await createGoal(data.secondGoal) : null;
    // The api's date, not the browser's clock.
    const { today, weekStart } = await call('GET', '/api/weeks/today', 200);
    if (hasPlan) {
      await call('POST', `/api/focus/plans/${weekStart}`, 201, {
        version: 0,
        goals: second
          ? [
              { goalId: goal.id, plannedAttention: 60 },
              { goalId: second.id, plannedAttention: 40 },
            ]
          : [{ goalId: goal.id, plannedAttention }],
      });
    }
    for (const planned of hasTime ? [goal, second] : []) {
      if (!planned) continue;
      await call('POST', '/api/contributions', 201, {
        goalId: planned.id,
        date: today,
        durationMinutes: 90,
        requestId: crypto.randomUUID(),
      });
    }
    if (second) {
      await call('PUT', `/api/focus/plans/${weekStart}`, 200, {
        version: 1,
        goals: [{ goalId: goal.id, plannedAttention: 100 }],
      });
    }
    return { goalId: goal.id!, ...data };
  }, options);
}
