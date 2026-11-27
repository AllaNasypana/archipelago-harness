// @vitest-environment node
import { notFound } from 'next/navigation';
import { redirectIfSessionEnded } from '@/features/auth';
import { getProject } from '@/lib/api/get-project';
import { requireProject } from './require-project';

vi.mock('@/lib/api/get-project', () => ({ getProject: vi.fn() }));
vi.mock('@/features/auth', () => ({ redirectIfSessionEnded: vi.fn() }));
vi.mock('next/navigation', () => ({
  notFound: vi.fn(() => {
    throw new Error('NEXT_NOT_FOUND');
  }),
}));

const read = vi.mocked(getProject);
const project = {
  id: 'p-1',
  name: 'Health Plan',
  description: null,
  priority: 'P2',
  status: 'archived',
  version: 1,
} as const;
const SESSION_CODES = ['session_invalid', 'session_expired', 'session_missing'];

beforeEach(() => {
  read.mockReset();
  vi.mocked(notFound).mockClear();
  vi.mocked(redirectIfSessionEnded)
    .mockReset()
    .mockImplementation(async (_locale, code) => {
      if (SESSION_CODES.includes(code)) throw new Error('NEXT_REDIRECT');
    });
});

const fail = (status: number, code: string) =>
  read.mockResolvedValue({ ok: false, status, error: { code } });

describe('requireProject', () => {
  it('returns the project of an ok result and reads it by id (AC-1)', async () => {
    read.mockResolvedValue({ ok: true, data: project });

    expect(await requireProject('uk', 'p-1')).toEqual(project);
    expect(read).toHaveBeenCalledExactlyOnceWith('p-1');
    expect(notFound).not.toHaveBeenCalled();
  });

  it.each(SESSION_CODES)('lets the session redirect of %s propagate (AC-6)', async (code) => {
    fail(401, code);

    await expect(requireProject('en', 'p-1')).rejects.toThrow('NEXT_REDIRECT');
    expect(redirectIfSessionEnded).toHaveBeenCalledExactlyOnceWith('en', code);
    expect(notFound).not.toHaveBeenCalled();
  });

  it.each([
    [403, 'forbidden'],
    [404, 'project_not_found'],
    [400, 'validation_failed'],
  ])('calls notFound() for %i %s (AC-3)', async (status, code) => {
    fail(status, code);

    await expect(requireProject('en', 'p-1')).rejects.toThrow('NEXT_NOT_FOUND');
  });

  it.each([
    [500, 'unexpected'],
    [401, 'invalid_credentials'],
    [429, 'rate_limited'],
  ])('returns null without notFound() for %i %s (AC-4)', async (status, code) => {
    fail(status, code);

    expect(await requireProject('en', 'p-1')).toBeNull();
    expect(notFound).not.toHaveBeenCalled();
  });

  it('branches on the code, not the status (AC-3)', async () => {
    fail(500, 'project_not_found');

    await expect(requireProject('en', 'p-1')).rejects.toThrow('NEXT_NOT_FOUND');
  });
});
