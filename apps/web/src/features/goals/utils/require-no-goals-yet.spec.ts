// @vitest-environment node
import { requireGoals } from './require-goals';
import { requireHasAnyGoal } from './require-has-any-goal';
import { requireNoGoalsYet } from './require-no-goals-yet';

vi.mock('./require-goals', () => ({ requireGoals: vi.fn() }));
vi.mock('./require-has-any-goal', () => ({ requireHasAnyGoal: vi.fn() }));

const goals = vi.mocked(requireGoals);
const any = vi.mocked(requireHasAnyGoal);
const DEFAULT = { view: 'active' } as const;
const ROW = {
  id: 'g-1',
  name: 'Run',
  description: null,
  priority: 'P1',
  status: 'active',
  archived: false,
  progress: 0,
  deadline: null,
  version: 1,
  project: { id: 'p-1', name: 'Plan', archived: false },
} as const;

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
  ] as const)('is false for a filtered state and reads nothing (AC-5)', async (filters) => {
    expect(await requireNoGoalsYet('en', filters)).toBe(false);
    expect(goals).not.toHaveBeenCalled();
    expect(any).not.toHaveBeenCalled();
  });

  it('is false when the default read has rows, with no second read (AC-5)', async () => {
    goals.mockResolvedValue([ROW]);

    expect(await requireNoGoalsYet('en', DEFAULT)).toBe(false);
    expect(goals).toHaveBeenCalledExactlyOnceWith('en', DEFAULT);
    expect(any).not.toHaveBeenCalled();
  });

  it('is true when the default read is empty and the Workspace has no Goal (AC-5)', async () => {
    any.mockResolvedValue(false);

    expect(await requireNoGoalsYet('uk', DEFAULT)).toBe(true);
    expect(any).toHaveBeenCalledExactlyOnceWith('uk');
  });

  it('is false when the default read is empty but some Goal exists (AC-5)', async () => {
    any.mockResolvedValue(true);

    expect(await requireNoGoalsYet('en', DEFAULT)).toBe(false);
  });

  it('is null when the default read failed, with no second read (AC-5)', async () => {
    goals.mockResolvedValue(null);

    expect(await requireNoGoalsYet('en', DEFAULT)).toBeNull();
    expect(any).not.toHaveBeenCalled();
  });

  it('is null when the second read failed (AC-5)', async () => {
    any.mockResolvedValue(null);

    expect(await requireNoGoalsYet('en', DEFAULT)).toBeNull();
  });

  it('lets a session redirect propagate (AC-5)', async () => {
    goals.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(requireNoGoalsYet('en', DEFAULT)).rejects.toThrow('NEXT_REDIRECT');
  });
});
