import { isValidElement, Suspense, type ReactElement, type ReactNode } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { ProfileMenu } from '@/components/layout/profile-menu';
import { readSidebarCollapsed, setSidebarCookie } from '@/features/app-shell';
import { ShellProfile } from '@/features/auth';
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
vi.mock('@/features/auth', () => ({ ShellProfile: () => null }));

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

  it('returns AppShell with the children as its direct child, no Suspense around them (AC-6)', async () => {
    const tree = await render('en');

    expect(isValidElement(tree) && tree.type).toBe(AppShell);
    expect((tree as ReactElement<Props>).props.children).toBe(child);
  });

  it('streams only the profile: Suspense with a neutral ProfileMenu fallback around ShellProfile (AC-6, AC-7)', async () => {
    const shell = findElement(await render('uk'), AppShell);

    const profile = shell?.props.profile as ReactElement<Props>;
    expect(profile.type).toBe(Suspense);
    const fallback = profile.props.fallback as ReactElement<Props>;
    expect(fallback.type).toBe(ProfileMenu);
    expect(fallback.props).toEqual({ fullName: null });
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
