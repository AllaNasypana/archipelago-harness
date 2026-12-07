import { preloadGoals } from '@/features/goals';
import { requireProject } from '../utils/require-project';
import { ProjectDetails } from './project-details';
import { ProjectDetailsGate } from './project-details-gate';
import { ProjectLoadError } from './project-load-error';

vi.mock('@/features/goals', () => ({ preloadGoals: vi.fn() }));
vi.mock('../utils/require-project', () => ({ requireProject: vi.fn() }));
vi.mock('./project-details', () => ({ ProjectDetails: () => null }));
vi.mock('./project-load-error', () => ({ ProjectLoadError: () => null }));

const read = vi.mocked(requireProject);
const preload = vi.mocked(preloadGoals);
const project = {
  id: 'p-1',
  name: 'Health Plan',
  description: null,
  priority: 'P1',
  status: 'active',
  version: 1,
} as const;
const params = (locale: string, id = 'p-1') => Promise.resolve({ locale, id });

beforeEach(() => {
  preload.mockReset();
  read.mockReset().mockResolvedValue(project);
});

describe('ProjectDetailsGate', () => {
  it.each(['en', 'uk'] as const)(
    'resolves locale and id from the params promise and renders ProjectDetails for %s (AC-1, AC-4)',
    async (locale) => {
      const element = await ProjectDetailsGate({ params: params(locale, 'p-9') });

      expect(element.type).toBe(ProjectDetails);
      expect(element.props).toEqual({ locale, project });
      expect(read).toHaveBeenCalledExactlyOnceWith(locale, 'p-9');
    },
  );

  it('renders the load error when the project could not be read (AC-4)', async () => {
    read.mockResolvedValue(null);

    const element = await ProjectDetailsGate({ params: params('en') });

    expect(element.type).toBe(ProjectLoadError);
  });

  it('lets a redirect or notFound propagate and returns nothing (AC-6)', async () => {
    read.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(ProjectDetailsGate({ params: params('en') })).rejects.toThrow('NEXT_REDIRECT');
  });

  it('starts the Goals read of the Project before the Project read is awaited, so both overlap (AC-5)', async () => {
    let preloadedWhenProjectRead: unknown[][] = [];
    read.mockImplementation(async () => {
      preloadedWhenProjectRead = [...preload.mock.calls];
      return project;
    });

    await ProjectDetailsGate({ params: params('en', 'p-9') });

    expect(preloadedWhenProjectRead).toEqual([[{ view: 'all', projectId: 'p-9' }]]);
    expect(preload).toHaveBeenCalledTimes(1);
  });

  it('keeps the preload when the Project read ends in a redirect (AC-5)', async () => {
    read.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(ProjectDetailsGate({ params: params('en', 'p-9') })).rejects.toThrow(
      'NEXT_REDIRECT',
    );
    expect(preload).toHaveBeenCalledExactlyOnceWith({ view: 'all', projectId: 'p-9' });
  });
});
