import { isValidElement, Suspense, type ReactElement, type ReactNode } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import {
  AddContribution,
  ContributionAddAction,
  ContributionEditGate,
  ContributionFormGate,
  ContributionList,
  ContributionListEmptyGate,
  ContributionRangeTotalGate,
  ContributionSavedRegion,
  ContributionTableFallback,
  DeleteContribution,
} from '@/features/contributions';
import ContributionsListLayout from './layout';

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));

type Props = { children?: ReactNode; fallback?: ReactNode } & Record<string, unknown>;

/** Every element of the tree, through `children` and through any prop that holds an element (a slot). */
function collect(node: ReactNode, found: ReactElement<Props>[] = []): ReactElement<Props>[] {
  if (Array.isArray(node)) {
    for (const item of node) collect(item as ReactNode, found);
    return found;
  }
  if (!isValidElement<Props>(node)) return found;
  found.push(node);
  for (const value of Object.values(node.props)) collect(value as ReactNode, found);
  return found;
}

const child = <p>page</p>;
const render = (locale: string) =>
  ContributionsListLayout({ children: child, params: Promise.resolve({ locale }) } as never);
const treeOf = async (locale: string) => collect((await render(locale)) as ReactNode);
const suspenseAround = (tree: ReactElement<Props>[], type: unknown) =>
  tree.find(
    (element) =>
      element.type === Suspense && collect(element.props.children).some((e) => e.type === type),
  );

describe('contributions list layout (US-04-04-web)', () => {
  it.each([
    ['en', 'Contributions', 'Time you invested in your goals.'],
    ['uk', 'Внески', 'Час, який ви вклали у свої цілі.'],
  ])(
    'renders the %s header with the Add Contribution slot and no back link (AC-1)',
    async (locale, title, subtitle) => {
      const tree = await treeOf(locale);

      const headers = tree.filter((element) => element.type === PageHeader);
      expect(headers).toHaveLength(1);
      expect(headers[0]?.props).toMatchObject({ title, subtitle });
      expect(headers[0]?.props.backHref).toBeUndefined();
      expect(headers[0]?.props.actions).toBeDefined();
    },
  );

  it.each(['en', 'uk'])(
    'puts ContributionAddAction for %s in the header actions inside a Suspense with no fallback (AC-1)',
    async (locale) => {
      const tree = await treeOf(locale);

      const header = tree.find((element) => element.type === PageHeader);
      const slot = header?.props.actions as ReactElement<Props>;
      expect(slot.type).toBe(Suspense);
      expect(slot.props.fallback ?? null).toBeNull();
      const action = collect(slot.props.children).find((e) => e.type === ContributionAddAction);
      expect(action?.props.locale).toBe(locale);
    },
  );

  it.each(['en', 'uk'])(
    'wraps header, page and list in one AddContribution owner with the dialog slot for %s (AC-1, AC-4)',
    async (locale) => {
      const tree = await treeOf(locale);

      const owners = tree.filter((element) => element.type === AddContribution);
      expect(owners).toHaveLength(1);
      const owner = owners[0] as ReactElement<Props>;
      const inside = collect(owner.props.children);
      expect(inside.some((e) => e.type === PageHeader)).toBe(true);
      expect(inside).toContain(child);
      expect(inside.some((e) => e.type === ContributionList)).toBe(true);
      const dialog = owner.props.dialog as ReactElement<Props>;
      expect(dialog.type).toBe(Suspense);
      expect(dialog.props.fallback ?? null).toBeNull();
      const gate = collect(dialog.props.children).find((e) => e.type === ContributionFormGate);
      expect(gate?.props.locale).toBe(locale);
    },
  );

  it.each(['en', 'uk'])(
    'renders the header, then the page, then the list in a Suspense with the table fallback, for %s (AC-1)',
    async (locale) => {
      const tree = await treeOf(locale);

      const boundary = suspenseAround(tree, ContributionList) as ReactElement<Props>;
      expect((boundary.props.fallback as ReactElement).type).toBe(ContributionTableFallback);
      const list = collect(boundary.props.children).find((e) => e.type === ContributionList);
      expect(list?.props.locale).toBe(locale);
      const header = tree.findIndex((element) => element.type === PageHeader);
      const page = tree.indexOf(child as ReactElement<Props>);
      expect(header).toBeGreaterThanOrEqual(0);
      expect(page).toBeGreaterThan(header);
      expect(page).toBeLessThan(tree.indexOf(boundary));
    },
  );

  it.each(['en', 'uk'])(
    'gives the list its empty slot: ContributionListEmptyGate for %s in a Suspense with the table fallback (AC-1)',
    async (locale) => {
      const tree = await treeOf(locale);

      const list = tree.find((element) => element.type === ContributionList) as ReactElement<Props>;
      const empty = list.props.empty as ReactElement<Props>;
      expect(empty.type).toBe(Suspense);
      expect((empty.props.fallback as ReactElement).type).toBe(ContributionTableFallback);
      const gate = collect(empty.props.children).find((e) => e.type === ContributionListEmptyGate);
      expect(gate?.props.locale).toBe(locale);
    },
  );

  it.each(['en', 'uk'])(
    'puts the range and total gate for %s in a Suspense with no fallback, after the page and before the list (US-04-06-web AC-1)',
    async (locale) => {
      const tree = await treeOf(locale);

      const boundary = suspenseAround(tree, ContributionRangeTotalGate) as ReactElement<Props>;
      expect(boundary).toBeDefined();
      expect(boundary.props.fallback ?? null).toBeNull();
      const gate = collect(boundary.props.children).find(
        (e) => e.type === ContributionRangeTotalGate,
      );
      expect(gate?.props.locale).toBe(locale);
      const owner = tree.find((element) => element.type === AddContribution) as ReactElement<Props>;
      expect(collect(owner.props.children)).toContain(boundary);
      const list = suspenseAround(tree, ContributionList) as ReactElement<Props>;
      const page = tree.indexOf(child as ReactElement<Props>);
      expect(tree.indexOf(boundary)).toBeGreaterThan(page);
      expect(tree.indexOf(boundary)).toBeLessThan(tree.indexOf(list));
    },
  );

  it.each(['en', 'uk'])(
    'puts the saved-line region for %s inside the owner, after the page and before the range gate, outside any Suspense (US-04-19-web AC-4)',
    async (locale) => {
      const tree = await treeOf(locale);

      const regions = tree.filter((element) => element.type === ContributionSavedRegion);
      expect(regions).toHaveLength(1);
      const region = regions[0] as ReactElement<Props>;
      expect(region.props.locale).toBe(locale);
      const owner = tree.find((element) => element.type === AddContribution) as ReactElement<Props>;
      expect(collect(owner.props.children)).toContain(region);
      const page = tree.indexOf(child as ReactElement<Props>);
      const range = suspenseAround(tree, ContributionRangeTotalGate) as ReactElement<Props>;
      expect(tree.indexOf(region)).toBeGreaterThan(page);
      expect(tree.indexOf(region)).toBeLessThan(tree.indexOf(range));
      const wrapping = tree.filter(
        (element) => element.type === Suspense && collect(element.props.children).includes(region),
      );
      expect(wrapping).toHaveLength(0);
    },
  );

  it.each(['en', 'uk'])(
    'wraps only the list in DeleteContribution inside ContributionEditGate for %s, inside the table Suspense and the Add owner (US-04-07-web AC-1, C4, US-04-08-web AC-1, C3)',
    async (locale) => {
      const tree = await treeOf(locale);

      const gates = tree.filter((element) => element.type === ContributionEditGate);
      expect(gates).toHaveLength(1);
      const gate = gates[0] as ReactElement<Props>;
      expect(gate.props.locale).toBe(locale);
      const owners = tree.filter((element) => element.type === DeleteContribution);
      expect(owners).toHaveLength(1);
      const owner = owners[0] as ReactElement<Props>;
      expect(gate.props.children).toBe(owner);
      const inside = collect(owner.props.children);
      expect(inside.some((e) => e.type === ContributionList)).toBe(true);
      expect(inside.some((e) => e.type === PageHeader)).toBe(false);
      expect(inside).not.toContain(child);
      expect(collect(gate.props.children).some((e) => e.type === ContributionList)).toBe(true);
      const boundary = suspenseAround(tree, ContributionEditGate) as ReactElement<Props>;
      expect((boundary.props.fallback as ReactElement).type).toBe(ContributionTableFallback);
      const add = tree.find((element) => element.type === AddContribution) as ReactElement<Props>;
      expect(collect(add.props.children)).toContain(gate);
    },
  );

  it('calls notFound() for an unknown locale (AC-1)', async () => {
    await expect(render('fr')).rejects.toThrow('NEXT_NOT_FOUND');
  });
});
