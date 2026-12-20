// @vitest-environment node
import { forbidden, notFound } from 'next/navigation';
import { redirectIfSessionEnded } from '@/features/auth';
import { getGoal } from '@/lib/api/get-goal';
import { requireGoal } from './require-goal';

vi.mock('@/lib/api/get-goal', () => ({ getGoal: vi.fn() }));
vi.mock('@/features/auth', () => ({ redirectIfSessionEnded: vi.fn() }));
vi.mock('next/navigation', () => ({
  notFound: vi.fn(() => {
    throw new Error('NEXT_NOT_FOUND');
  }),
  forbidden: vi.fn(() => {
    throw new Error('NEXT_FORBIDDEN');
  }),
}));

const read = vi.mocked(getGoal);
const goal = {
  id: 'g-1',
  name: 'Run a marathon',
  description: null,
  priority: 'P2',
  status: 'completed',
  archived: false,
  progress: 100,
  deadline: null,
  overdue: false,
  archivedWithProject: false,
  version: 1,
  project: { id: 'p-1', name: 'Health Plan', archived: false },
} as const;
const SESSION_CODES = ['session_invalid', 'session_expired', 'session_missing'];

beforeEach(() => {
  read.mockReset();
  vi.mocked(notFound).mockClear();
  vi.mocked(forbidden).mockClear();
  vi.mocked(redirectIfSessionEnded)
    .mockReset()
    .mockImplementation(async (_locale, code) => {
      if (SESSION_CODES.includes(code)) throw new Error('NEXT_REDIRECT');
    });
});

const fail = (status: number, code: string) =>
  read.mockResolvedValue({ ok: false, status, error: { code } });

describe('requireGoal', () => {
  it('returns the goal of an ok result and reads it by id (AC-4)', async () => {
    read.mockResolvedValue({ ok: true, data: goal });

    expect(await requireGoal('uk', 'g-1')).toEqual(goal);
    expect(read).toHaveBeenCalledExactlyOnceWith('g-1');
    expect(notFound).not.toHaveBeenCalled();
  });

  it.each(SESSION_CODES)('lets the session redirect of %s propagate (AC-4)', async (code) => {
    fail(401, code);

    await expect(requireGoal('en', 'g-1')).rejects.toThrow('NEXT_REDIRECT');
    expect(redirectIfSessionEnded).toHaveBeenCalledExactlyOnceWith('en', code);
    expect(notFound).not.toHaveBeenCalled();
    expect(forbidden).not.toHaveBeenCalled();
  });

  it.each([
    [404, 'goal_not_found'],
    [400, 'validation_failed'],
  ])('calls notFound() for %i %s (AC-4)', async (status, code) => {
    fail(status, code);

    await expect(requireGoal('en', 'g-1')).rejects.toThrow('NEXT_NOT_FOUND');
    expect(forbidden).not.toHaveBeenCalled();
  });

  it('calls forbidden(), not notFound(), for 403 forbidden (AC-4)', async () => {
    fail(403, 'forbidden');

    await expect(requireGoal('en', 'g-1')).rejects.toThrow('NEXT_FORBIDDEN');
    expect(forbidden).toHaveBeenCalledOnce();
    expect(notFound).not.toHaveBeenCalled();
  });

  it('checks the session before forbidden() (AC-4)', async () => {
    fail(403, 'forbidden');

    await expect(requireGoal('en', 'g-1')).rejects.toThrow();
    expect(redirectIfSessionEnded).toHaveBeenCalledExactlyOnceWith('en', 'forbidden');
  });

  it.each([
    [500, 'unexpected'],
    [401, 'invalid_credentials'],
    [429, 'rate_limited'],
  ])('returns null without notFound() or forbidden() for %i %s (AC-4)', async (status, code) => {
    fail(status, code);

    expect(await requireGoal('en', 'g-1')).toBeNull();
    expect(notFound).not.toHaveBeenCalled();
    expect(forbidden).not.toHaveBeenCalled();
  });

  it('branches on the code, not the status (AC-4)', async () => {
    fail(500, 'goal_not_found');

    await expect(requireGoal('en', 'g-1')).rejects.toThrow('NEXT_NOT_FOUND');
  });
});
