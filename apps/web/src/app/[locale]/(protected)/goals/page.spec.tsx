import { isValidElement, Suspense, type ReactElement, type ReactNode } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import {
  GoalFilterFallback,
  GoalFilterGate,
  GoalListCreateAction,
  GoalListGate,
  GoalTableFallback,
} from '@/features/goals';
import en from '@/features/i18n/messages/en.json';
import uk from '@/features/i18n/messages/uk.json';
import { messageKeys } from '@/features/i18n/utils/messages';
import GoalsPage, { generateMetadata } from './page';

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

const searchParams = Promise.resolve({ view: 'all' });
const input = (locale: string) => ({ params: Promise.resolve({ locale }), searchParams });
const suspenseAround = (tree: ReactElement<Props>[], type: unknown) =>
  tree.find(
    (element) =>
      element.type === Suspense && collect(element.props.children).some((el) => el.type === type),
  );

describe('goals list page', () => {
  it.each([
    ['en', 'Goals', 'Concrete outcomes within your projects.'],
    ['uk', 'Цілі', 'Конкретні результати у ваших проєктах.'],
  ])(
    'renders the %s header without a back link, outside the list Suspense (AC-1, AC-5)',
    async (locale, title, subtitle) => {
      const tree = collect(await GoalsPage(input(locale) as never));

      const headers = tree.filter((element) => element.type === PageHeader);
      expect(headers).toHaveLength(1);
      expect(headers[0]?.props).toMatchObject({ title, subtitle });
      expect(headers[0]?.props.backHref).toBeUndefined();
      const gateBoundary = suspenseAround(tree, GoalListGate);
      expect(collect(gateBoundary?.props.children).some((el) => el.type === PageHeader)).toBe(
        false,
      );
    },
  );

  it('puts Create Goal in the header actions slot behind its own Suspense with a null fallback (AC-1, AC-5)', async () => {
    const tree = collect(await GoalsPage(input('uk') as never));

    const header = tree.find((element) => element.type === PageHeader);
    const actions = header?.props.actions as ReactElement<Props>;
    expect(actions.type).toBe(Suspense);
    expect(actions.props.fallback).toBeNull();
    const action = collect(actions.props.children).find((el) => el.type === GoalListCreateAction);
    expect(action?.props.locale).toBe('uk');
    expect(action?.props.searchParams).toBe(searchParams);
  });

  it('passes the unawaited searchParams to the list gate (AC-2, AC-3)', async () => {
    const tree = collect(await GoalsPage(input('en') as never));

    expect(tree.find((el) => el.type === GoalListGate)?.props.searchParams).toBe(searchParams);
  });

  it('renders the filter gate in its own Suspense with the filter fallback, before the list (AC-1, AC-5)', async () => {
    const tree = collect(await GoalsPage(input('uk') as never));

    const boundary = suspenseAround(tree, GoalFilterGate);
    expect((boundary?.props.fallback as ReactElement).type).toBe(GoalFilterFallback);
    const gate = tree.find((el) => el.type === GoalFilterGate);
    expect(gate?.props.locale).toBe('uk');
    expect(gate?.props.searchParams).toBe(searchParams);
    expect(boundary).not.toBe(suspenseAround(tree, GoalListGate));
    expect(tree.indexOf(boundary!)).toBeGreaterThan(
      tree.findIndex((element) => element.type === PageHeader),
    );
    expect(tree.indexOf(boundary!)).toBeLessThan(tree.indexOf(suspenseAround(tree, GoalListGate)!));
  });

  it('renders the list gate in its own Suspense with the table fallback, after the header (AC-5)', async () => {
    const tree = collect(await GoalsPage(input('en') as never));

    const boundary = suspenseAround(tree, GoalListGate);
    expect((boundary?.props.fallback as ReactElement).type).toBe(GoalTableFallback);
    expect(tree.indexOf(boundary!)).toBeGreaterThan(
      tree.findIndex((element) => element.type === PageHeader),
    );
    const gate = tree.find((element) => element.type === GoalListGate);
    expect(gate?.props.locale).toBe('en');
  });

  it('has no inline h1: the header owns the title (AC-1)', async () => {
    const tree = collect(await GoalsPage(input('en') as never));

    expect(tree.some((element) => element.type === 'h1')).toBe(false);
  });

  it.each([
    ['en', 'Goals · Archipelago'],
    ['uk', 'Цілі · Archipelago'],
  ])('sets the %s tab title (AC-1)', async (locale, title) => {
    expect((await generateMetadata(input(locale) as never)).title).toBe(title);
  });

  it('calls notFound() for an unknown locale (AC-1)', async () => {
    await expect(GoalsPage(input('fr') as never)).rejects.toThrow('NEXT_NOT_FOUND');
  });
});

describe('goals.list strings', () => {
  const REQUIRED = [
    'pageTitle',
    'heading',
    'subtitle',
    'create',
    'columns.name',
    'columns.project',
    'columns.priority',
    'columns.status',
    'columns.progress',
    'columns.actions',
    'view',
    'projectArchivedSuffix',
    'empty.title',
    'empty.text',
    'loadError.title',
    'filterLabel',
    'views.active',
    'views.archived',
    'views.all',
    'filters.statusLabel',
    'filters.allStatuses',
    'filters.statusActive',
    'filters.statusCompleted',
    'filters.projectLabel',
    'filters.allProjects',
    'filters.priorityLabel',
    'filters.allPriorities',
    'filters.clear',
    'emptyArchived.title',
    'emptyArchived.text',
    'emptyFiltered.title',
    'emptyFiltered.text',
  ];

  it('has the same goals.list keys in en and uk, including every required key (AC-1)', () => {
    const enKeys = messageKeys((en as { goals: { list?: object } }).goals.list ?? {});
    const ukKeys = messageKeys((uk as { goals: { list?: object } }).goals.list ?? {});

    expect(enKeys).toEqual(expect.arrayContaining(REQUIRED));
    expect(ukKeys.sort()).toEqual(enKeys.sort());
  });
});
