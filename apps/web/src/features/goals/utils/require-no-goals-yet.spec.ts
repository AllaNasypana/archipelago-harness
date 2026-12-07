// @vitest-environment node
import { requireGoals } from './require-goals';
import { requireHasAnyGoal } from './require-has-any-goal';
import { requireNoGoalsYet } from './require-no-goals-yet';

vi.mock('./require-goals', () => ({ requireGoals: vi.fn() }));
vi.mock('./require-has-any-goal', () => ({ requireHasAnyGoal: vi.fn() }));

const goals = vi.mocked(requireGoals);
const any = vi.mocked(requireHasAnyGoal);
const DEFAULT = { view: 'active' } as const;

beforeEach(() => {
  goals.mockReset().mockResolvedValue([]);
  any.mockReset().mockResolvedValue(false);
});

describe('requireNoGoalsYet', () => {
  it.each([
    { view: 'archived' },
    { view: 'all' },
    { view: 'active', status: 'completed' },
    { view: 'active', projectId: '0f8fad5b-d9cb-469f-a165-70867728950e' },
    { view: 'active', priority: '1' },
  ] as const)('is false for a filtered state and reads nothing (AC-6)', async (filters) => {
    expect(await requireNoGoalsYet('en', filters)).toBe(false);
    expect(goals).not.toHaveBeenCalled();
    expect(any).not.toHaveBeenCalled();
  });

  it('is true with no filter when the Workspace has no Goal, from one hasAnyGoal read and no list read (AC-6, D-03-43)', async () => {
    any.mockResolvedValue(false);

    expect(await requireNoGoalsYet('uk', DEFAULT)).toBe(true);
    expect(any).toHaveBeenCalledExactlyOnceWith('uk');
    expect(goals).not.toHaveBeenCalled();
  });

  it('is false with no filter when some Goal exists, with no list read (AC-6, D-03-43)', async () => {
    any.mockResolvedValue(true);

    expect(await requireNoGoalsYet('en', DEFAULT)).toBe(false);
    expect(goals).not.toHaveBeenCalled();
  });

  it('is null when the hasAnyGoal read failed (AC-6)', async () => {
    any.mockResolvedValue(null);

    expect(await requireNoGoalsYet('en', DEFAULT)).toBeNull();
    expect(goals).not.toHaveBeenCalled();
  });

  it('lets a session redirect propagate (AC-6)', async () => {
    any.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(requireNoGoalsYet('en', DEFAULT)).rejects.toThrow('NEXT_REDIRECT');
  });
});
