import { isValidElement, Suspense, type ReactElement, type ReactNode } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { ProjectList, ProjectListCreateAction, ProjectTableFallback } from '@/features/projects';
import { countGoals } from '@/lib/api/count-goals';
import { listProjectPage, listProjects } from '@/lib/api/list-projects';
import ProjectsListLayout from './layout';

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));
vi.mock('@/lib/api/list-projects', () => ({ listProjects: vi.fn(), listProjectPage: vi.fn() }));
vi.mock('@/lib/api/count-goals', () => ({ countGoals: vi.fn() }));

type Props = { children?: ReactNode; fallback?: ReactNode } & Record<string, unknown>;

function collect(node: ReactNode, found: ReactElement<Props>[] = []): ReactElement<Props>[] {
  if (!isValidElement<Props>(node)) return found;
  found.push(node);
  for (const child of [node.props.children].flat()) collect(child, found);
  return found;
}

const child = <p>page</p>;
const render = (locale: string) =>
  ProjectsListLayout({ children: child, params: Promise.resolve({ locale }) } as never);
const tree = async (locale: string) => collect((await render(locale)) as ReactNode);

describe('projects list layout', () => {
  it.each([
    ['en', 'Projects', 'Manage your main areas of focus.'],
    ['uk', 'Проєкти', 'Керуйте своїми головними сферами фокусу.'],
  ])(
    'renders the %s header without a back link, outside the list Suspense (AC-3, AC-5)',
    async (locale, title, subtitle) => {
      const all = await tree(locale);

      const headers = all.filter((element) => element.type === PageHeader);
      expect(headers).toHaveLength(1);
      expect(headers[0]?.props).toMatchObject({ title, subtitle });
      expect(headers[0]?.props.backHref).toBeUndefined();
      expect(headers[0]?.props.backLabel).toBeUndefined();
      const listBoundary = all.find(
        (element) =>
          element.type === Suspense &&
          collect(element.props.children).some((el) => el.type === ProjectList),
      );
      expect(collect(listBoundary?.props.children).some((el) => el.type === PageHeader)).toBe(
        false,
      );
    },
  );

  it('puts the Create action in the header actions slot behind its own Suspense with a null fallback, with the locale only (AC-5)', async () => {
    const all = await tree('uk');

    const header = all.find((element) => element.type === PageHeader);
    const actions = header?.props.actions as ReactElement<Props>;
    expect(actions.type).toBe(Suspense);
    expect(actions.props.fallback).toBeNull();
    const action = collect(actions.props.children).find(
      (el) => el.type === ProjectListCreateAction,
    );
    expect(action?.props.locale).toBe('uk');
    expect(action?.props.searchParams).toBeUndefined();
  });

  it.each(['en', 'uk'])(
    'renders the header, then the page, then the list in a Suspense with the table fallback, for %s (AC-3)',
    async (locale) => {
      const all = await tree(locale);

      const boundary = all.find(
        (element) =>
          element.type === Suspense &&
          collect(element.props.children).some((el) => el.type === ProjectList),
      );
      expect((boundary?.props.fallback as ReactElement).type).toBe(ProjectTableFallback);
      const list = all.find((element) => element.type === ProjectList);
      expect(list?.props.locale).toBe(locale);
      expect(list?.props.searchParams).toBeUndefined();
      const header = all.findIndex((element) => element.type === PageHeader);
      const page = all.indexOf(child as ReactElement<Props>);
      expect(header).toBeGreaterThanOrEqual(0);
      expect(page).toBeGreaterThan(header);
      expect(page).toBeLessThan(all.indexOf(boundary!));
    },
  );

  it('reads no data: a pill navigation never re-renders it, so no read can key the list (AC-3, AC-5)', async () => {
    await render('en');

    expect(listProjects).not.toHaveBeenCalled();
    expect(listProjectPage).not.toHaveBeenCalled();
    expect(countGoals).not.toHaveBeenCalled();
  });

  it('takes no searchParams: it renders without them (AC-3)', async () => {
    await expect(render('en')).resolves.toBeDefined();
  });

  it('calls notFound() for an unknown locale (AC-5)', async () => {
    await expect(render('fr')).rejects.toThrow('NEXT_NOT_FOUND');
  });
});
