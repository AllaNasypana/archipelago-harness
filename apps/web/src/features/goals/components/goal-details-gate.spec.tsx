import { requireGoal } from '../utils/require-goal';
import { GoalDetails } from './goal-details';
import { GoalDetailsGate } from './goal-details-gate';
import { GoalLoadError } from './goal-load-error';

vi.mock('../utils/require-goal', () => ({ requireGoal: vi.fn() }));
vi.mock('./goal-details', () => ({ GoalDetails: () => null }));
vi.mock('./goal-load-error', () => ({ GoalLoadError: () => null }));

const read = vi.mocked(requireGoal);
const goal = {
  id: 'g-1',
  name: 'Run a marathon',
  description: null,
  priority: 'P1',
  status: 'active',
  archived: false,
  progress: 40,
  deadline: null,
  overdue: false,
  version: 1,
  project: { id: 'p-1', name: 'Health Plan', archived: false },
} as const;
const params = (locale: string, id = 'g-1') => Promise.resolve({ locale, id });

beforeEach(() => {
  read.mockReset().mockResolvedValue(goal);
});

describe('GoalDetailsGate', () => {
  it.each(['en', 'uk'] as const)(
    'resolves locale and id from the params promise and renders GoalDetails for %s (AC-1, AC-4)',
    async (locale) => {
      const element = await GoalDetailsGate({ params: params(locale, 'g-9') });

      expect(element.type).toBe(GoalDetails);
      expect(element.props).toEqual({ locale, goal });
      expect(read).toHaveBeenCalledExactlyOnceWith(locale, 'g-9');
    },
  );

  it('renders the load error when the goal could not be read (AC-4)', async () => {
    read.mockResolvedValue(null);

    const element = await GoalDetailsGate({ params: params('en') });

    expect(element.type).toBe(GoalLoadError);
  });

  it('lets a redirect or notFound propagate and returns nothing (AC-4)', async () => {
    read.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(GoalDetailsGate({ params: params('en') })).rejects.toThrow('NEXT_REDIRECT');
  });
});
