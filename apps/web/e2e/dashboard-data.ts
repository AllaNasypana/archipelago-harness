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
export type DashboardData = {
  goalId: string;
  goal: string;
  secondGoal: string;
  project: string;
  projectId: string;
};

/** One same-origin BFF call from the signed-in page, its status checked. */
export async function bffCall(
  page: Page,
  method: string,
  path: string,
  expected: number,
  body?: unknown,
): Promise<Record<string, string>> {
  return page.evaluate(
    async (request) => {
      const response = await fetch(request.path, {
        method: request.method,
        headers: request.body === undefined ? undefined : { 'Content-Type': 'application/json' },
        body: request.body === undefined ? undefined : JSON.stringify(request.body),
      });
      if (response.status !== request.expected) {
        throw new Error(
          `${request.method} ${request.path} answered ${response.status}, expected ${request.expected}`,
        );
      }
      // A confirmed plan answers 201 with no body.
      const text = await response.text();
      return (text ? JSON.parse(text) : {}) as Record<string, string>;
    },
    { method, path, expected, body },
  );
}

/** One Contribution on the last day of the previous week; returns the dates of that week. */
export async function previousWeekTime(page: Page, goalId: string) {
  const { weekStart } = await bffCall(page, 'GET', '/api/weeks/today', 200);
  const day = new Date(`${weekStart}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() - 1);
  const date = day.toISOString().slice(0, 10);
  await bffCall(page, 'POST', '/api/contributions', 201, {
    goalId,
    date,
    durationMinutes: 90,
    requestId: crypto.randomUUID(),
  });
  return bffCall(page, 'GET', `/api/weeks/of?date=${date}`, 200);
}

/**
 * Creates, from the signed-in page, a Project, a Goal and this week's confirmed plan on it, with
 * one Contribution of 90 minutes per planned Goal when asked.
 */
export async function dashboardData(page: Page, options: Options): Promise<DashboardData> {
  const { hasTime, hasPlan = true, versions = 1, plannedAttention = 100 } = options;
  const unique = crypto.randomUUID();
  const call = (method: string, path: string, expected: number, body?: unknown) =>
    bffCall(page, method, path, expected, body);

  const projectName = `Dashboard project ${unique}`;
  const project = await call('POST', '/api/projects', 201, { name: projectName, priority: 'P1' });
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
  return { goalId: goal.id!, projectId: project.id!, ...data };
}
