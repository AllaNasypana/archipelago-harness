import { requireGoals } from '../utils/require-goals';
import { GoalListEmpty } from './goal-list-empty';
import { GoalListError } from './goal-list-error';
import { GoalListGate } from './goal-list-gate';
import { GoalTable } from './goal-table';

vi.mock('../utils/require-goals', () => ({ requireGoals: vi.fn() }));
vi.mock('./goal-table', () => ({ GoalTable: () => null }));
vi.mock('./goal-list-empty', () => ({ GoalListEmpty: () => null }));
vi.mock('./goal-list-error', () => ({ GoalListError: () => null }));

const read = vi.mocked(requireGoals);
const goals = [
  {
    id: 'g-1',
    name: 'Run a marathon',
    description: null,
    priority: 'P1',
    status: 'active',
    archived: false,
    progress: 40,
    deadline: null,
    project: { id: 'p-1', name: 'Health Plan', archived: false },
  },
] as const;

beforeEach(() => {
  read.mockReset().mockResolvedValue([...goals]);
});

describe('GoalListGate', () => {
  it.each(['en', 'uk'] as const)(
    'reads with the locale and renders the table with the Goals in the given order for %s (AC-1)',
    async (locale) => {
      const element = await GoalListGate({ locale });

      expect(read).toHaveBeenCalledExactlyOnceWith(locale);
      expect(element.type).toBe(GoalTable);
      expect(element.props).toEqual({ locale, goals });
    },
  );

  it.each(['en', 'uk'] as const)(
    'renders the empty block for no Goals in %s (AC-4)',
    async (locale) => {
      read.mockResolvedValue([]);

      const element = await GoalListGate({ locale });

      expect(element.type).toBe(GoalListEmpty);
      expect(element.props).toEqual({ locale });
    },
  );

  it('renders the error block, never a table, when the read failed (AC-5)', async () => {
    read.mockResolvedValue(null);

    const element = await GoalListGate({ locale: 'en' });

    expect(element.type).toBe(GoalListError);
  });

  it('lets a session redirect propagate and returns nothing (AC-6)', async () => {
    read.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(GoalListGate({ locale: 'en' })).rejects.toThrow('NEXT_REDIRECT');
  });
});
