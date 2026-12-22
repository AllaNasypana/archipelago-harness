import type { Page } from '@playwright/test';

type ArchivedTarget = 'goal' | 'project';

/**
 * Creates, from the signed-in page, a Project and a Goal with one Contribution and archives the
 * target, so the Contributions row shows a Restore button. Returns the names the label uses.
 */
export async function archivedContribution(
  page: Page,
  target: ArchivedTarget,
): Promise<{ goalName: string; projectName: string }> {
  return page.evaluate(async (archived) => {
    const unique = crypto.randomUUID();
    const projectName = `Offline project ${unique}`;
    const goalName = `Offline goal ${unique}`;

    async function call(method: string, path: string, expected: number, body?: unknown) {
      const response = await fetch(path, {
        method,
        headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      if (response.status !== expected) {
        throw new Error(`${method} ${path} answered ${response.status}, expected ${expected}`);
      }
      return (await response.json()) as Record<string, string>;
    }

    const project = await call('POST', '/api/projects', 201, { name: projectName, priority: 'P1' });
    const goal = await call('POST', '/api/goals', 201, {
      name: goalName,
      projectId: project.id,
      priority: 'P1',
    });
    // The api's date, not the browser's clock.
    const { today } = await call('GET', '/api/weeks/today', 200);
    await call('POST', '/api/contributions', 201, {
      goalId: goal.id,
      date: today,
      durationMinutes: 30,
      requestId: crypto.randomUUID(),
    });
    const archive =
      archived === 'goal' ? `/api/goals/${goal.id}/archive` : `/api/projects/${project.id}/archive`;
    await call('POST', archive, 200);
    return { goalName, projectName };
  }, target);
}
