// @vitest-environment node
import { callGoalTransition } from './call-goal-transition';
import { restoreGoal } from './restore-goal';

vi.mock('./call-goal-transition', () => ({ callGoalTransition: vi.fn() }));

describe('restoreGoal (AC-3)', () => {
  it('calls the shared transition with the restore path and returns its result', async () => {
    const result = { ok: true as const, data: { id: 'g-1' } };
    vi.mocked(callGoalTransition).mockResolvedValue(result);

    expect(await restoreGoal('g-1')).toBe(result);
    expect(callGoalTransition).toHaveBeenCalledExactlyOnceWith('g-1', '/api/v1/goals/{id}/restore');
  });
});
