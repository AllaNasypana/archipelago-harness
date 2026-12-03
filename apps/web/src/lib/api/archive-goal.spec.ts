// @vitest-environment node
import { archiveGoal } from './archive-goal';
import { callGoalTransition } from './call-goal-transition';

vi.mock('./call-goal-transition', () => ({ callGoalTransition: vi.fn() }));

describe('archiveGoal (AC-2)', () => {
  it('calls the shared transition with the archive path and returns its result', async () => {
    const result = { ok: true as const, data: { id: 'g-1' } };
    vi.mocked(callGoalTransition).mockResolvedValue(result);

    expect(await archiveGoal('g-1')).toBe(result);
    expect(callGoalTransition).toHaveBeenCalledExactlyOnceWith('g-1', '/api/v1/goals/{id}/archive');
  });
});
