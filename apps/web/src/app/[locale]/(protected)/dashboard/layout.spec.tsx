import { isValidElement, Suspense, type ReactElement, type ReactNode } from 'react';
import { requireAccount, UnverifiedBannerGate } from '@/features/auth';
import DashboardLayout from './layout';

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));
vi.mock('@/features/auth', () => ({ requireAccount: vi.fn(), UnverifiedBannerGate: () => null }));

type Props = {
  children?: ReactNode;
  fallback?: ReactElement<Props> | null;
  subtitleSlot?: ReactElement<Props>;
  className?: string;
  title?: string;
  count?: number;
  locale?: string;
  searchParams?: unknown;
};

function collect(node: ReactNode, found: ReactElement<Props>[] = []): ReactElement<Props>[] {
  if (!isValidElement<Props>(node)) return found;
  found.push(node);
  for (const child of [node.props.children].flat()) collect(child, found);
  return found;
}

const child = <p>page</p>;
const layout = async (locale: string) =>
  (await DashboardLayout({
    children: child,
    params: Promise.resolve({ locale }),
  } as never)) as ReactElement<Props>;

describe('dashboard layout (AC-4)', () => {
  it.each(['en', 'uk'])(
    'puts the %s banner gate in its own Suspense before the page, in the page column (AC-4)',
    async (locale) => {
      const tree = await layout(locale);

      expect(tree.type).toBe('div');
      expect(tree.props.className).toBe('page-column');
      const [first, second] = [tree.props.children].flat() as ReactElement<Props>[];
      expect(first?.type).toBe(Suspense);
      expect(first?.props.fallback).toBeNull();
      const gates = collect(first?.props.children);
      expect(gates.map((gate) => [gate.type, gate.props])).toEqual([
        [UnverifiedBannerGate, { locale }],
      ]);
      expect(second).toBe(child);
    },
  );

  it('leaves the account to the gate and resolves while that read never settles (AC-4)', async () => {
    vi.mocked(requireAccount).mockReturnValue(new Promise(() => {}));

    const tree = await layout('en');

    expect(collect(tree).map((element) => element.type)).toContain(UnverifiedBannerGate);
    expect(requireAccount).not.toHaveBeenCalled();
  });
});
