import { requireProject } from '../utils/require-project';
import { ProjectDetails } from './project-details';
import { ProjectDetailsGate } from './project-details-gate';
import { ProjectLoadError } from './project-load-error';

vi.mock('../utils/require-project', () => ({ requireProject: vi.fn() }));
vi.mock('./project-details', () => ({ ProjectDetails: () => null }));
vi.mock('./project-load-error', () => ({ ProjectLoadError: () => null }));

const read = vi.mocked(requireProject);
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
});
