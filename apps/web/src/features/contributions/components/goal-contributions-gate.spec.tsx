import { requireToday } from '@/features/goals';
import { GoalContributionsGate } from './goal-contributions-gate';
import { GoalContributionsView } from './goal-contributions-view';

vi.mock('@/features/goals', () => ({ requireToday: vi.fn() }));
vi.mock('./goal-contributions-view', () => ({ GoalContributionsView: () => null }));

const read = vi.mocked(requireToday);
const params = (locale: string, id = 'g-1') => Promise.resolve({ locale, id });

beforeEach(() => {
  read.mockReset().mockResolvedValue('2026-11-28');
});

describe('GoalContributionsGate (US-04-11-web AC-2, AC-4)', () => {
  it.each(['en', 'uk'] as const)(
    'reads the api today for %s and renders the view with the Goal id and today (AC-2)',
    async (locale) => {
      const element = (await GoalContributionsGate({ params: params(locale, 'g-9') })) as {
        type: unknown;
        props: unknown;
      };

      expect(read).toHaveBeenCalledExactlyOnceWith(locale);
      expect(element.type).toBe(GoalContributionsView);
      expect(element.props).toEqual({ goalId: 'g-9', today: '2026-11-28' });
    },
  );

  it('hands a null today to the view, which shows the section error (AC-4)', async () => {
    read.mockResolvedValue(null);

    const element = (await GoalContributionsGate({ params: params('en') })) as {
      type: unknown;
      props: unknown;
    };

    expect(element.type).toBe(GoalContributionsView);
    expect(element.props).toEqual({ goalId: 'g-1', today: null });
  });

  it('lets a session redirect propagate and returns nothing (AC-6)', async () => {
    read.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(GoalContributionsGate({ params: params('en') })).rejects.toThrow('NEXT_REDIRECT');
  });
});
