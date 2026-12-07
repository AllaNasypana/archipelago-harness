import { isValidElement, Suspense, type ReactElement, type ReactNode } from 'react';
import { GoalList, GoalTableFallback } from '@/features/goals';
import { listGoals } from '@/lib/api/list-goals';
import { listProjects } from '@/lib/api/list-projects';
import GoalsListLayout from './layout';

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));
vi.mock('@/lib/api/list-goals', () => ({
  listGoals: vi.fn(),
  hasAnyGoal: vi.fn(),
  listGoalPage: vi.fn(),
}));
vi.mock('@/lib/api/list-projects', () => ({ listProjects: vi.fn() }));

type Props = { children?: ReactNode; fallback?: ReactNode } & Record<string, unknown>;

function collect(node: ReactNode, found: ReactElement<Props>[] = []): ReactElement<Props>[] {
  if (!isValidElement<Props>(node)) return found;
  found.push(node);
  for (const child of [node.props.children].flat()) collect(child, found);
  return found;
}

const child = <p>page</p>;
const render = (locale: string) =>
  GoalsListLayout({ children: child, params: Promise.resolve({ locale }) } as never);

describe('goals list layout', () => {
  it.each(['en', 'uk'])(
    'renders the page first, then the list in a Suspense with the table fallback, for %s (AC-1, AC-3)',
    async (locale) => {
      const tree = collect((await render(locale)) as ReactNode);

      const boundary = tree.find((element) => element.type === Suspense);
      expect((boundary?.props.fallback as ReactElement).type).toBe(GoalTableFallback);
      const list = tree.find((element) => element.type === GoalList);
      expect(list?.props.locale).toBe(locale);
      expect(collect(boundary?.props.children)).toContain(list);
      expect(tree.indexOf(child as ReactElement<Props>)).toBeGreaterThanOrEqual(0);
      expect(tree.indexOf(child as ReactElement<Props>)).toBeLessThan(tree.indexOf(boundary!));
    },
  );

  it('reads no data: a filter navigation never re-renders it, so no read can key the list (AC-3, F8)', async () => {
    await render('en');

    expect(listGoals).not.toHaveBeenCalled();
    expect(listProjects).not.toHaveBeenCalled();
  });

  it('calls notFound() for an unknown locale (AC-1)', async () => {
    await expect(render('fr')).rejects.toThrow('NEXT_NOT_FOUND');
  });
});
