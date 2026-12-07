import { isValidElement, Suspense, type ReactElement, type ReactNode } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import {
  ProjectList,
  ProjectListCreateAction,
  ProjectStatusFilter,
  ProjectStatusFilterFallback,
} from '@/features/projects';
import en from '@/features/i18n/messages/en.json';
import uk from '@/features/i18n/messages/uk.json';
import { messageKeys } from '@/features/i18n/utils/messages';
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

const input = (locale: string) => ({ params: Promise.resolve({ locale }) });
const suspenseAround = (tree: ReactElement<Props>[], type: unknown) =>
  tree.find(
    (element) =>
      element.type === Suspense && collect(element.props.children).some((el) => el.type === type),
  );

describe('projects list page', () => {
  it('renders the filter in its own Suspense with the pill fallback (AC-3)', async () => {
    const tree = collect(await ProjectsPage(input('en') as never));

    const boundary = suspenseAround(tree, ProjectStatusFilter);
    expect((boundary?.props.fallback as ReactElement).type).toBe(ProjectStatusFilterFallback);
  });

  it('has no header, no Create action and no list: the layout holds them (AC-3, AC-5)', async () => {
    const tree = collect(await ProjectsPage(input('en') as never));

    expect(tree.some((element) => element.type === PageHeader)).toBe(false);
    expect(tree.some((element) => element.type === ProjectListCreateAction)).toBe(false);
    expect(tree.some((element) => element.type === ProjectList)).toBe(false);
    expect(tree.some((element) => element.type === 'h1')).toBe(false);
  });

  it('resolves with only the locale: the page reads no searchParams (AC-3)', async () => {
    const never = new Promise<never>(() => {});

    await expect(
      ProjectsPage({ params: Promise.resolve({ locale: 'en' }), searchParams: never } as never),
    ).resolves.toBeDefined();
  });

  it.each([
    ['en', 'Projects · Archipelago'],
    ['uk', 'Проєкти · Archipelago'],
  ])('sets the %s tab title (AC-5)', async (locale, title) => {
    expect((await generateMetadata(input(locale) as never)).title).toBe(title);
  });

  it('calls notFound() for an unknown locale (AC-5)', async () => {
    await expect(ProjectsPage(input('fr') as never)).rejects.toThrow('NEXT_NOT_FOUND');
  });
});

describe('projects.list and common.loadMore strings (AC-2, AC-4, AC-5)', () => {
  it('has the same projects.list keys in en and uk, with loadMore.failed (AC-5)', () => {
    const enKeys = messageKeys((en as { projects: { list: object } }).projects.list);
    const ukKeys = messageKeys((uk as { projects: { list: object } }).projects.list);

    expect(enKeys).toEqual(expect.arrayContaining(['loadMore.failed']));
    expect([...ukKeys].sort()).toEqual([...enKeys].sort());
  });

  it('has the same common.loadMore keys in en and uk (AC-2, AC-4)', () => {
    const enKeys = messageKeys((en as { common: { loadMore?: object } }).common.loadMore ?? {});
    const ukKeys = messageKeys((uk as { common: { loadMore?: object } }).common.loadMore ?? {});

    expect([...enKeys].sort()).toEqual(['label', 'retry']);
    expect([...ukKeys].sort()).toEqual(['label', 'retry']);
  });

  it.each([
    ['en', 'Load more', 'Try again', "Couldn't load more projects."],
    ['uk', 'Завантажити ще', 'Спробувати ще раз', 'Не вдалося завантажити більше проєктів.'],
  ] as const)('words the %s Load More strings (AC-2, AC-4)', (locale, label, retry, failed) => {
    const messages = (locale === 'en' ? en : uk) as unknown as {
      common: { loadMore: { label: string; retry: string } };
      projects: { list: { loadMore: { failed: string } } };
    };

    expect(messages.common.loadMore).toEqual({ label, retry });
    expect(messages.projects.list.loadMore).toEqual({ failed });
  });
});
