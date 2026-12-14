import { isValidElement, Suspense, type ReactElement, type ReactNode } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { PageRereadListener } from '@/components/layout/page-reread-listener';
import { readSidebarCollapsed, setSidebarCookie } from '@/features/app-shell';
import { ShellProfile, ShellProfileMenu, SignedOutListener } from '@/features/auth';
import ProtectedLayout, { instant } from './layout';

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));
vi.mock('@/features/app-shell', () => ({
  readSidebarCollapsed: vi.fn(),
  setSidebarCookie: vi.fn(),
}));
vi.mock('@/features/auth', () => ({
  ShellProfile: () => null,
  ShellProfileMenu: () => null,
  SignedOutListener: () => null,
}));

type Props = { children?: ReactNode; [key: string]: unknown };

function findElement(node: ReactNode, type: unknown): ReactElement<Props> | undefined {
  if (!isValidElement<Props>(node)) return undefined;
  if (node.type === type) return node;
  for (const child of [node.props.children].flat()) {
    const found = findElement(child, type);
    if (found) return found;
  }
  return undefined;
}

const child = <p>page</p>;
const render = (locale: string) =>
  ProtectedLayout({ children: child, params: Promise.resolve({ locale }) });

beforeEach(() => {
  vi.mocked(readSidebarCollapsed).mockReset().mockResolvedValue(false);
});

describe('(protected) layout', () => {
  it('opts out of the static shell so it can read the sidebar cookie (AC-2)', () => {
    expect(instant).toBe(false);
  });

  it.each([[true], [false]])('hands the stored collapsed=%s to AppShell (AC-2)', async (stored) => {
    vi.mocked(readSidebarCollapsed).mockResolvedValue(stored);

    const shell = findElement(await render('en'), AppShell);

    expect(shell?.props.collapsed).toBe(stored);
  });

  it('passes the setSidebarCookie Server Function as onCollapsedChange (AC-2)', async () => {
    const shell = findElement(await render('en'), AppShell);

    expect(shell?.props.onCollapsedChange).toBe(setSidebarCookie);
  });

  it('returns AppShell with the children after SignedOutListener and PageRereadListener, no Suspense around them (AC-6, AC-1)', async () => {
    const tree = (await render('en')) as ReactElement<Props>;

    expect(tree.type).toBe(AppShell);
    const [signedOut, reread, page, ...rest] = [
      tree.props.children,
    ].flat() as ReactElement<Props>[];
    expect(signedOut.type).toBe(SignedOutListener);
    expect(reread.type).toBe(PageRereadListener);
    expect(page).toBe(child);
    expect(rest).toHaveLength(0);
  });

  it('keeps SignedOutListener outside the profile Suspense (AC-6)', async () => {
    const shell = findElement(await render('en'), AppShell);

    const profile = shell?.props.profile as ReactElement<Props>;
    expect(findElement(profile, SignedOutListener)).toBeUndefined();
  });

  it('streams only the profile: Suspense with a neutral ShellProfileMenu fallback around ShellProfile (AC-2, AC-6)', async () => {
    const shell = findElement(await render('uk'), AppShell);

    const profile = shell?.props.profile as ReactElement<Props>;
    expect(profile.type).toBe(Suspense);
    const fallback = profile.props.fallback as ReactElement<Props>;
    expect(fallback.type).toBe(ShellProfileMenu);
    expect(fallback.props.fullName).toBeNull();
    const content = profile.props.children as ReactElement<Props>;
    expect(content.type).toBe(ShellProfile);
    expect(content.props.locale).toBe('uk');
  });

  it.each([['fr'], ['EN'], ['favicon.ico']])(
    'calls notFound() for locale %j (AC-5)',
    async (locale) => {
      await expect(render(locale)).rejects.toThrow('NEXT_NOT_FOUND');
    },
  );
});
