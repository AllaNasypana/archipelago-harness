import { render, screen } from '@testing-library/react';
import { requireProjects } from '../utils/require-projects';
import { ProjectListCreateAction } from './project-list-create-action';

vi.mock('../utils/require-projects', () => ({ requireProjects: vi.fn() }));

const read = vi.mocked(requireProjects);
const one = [
  { id: 'p-1', name: 'Health Plan', description: null, priority: 'P1', status: 'active' },
] as const;
const search = (status?: string | string[]) =>
  Promise.resolve(status === undefined ? {} : { status });
const NAME = { en: 'Create Project', uk: 'Створити проєкт' } as const;

beforeEach(() => {
  read.mockReset();
});

async function renderAction(status?: string | string[], locale: 'en' | 'uk' = 'en') {
  render(await ProjectListCreateAction({ locale, searchParams: search(status) }));
}

describe('ProjectListCreateAction', () => {
  it.each(['en', 'uk'] as const)(
    'links Create to /%s/projects/create when there are projects (AC-1)',
    async (locale) => {
      read.mockResolvedValue([...one]);

      await renderAction(undefined, locale);

      expect(screen.getByRole('link', { name: NAME[locale] })).toHaveAttribute(
        'href',
        `/${locale}/projects/create`,
      );
    },
  );

  it.each([undefined, 'archived', 'all'])(
    'shows Create for a non-empty %s view (AC-1)',
    async (status) => {
      read.mockResolvedValue([...one]);

      await renderAction(status);

      expect(screen.getByRole('link', { name: 'Create Project' })).toBeVisible();
    },
  );

  it.each([undefined, 'active', 'all', 'deleted'])(
    'hides Create for an empty Active or All view, status %s (AC-4)',
    async (status) => {
      read.mockResolvedValue([]);

      await renderAction(status);

      expect(screen.queryByRole('link')).toBeNull();
    },
  );

  it('shows Create for an empty Archived view (AC-4)', async () => {
    read.mockResolvedValue([]);

    await renderAction('archived');

    expect(screen.getByRole('link', { name: 'Create Project' })).toBeVisible();
  });

  it('shows Create when the read failed (AC-4, AC-5b)', async () => {
    read.mockResolvedValue(null);

    await renderAction();

    expect(screen.getByRole('link', { name: 'Create Project' })).toBeVisible();
  });

  it('reads with the status parsed like the gate, Active for a repeated key (AC-2)', async () => {
    read.mockResolvedValue([...one]);

    await renderAction(['archived', 'all'], 'uk');

    expect(read).toHaveBeenCalledExactlyOnceWith('uk', 'active');
  });

  it('lets a session redirect propagate (AC-5c)', async () => {
    read.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(ProjectListCreateAction({ locale: 'en', searchParams: search() })).rejects.toThrow(
      'NEXT_REDIRECT',
    );
  });
});
