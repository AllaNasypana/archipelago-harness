import { redirect } from 'next/navigation';
import { requireProject } from '../utils/require-project';
import { EditProject } from './edit-project';
import { EditProjectGate } from './edit-project-gate';
import { ProjectLoadError } from './project-load-error';

vi.mock('next/navigation', () => ({
  redirect: vi.fn(() => {
    throw new Error('NEXT_REDIRECT');
  }),
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
  RedirectType: { push: 'push', replace: 'replace' },
}));
vi.mock('../utils/require-project', () => ({ requireProject: vi.fn() }));
vi.mock('./edit-project', () => ({ EditProject: () => null }));
vi.mock('./project-load-error', () => ({ ProjectLoadError: () => null }));

const read = vi.mocked(requireProject);
const redirectMock = vi.mocked(redirect);
const project = {
  id: 'p-1',
  name: 'Health Plan',
  description: null,
  priority: 'P1',
  status: 'active',
  version: 2,
} as const;
const params = (locale: string, id = 'p-1') => Promise.resolve({ locale, id });
const search = (query: Record<string, string | string[] | undefined> = {}) =>
  Promise.resolve(query);

beforeEach(() => {
  read.mockReset().mockResolvedValue(project);
  redirectMock.mockClear();
});

describe('EditProjectGate', () => {
  it.each(['en', 'uk'] as const)(
    'reads the Project by the locale and id of the params and renders the form for an Active one in %s (AC-1)',
    async (locale) => {
      const element = await EditProjectGate({
        params: params(locale, 'p-9'),
        searchParams: search(),
      });

      expect(element.type).toBe(EditProject);
      expect(element.props.project).toEqual(project);
      expect(element.props.returnTo).toEqual({ href: `/${locale}/projects/p-9`, toList: false });
      expect(read).toHaveBeenCalledExactlyOnceWith(locale, 'p-9');
      expect(redirectMock).not.toHaveBeenCalled();
    },
  );

  it.each(['en', 'uk'] as const)(
    'replaces the URL with the %s Details page for an Archived Project and renders no form (AC-1)',
    async (locale) => {
      read.mockResolvedValue({ ...project, status: 'archived' });

      await expect(
        EditProjectGate({ params: params(locale), searchParams: search() }),
      ).rejects.toThrow('NEXT_REDIRECT');

      expect(redirectMock).toHaveBeenCalledExactlyOnceWith(`/${locale}/projects/p-1`, 'replace');
    },
  );

  it('renders the load error when the Project could not be read (AC-1)', async () => {
    read.mockResolvedValue(null);

    const element = await EditProjectGate({ params: params('en'), searchParams: search() });

    expect(element.type).toBe(ProjectLoadError);
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it.each(['NEXT_NOT_FOUND', 'NEXT_REDIRECT'])(
    'lets %s from requireProject propagate (AC-1, AC-6)',
    async (reason) => {
      read.mockRejectedValue(new Error(reason));

      await expect(
        EditProjectGate({ params: params('en'), searchParams: search() }),
      ).rejects.toThrow(reason);
    },
  );

  it.each([
    ['en', {}, '/en/projects/p-1', false],
    ['en', { from: 'list' }, '/en/projects', true],
    ['uk', { from: 'list', status: 'all' }, '/uk/projects?status=all', true],
    ['uk', { from: '//evil.example' }, '/uk/projects/p-1', false],
  ] as const)(
    'passes the return target of the %s query %j to the form (AC-3)',
    async (locale, query, href, toList) => {
      const element = await EditProjectGate({
        params: params(locale),
        searchParams: search(query),
      });

      expect(element.type).toBe(EditProject);
      expect(element.props.returnTo).toEqual({ href, toList });
    },
  );

  it('sends an Archived Project to its Details even with a list origin (AC-1, AC-3)', async () => {
    read.mockResolvedValue({ ...project, status: 'archived' });

    await expect(
      EditProjectGate({ params: params('en'), searchParams: search({ from: 'list' }) }),
    ).rejects.toThrow('NEXT_REDIRECT');

    expect(redirectMock).toHaveBeenCalledExactlyOnceWith('/en/projects/p-1', 'replace');
  });
});
