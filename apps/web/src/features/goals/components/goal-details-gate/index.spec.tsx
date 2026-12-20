import { preloadToday } from '../../utils/require-today';
import { requireGoal } from '../../utils/require-goal';
import { GoalDetails } from './goal-details';
import { GoalDetailsGate } from './index';
import { GoalLoadError } from '../goal-load-error';

vi.mock('../../utils/require-goal', () => ({ requireGoal: vi.fn() }));
vi.mock('../../utils/require-today', () => ({ preloadToday: vi.fn() }));
vi.mock('./goal-details', () => ({ GoalDetails: () => null }));
vi.mock('../goal-load-error', () => ({ GoalLoadError: () => null }));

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
  archivedWithProject: false,
  version: 1,
  project: { id: 'p-1', name: 'Health Plan', archived: false },
} as const;
const slot = <section aria-label="Contributions slot" />;
const params = (locale: string, id = 'g-1') => Promise.resolve({ locale, id });

beforeEach(() => {
  read.mockReset().mockResolvedValue(goal);
  vi.mocked(preloadToday).mockReset();
});

describe('GoalDetailsGate', () => {
  it.each(['en', 'uk'] as const)(
    'resolves locale and id from the params promise and renders GoalDetails for %s (AC-1, AC-4)',
    async (locale) => {
      const element = await GoalDetailsGate({ params: params(locale, 'g-9'), contributions: slot });

      expect(element.type).toBe(GoalDetails);
      expect(element.props).toEqual({ locale, goal, contributions: slot });
      expect(read).toHaveBeenCalledExactlyOnceWith(locale, 'g-9');
    },
  );

  it('renders the load error when the goal could not be read (AC-4)', async () => {
    read.mockResolvedValue(null);

    const element = await GoalDetailsGate({ params: params('en'), contributions: slot });

    expect(element.type).toBe(GoalLoadError);
    expect(element.props).not.toHaveProperty('contributions');
  });

  it('lets a redirect or notFound propagate and returns nothing (AC-4)', async () => {
    read.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(GoalDetailsGate({ params: params('en'), contributions: slot })).rejects.toThrow(
      'NEXT_REDIRECT',
    );
  });

  it('passes the slot on to GoalDetails untouched (US-04-11-web AC-1, D-04-29)', async () => {
    const element = await GoalDetailsGate({ params: params('en'), contributions: slot });

    expect(element.props).toMatchObject({ contributions: slot });
  });

  it('starts the api today read before it awaits the Goal, so both run together (US-04-11-web AC-5)', async () => {
    await GoalDetailsGate({ params: params('en'), contributions: slot });

    expect(preloadToday).toHaveBeenCalledTimes(1);
    expect(vi.mocked(preloadToday).mock.invocationCallOrder[0]).toBeLessThan(
      read.mock.invocationCallOrder[0]!,
    );
  });
});
