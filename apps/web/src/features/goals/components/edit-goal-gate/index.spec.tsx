import { redirect } from 'next/navigation';
import type { GoalRead } from '@/lib/api/get-goal';
import { requireGoal } from '../../utils/require-goal';
import { requireToday } from '../../utils/require-today';
import { EditGoal } from './edit-goal';
import { EditGoalGate } from './index';
import { GoalLoadError } from '../goal-load-error';

vi.mock('next/navigation', () => ({
  redirect: vi.fn(() => {
    throw new Error('NEXT_REDIRECT');
  }),
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
  RedirectType: { push: 'push', replace: 'replace' },
}));
vi.mock('../../utils/require-goal', () => ({ requireGoal: vi.fn() }));
vi.mock('../../utils/require-today', () => ({ requireToday: vi.fn() }));
vi.mock('./edit-goal', () => ({ EditGoal: () => null }));
vi.mock('../goal-load-error', () => ({ GoalLoadError: () => null }));

const read = vi.mocked(requireGoal);
const readToday = vi.mocked(requireToday);
const TODAY = '2026-11-28';
const redirectMock = vi.mocked(redirect);
const goal: GoalRead = {
  id: 'g-1',
  name: 'Run a marathon',
  description: null,
  priority: 'P1',
  status: 'active',
  archived: false,
  progress: 40,
  deadline: null,
  version: 2,
  overdue: false,
  archivedWithProject: false,
  project: { id: 'p-1', name: 'Health Plan', archived: false },
};
const params = (locale: string, id = 'g-1') => Promise.resolve({ locale, id });
const search = (query: Record<string, string | string[] | undefined> = {}) =>
  Promise.resolve(query);

beforeEach(() => {
  read.mockReset().mockResolvedValue(goal);
  readToday.mockReset().mockResolvedValue(TODAY);
  redirectMock.mockClear();
});

describe('EditGoalGate', () => {
  it.each(['en', 'uk'] as const)(
    'reads the Goal by the locale and id of the params and renders the form for an editable one in %s (AC-1)',
    async (locale) => {
      const element = await EditGoalGate({ params: params(locale, 'g-9'), searchParams: search() });

      expect(element.type).toBe(EditGoal);
      expect(element.props.goal).toEqual(goal);
      expect(element.props.returnTo).toEqual({ href: `/${locale}/goals/g-9`, toList: false });
      expect(read).toHaveBeenCalledExactlyOnceWith(locale, 'g-9');
      expect(redirectMock).not.toHaveBeenCalled();
    },
  );

  it('renders the form for a Completed Goal (AC-1)', async () => {
    read.mockResolvedValue({ ...goal, status: 'completed' });

    const element = await EditGoalGate({ params: params('en'), searchParams: search() });

    expect(element.type).toBe(EditGoal);
  });

  it.each([
    ['an archived Goal', { archived: true }, false],
    ['a Goal of an archived Project', {}, true],
    ['an archived Goal of an archived Project', { archived: true }, true],
  ] as const)(
    'replaces the URL with the Details page for %s and renders no form (AC-4)',
    async (_name, patch, projectArchived) => {
      read.mockResolvedValue({
        ...goal,
        ...patch,
        project: { ...goal.project, archived: projectArchived },
      });

      await expect(EditGoalGate({ params: params('uk'), searchParams: search() })).rejects.toThrow(
        'NEXT_REDIRECT',
      );

      expect(redirectMock).toHaveBeenCalledExactlyOnceWith('/uk/goals/g-1', 'replace');
    },
  );

  it('sends a non-editable Goal to its Details even with a list origin (AC-4)', async () => {
    read.mockResolvedValue({ ...goal, archived: true });

    await expect(
      EditGoalGate({
        params: params('en'),
        searchParams: search({ from: 'list', view: 'all', priority: '2' }),
      }),
    ).rejects.toThrow('NEXT_REDIRECT');

    expect(redirectMock).toHaveBeenCalledExactlyOnceWith('/en/goals/g-1', 'replace');
  });

  it('renders the Goal load error with Try again when the Goal could not be read (AC-6)', async () => {
    read.mockResolvedValue(null);

    const element = await EditGoalGate({ params: params('en'), searchParams: search() });

    expect(element.type).toBe(GoalLoadError);
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it.each(['NEXT_NOT_FOUND', 'NEXT_FORBIDDEN', 'NEXT_REDIRECT'])(
    'lets %s from requireGoal propagate: Not Found, Access Denied and the session redirect (AC-6)',
    async (reason) => {
      read.mockRejectedValue(new Error(reason));

      await expect(EditGoalGate({ params: params('en'), searchParams: search() })).rejects.toThrow(
        reason,
      );
    },
  );

  it.each([
    ['en', {}, '/en/goals/g-1', false],
    ['en', { from: 'list' }, '/en/goals', true],
    [
      'uk',
      { from: 'list', view: 'all', status: 'completed', priority: '3' },
      '/uk/goals?view=all&status=completed&priority=3',
      true,
    ],
    ['uk', { from: '//evil.example' }, '/uk/goals/g-1', false],
  ] as const)(
    'passes the return target of the %s query %j to the form (AC-2)',
    async (locale, query, href, toList) => {
      const element = await EditGoalGate({ params: params(locale), searchParams: search(query) });

      expect(element.type).toBe(EditGoal);
      expect(element.props.returnTo).toEqual({ href, toList });
    },
  );
});

describe('EditGoalGate today (US-00-25-web AC-2, D-04-16)', () => {
  it.each(['en', 'uk'] as const)(
    'reads the api today once for %s and passes it on (AC-2)',
    async (locale) => {
      const element = await EditGoalGate({ params: params(locale), searchParams: search() });

      expect(element.type).toBe(EditGoal);
      expect(element.props.today).toBe(TODAY);
      expect(readToday).toHaveBeenCalledExactlyOnceWith(locale);
    },
  );

  it('renders the Goal load error and no form when today could not be read (AC-2)', async () => {
    readToday.mockResolvedValue(null);

    const element = await EditGoalGate({ params: params('en'), searchParams: search() });

    expect(element.type).toBe(GoalLoadError);
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it('sends a non-editable Goal to its Details even when today could not be read (AC-2)', async () => {
    read.mockResolvedValue({ ...goal, archived: true });
    readToday.mockResolvedValue(null);

    await expect(EditGoalGate({ params: params('en'), searchParams: search() })).rejects.toThrow(
      'NEXT_REDIRECT',
    );

    expect(redirectMock).toHaveBeenCalledExactlyOnceWith('/en/goals/g-1', 'replace');
  });

  it('lets a session redirect of the today read propagate (AC-2)', async () => {
    readToday.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(EditGoalGate({ params: params('en'), searchParams: search() })).rejects.toThrow(
      'NEXT_REDIRECT',
    );
  });

  it('lets Not Found of the Goal read propagate while today is fine (AC-2)', async () => {
    read.mockRejectedValue(new Error('NEXT_NOT_FOUND'));

    await expect(EditGoalGate({ params: params('en'), searchParams: search() })).rejects.toThrow(
      'NEXT_NOT_FOUND',
    );
  });
});
