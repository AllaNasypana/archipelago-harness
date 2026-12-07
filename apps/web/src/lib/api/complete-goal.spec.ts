// @vitest-environment node
import { callGoalTransition } from './call-goal-transition';
import { completeGoal } from './complete-goal';

vi.mock('./call-goal-transition', () => ({ callGoalTransition: vi.fn() }));

describe('completeGoal (AC-9)', () => {
  it('calls the shared transition with the complete path and its 409 codes and returns its result', async () => {
    const result = { ok: true as const, data: { id: 'g-1' } };
    vi.mocked(callGoalTransition).mockResolvedValue(result);

    expect(await completeGoal('g-1')).toBe(result);
    expect(callGoalTransition).toHaveBeenCalledExactlyOnceWith(
      'g-1',
      '/api/v1/goals/{id}/complete',
      ['goal_archived', 'goal_progress_below_100'],
    );
  });
});
