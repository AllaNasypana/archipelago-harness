import { isValidElement, Suspense, type ReactElement, type ReactNode } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import {
  ProjectListCreateAction,
  ProjectListGate,
  ProjectStatusFilter,
  ProjectStatusFilterFallback,
  ProjectTableFallback,
} from '@/features/projects';
import ProjectsPage, { generateMetadata } from './page';

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));

type Props = { children?: ReactNode; fallback?: ReactNode } & Record<string, unknown>;

function collect(node: ReactNode, found: ReactElement<Props>[] = []): ReactElement<Props>[] {
  if (!isValidElement<Props>(node)) return found;
  found.push(node);
  for (const child of [node.props.children].flat()) collect(child, found);
  return found;
}

const searchParams = Promise.resolve({ status: 'archived' });
const input = (locale: string) => ({ params: Promise.resolve({ locale }), searchParams });
const suspenseAround = (tree: ReactElement<Props>[], type: unknown) =>
  tree.find(
    (element) =>
      element.type === Suspense && collect(element.props.children).some((el) => el.type === type),
  );

describe('projects list page', () => {
  it.each([
    ['en', 'Projects', 'Manage your main areas of focus.'],
    ['uk', 'Проєкти', 'Керуйте своїми головними сферами фокусу.'],
  ])(
    'renders the %s header without a back link, outside the list Suspense (AC-5a)',
    async (locale, title, subtitle) => {
      const tree = collect(await ProjectsPage(input(locale)));

      const headers = tree.filter((element) => element.type === PageHeader);
      expect(headers).toHaveLength(1);
      expect(headers[0]?.props).toMatchObject({ title, subtitle });
      expect(headers[0]?.props.backHref).toBeUndefined();
      expect(headers[0]?.props.backLabel).toBeUndefined();
      const gateBoundary = suspenseAround(tree, ProjectListGate);
      expect(collect(gateBoundary?.props.children).some((el) => el.type === PageHeader)).toBe(
        false,
      );
    },
  );

  it('puts the Create action in the header actions slot behind its own Suspense with a null fallback (AC-5a)', async () => {
    const tree = collect(await ProjectsPage(input('uk')));

    const header = tree.find((element) => element.type === PageHeader);
    const actions = header?.props.actions as ReactElement<Props>;
    expect(actions.type).toBe(Suspense);
    expect(actions.props.fallback).toBeNull();
    const action = collect(actions.props.children).find(
      (el) => el.type === ProjectListCreateAction,
    );
    expect(action?.props.locale).toBe('uk');
    expect(action?.props.searchParams).toBe(searchParams);
  });

  it('renders the filter in its own Suspense with the pill fallback, after the header (AC-5a)', async () => {
    const tree = collect(await ProjectsPage(input('en')));

    const boundary = suspenseAround(tree, ProjectStatusFilter);
    expect((boundary?.props.fallback as ReactElement).type).toBe(ProjectStatusFilterFallback);
    expect(tree.indexOf(boundary!)).toBeGreaterThan(
      tree.findIndex((element) => element.type === PageHeader),
    );
  });

  it('renders the list gate in its own Suspense with the table fallback, after the filter (AC-5a)', async () => {
    const tree = collect(await ProjectsPage(input('en')));

    const boundary = suspenseAround(tree, ProjectListGate);
    expect((boundary?.props.fallback as ReactElement).type).toBe(ProjectTableFallback);
    expect(tree.indexOf(boundary!)).toBeGreaterThan(
      tree.indexOf(suspenseAround(tree, ProjectStatusFilter)!),
    );
  });

  it('passes the same unawaited searchParams promise and the locale to the gate (AC-2, AC-5a)', async () => {
    const tree = collect(await ProjectsPage(input('uk')));

    const gate = tree.find((element) => element.type === ProjectListGate);
    expect(gate?.props.searchParams).toBe(searchParams);
    expect(gate?.props.locale).toBe('uk');
  });

  it('resolves without awaiting searchParams (AC-5a)', async () => {
    const never = new Promise<never>(() => {});

    await expect(
      ProjectsPage({ params: Promise.resolve({ locale: 'en' }), searchParams: never }),
    ).resolves.toBeDefined();
  });

  it('has no inline h1: the header owns the title (AC-1)', async () => {
    const tree = collect(await ProjectsPage(input('en')));

    expect(tree.some((element) => element.type === 'h1')).toBe(false);
  });

  it.each([
    ['en', 'Projects · Archipelago'],
    ['uk', 'Проєкти · Archipelago'],
  ])('sets the %s tab title (AC-7)', async (locale, title) => {
    expect((await generateMetadata(input(locale))).title).toBe(title);
  });

  it('calls notFound() for an unknown locale (AC-1)', async () => {
    await expect(ProjectsPage(input('fr'))).rejects.toThrow('NEXT_NOT_FOUND');
  });
});
