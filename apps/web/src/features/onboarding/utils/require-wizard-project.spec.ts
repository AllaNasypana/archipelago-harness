// @vitest-environment node
import { redirect } from 'next/navigation';
import { redirectIfSessionEnded } from '@/features/auth';
import { getProject } from '@/lib/api/get-project';
import { requireWizardProject } from './require-wizard-project';

vi.mock('@/lib/api/get-project', () => ({ getProject: vi.fn() }));
vi.mock('@/features/auth', () => ({ redirectIfSessionEnded: vi.fn() }));
vi.mock('next/navigation', () => ({
  redirect: vi.fn(() => {
    throw new Error('NEXT_REDIRECT');
  }),
  notFound: vi.fn(() => {
    throw new Error('NEXT_NOT_FOUND');
  }),
  forbidden: vi.fn(() => {
    throw new Error('NEXT_FORBIDDEN');
  }),
  RedirectType: { push: 'push', replace: 'replace' },
}));

const read = vi.mocked(getProject);
const project = {
  id: 'p-1',
  name: 'Health Plan',
  description: null,
  priority: 'P2',
  status: 'active',
  version: 1,
} as const;
const SESSION_CODES = ['session_invalid', 'session_expired', 'session_missing'];

beforeEach(() => {
  read.mockReset();
  vi.mocked(redirect).mockClear();
  vi.mocked(redirectIfSessionEnded)
    .mockReset()
    .mockImplementation(async (_locale, code) => {
      if (SESSION_CODES.includes(code)) throw new Error('SESSION_REDIRECT');
    });
});

const fail = (status: number, code: string) =>
  read.mockResolvedValue({ ok: false, status, error: { code } });

describe.each(['en', 'uk'] as const)('requireWizardProject in %s (US-06-14-web AC-7)', (locale) => {
  it('returns an Active Project, read by its id (AC-4)', async () => {
    read.mockResolvedValue({ ok: true, data: project });

    expect(await requireWizardProject(locale, 'p-1')).toEqual(project);
    expect(read).toHaveBeenCalledExactlyOnceWith('p-1');
    expect(redirect).not.toHaveBeenCalled();
  });

  it('replaces the URL with the Dashboard for an archived Project (AC-7)', async () => {
    read.mockResolvedValue({ ok: true, data: { ...project, status: 'archived' } });

    await expect(requireWizardProject(locale, 'p-1')).rejects.toThrow('NEXT_REDIRECT');
    expect(redirect).toHaveBeenCalledExactlyOnceWith(`/${locale}/dashboard`, 'replace');
  });

  it.each([
    [403, 'forbidden'],
    [404, 'project_not_found'],
    [400, 'validation_failed'],
  ])(
    'replaces the URL with the Dashboard for %i %s, not 404 or 403 (AC-7)',
    async (status, code) => {
      fail(status, code);

      await expect(requireWizardProject(locale, 'p-1')).rejects.toThrow('NEXT_REDIRECT');
      expect(redirect).toHaveBeenCalledExactlyOnceWith(`/${locale}/dashboard`, 'replace');
    },
  );

  it.each(SESSION_CODES)(
    'lets the session redirect of %s propagate, no Dashboard (AC-7)',
    async (code) => {
      fail(401, code);

      await expect(requireWizardProject(locale, 'p-1')).rejects.toThrow('SESSION_REDIRECT');
      expect(redirectIfSessionEnded).toHaveBeenCalledExactlyOnceWith(locale, code);
      expect(redirect).not.toHaveBeenCalled();
    },
  );

  it.each([
    [500, 'unexpected'],
    [429, 'rate_limited'],
  ])('returns null for %i %s, the Load error (AC-7)', async (status, code) => {
    fail(status, code);

    expect(await requireWizardProject(locale, 'p-1')).toBeNull();
    expect(redirect).not.toHaveBeenCalled();
  });
});
