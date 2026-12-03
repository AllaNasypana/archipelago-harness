import { requireActiveProjects } from '../utils/require-active-projects';
import { CreateGoalForm } from './create-goal-form';
import { CreateGoalGate } from './create-goal-gate';
import { CreateGoalLoadError } from './create-goal-load-error';

vi.mock('../utils/require-active-projects', () => ({ requireActiveProjects: vi.fn() }));
vi.mock('./create-goal-form', () => ({ CreateGoalForm: () => null }));
vi.mock('./create-goal-load-error', () => ({ CreateGoalLoadError: () => null }));

const read = vi.mocked(requireActiveProjects);
const projects = [
  { id: '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f', name: 'Health Plan' },
  { id: '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e60', name: 'Career' },
];
const params = (locale: string) => Promise.resolve({ locale });

beforeEach(() => {
  read.mockReset().mockResolvedValue(projects);
});

describe('CreateGoalGate (AC-5, AC-6)', () => {
  it.each(['en', 'uk'] as const)(
    'reads the active Projects for %s and wraps the form in the page card (AC-6)',
    async (locale) => {
      const element = await CreateGoalGate({ params: params(locale) });

      expect(element.type).toBe('div');
      expect((element.props.className as string).split(/\s+/)).toEqual(['card', 'form-card']);
      expect(element.props.children.type).toBe(CreateGoalForm);
      expect(element.props.children.props.projects).toEqual(projects);
      expect(read).toHaveBeenCalledExactlyOnceWith(locale);
    },
  );

  it('renders no PageHeader of its own: the page keeps it outside Suspense (AC-6, C2)', async () => {
    const element = await CreateGoalGate({ params: params('en') });

    expect(JSON.stringify(element.props)).not.toContain('backHref');
  });

  it('renders the load error when the Projects could not be read (AC-6)', async () => {
    read.mockResolvedValue(null);

    const element = await CreateGoalGate({ params: params('en') });

    expect(element.type).toBe(CreateGoalLoadError);
  });

  it('keeps a Project-less list as a form, not an error (AC-6, R4)', async () => {
    read.mockResolvedValue([]);

    const element = await CreateGoalGate({ params: params('en') });

    expect(element.props.children.type).toBe(CreateGoalForm);
    expect(element.props.children.props.projects).toEqual([]);
  });

  it.each(['NEXT_REDIRECT', 'NEXT_NOT_FOUND'])('lets %s propagate (AC-3)', async (reason) => {
    read.mockRejectedValue(new Error(reason));

    await expect(CreateGoalGate({ params: params('en') })).rejects.toThrow(reason);
  });
});
