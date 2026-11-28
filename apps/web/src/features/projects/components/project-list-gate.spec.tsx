import { requireProjects } from '../utils/require-projects';
import { ProjectListEmpty } from './project-list-empty';
import { ProjectListError } from './project-list-error';
import { ProjectListGate } from './project-list-gate';
import { ProjectTable } from './project-table';

vi.mock('../utils/require-projects', () => ({ requireProjects: vi.fn() }));
vi.mock('./project-table', () => ({ ProjectTable: () => null }));
vi.mock('./project-list-empty', () => ({ ProjectListEmpty: () => null }));
vi.mock('./project-list-error', () => ({ ProjectListError: () => null }));

const read = vi.mocked(requireProjects);
const projects = [
  { id: 'p-1', name: 'Health Plan', description: null, priority: 'P1', status: 'active' },
  { id: 'p-2', name: 'Old', description: null, priority: 'P3', status: 'archived' },
] as const;
const search = (value?: string | string[]) =>
  Promise.resolve(value === undefined ? {} : { status: value });

beforeEach(() => {
  read.mockReset().mockResolvedValue([...projects]);
});

describe('ProjectListGate', () => {
  it.each([
    [undefined, 'active'],
    ['active', 'active'],
    ['archived', 'archived'],
    ['all', 'all'],
    ['', 'active'],
    ['Archived', 'active'],
    ['deleted', 'active'],
    [['archived', 'all'], 'active'],
  ] as const)(
    'reads status %j as %s and passes it to requireProjects (AC-2)',
    async (value, status) => {
      await ProjectListGate({ locale: 'uk', searchParams: search(value as string | string[]) });

      expect(read).toHaveBeenCalledExactlyOnceWith('uk', status);
    },
  );

  it('renders the table with the projects in the given order, no badge, for Active (AC-1)', async () => {
    const element = await ProjectListGate({ locale: 'en', searchParams: search() });

    expect(element?.type).toBe(ProjectTable);
    expect(element?.props).toEqual({
      locale: 'en',
      projects,
      showArchivedBadge: false,
      status: 'active',
    });
  });

  it('renders the table with the Archived badge on for All (AC-3)', async () => {
    const element = await ProjectListGate({ locale: 'en', searchParams: search('all') });

    expect(element?.type).toBe(ProjectTable);
    expect(element?.props).toMatchObject({ showArchivedBadge: true });
  });

  it.each(['active', 'archived', 'all'] as const)(
    'passes status %s to the table for the Edit link return query (AC-3)',
    async (status) => {
      const element = await ProjectListGate({ locale: 'en', searchParams: search(status) });

      expect(element?.type).toBe(ProjectTable);
      expect(element?.props).toMatchObject({ status });
    },
  );

  it('renders the table with the badge off for Archived (AC-3)', async () => {
    const element = await ProjectListGate({ locale: 'en', searchParams: search('archived') });

    expect(element?.type).toBe(ProjectTable);
    expect(element?.props).toMatchObject({ showArchivedBadge: false });
  });

  it.each(['active', 'archived', 'all'] as const)(
    'renders the empty block for no projects in the %s view (AC-4)',
    async (status) => {
      read.mockResolvedValue([]);

      const element = await ProjectListGate({ locale: 'uk', searchParams: search(status) });

      expect(element?.type).toBe(ProjectListEmpty);
      expect(element?.props).toEqual({ locale: 'uk', status });
    },
  );

  it('renders the error block, never a table, when the read failed (AC-5b)', async () => {
    read.mockResolvedValue(null);

    const element = await ProjectListGate({ locale: 'en', searchParams: search() });

    expect(element?.type).toBe(ProjectListError);
  });

  it('lets a session redirect propagate and returns nothing (AC-5c)', async () => {
    read.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(ProjectListGate({ locale: 'en', searchParams: search() })).rejects.toThrow(
      'NEXT_REDIRECT',
    );
  });
});
