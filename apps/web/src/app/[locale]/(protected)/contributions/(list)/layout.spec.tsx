import { isValidElement, Suspense, type ReactElement, type ReactNode } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { ContributionList, ContributionTableFallback } from '@/features/contributions';
import ContributionsListLayout from './layout';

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

const child = <p>page</p>;
const render = (locale: string) =>
  ContributionsListLayout({ children: child, params: Promise.resolve({ locale }) } as never);

describe('contributions list layout', () => {
  it.each([
    ['en', 'Contributions', 'Time you invested in your goals.'],
    ['uk', 'Внески', 'Час, який ви вклали у свої цілі.'],
  ])(
    'renders the %s header with no actions and no back link (AC-1)',
    async (locale, title, subtitle) => {
      const tree = collect((await render(locale)) as ReactNode);

      const headers = tree.filter((element) => element.type === PageHeader);
      expect(headers).toHaveLength(1);
      expect(headers[0]?.props).toMatchObject({ title, subtitle });
      expect(headers[0]?.props.actions).toBeUndefined();
      expect(headers[0]?.props.backHref).toBeUndefined();
    },
  );

  it.each(['en', 'uk'])(
    'renders the header, then the page, then the list in a Suspense with the table fallback, for %s (AC-1, AC-3)',
    async (locale) => {
      const tree = collect((await render(locale)) as ReactNode);

      const boundary = tree.find((element) => element.type === Suspense);
      expect((boundary?.props.fallback as ReactElement).type).toBe(ContributionTableFallback);
      const list = tree.find((element) => element.type === ContributionList);
      expect(list?.props.locale).toBe(locale);
      expect(collect(boundary?.props.children)).toContain(list);
      const header = tree.findIndex((element) => element.type === PageHeader);
      const page = tree.indexOf(child as ReactElement<Props>);
      expect(header).toBeGreaterThanOrEqual(0);
      expect(page).toBeGreaterThan(header);
      expect(page).toBeLessThan(tree.indexOf(boundary!));
    },
  );

  it('calls notFound() for an unknown locale (AC-1)', async () => {
    await expect(render('fr')).rejects.toThrow('NEXT_NOT_FOUND');
  });
});
