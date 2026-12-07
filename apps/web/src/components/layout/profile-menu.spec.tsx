import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithI18n } from '@/test/render-with-i18n';
import { ProfileMenu } from './profile-menu';

vi.mock('next/navigation', () => ({
  usePathname: () => '/en/dashboard',
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock('@/features/i18n/actions/set-locale-cookie', () => ({ setLocaleCookie: vi.fn() }));

const FULL_NAME = 'Олена Петренко';
const onLogOut = vi.fn();

function renderMenu(fullName: string | null, locale: 'en' | 'uk' = 'en') {
  const view = renderWithI18n(<ProfileMenu fullName={fullName} onLogOut={onLogOut} />, locale);
  return {
    ...view,
    user: userEvent.setup({ pointerEventsCheck: 0 }),
    button: screen.getByRole('button'),
  };
}

const menu = () => screen.getByRole('menu');

beforeEach(() => {
  onLogOut.mockReset();
});

describe('ProfileMenu button (AC-2)', () => {
  it('is named by the Full Name, with aria-hidden initials, and is a closed menu button', () => {
    const { button } = renderMenu(FULL_NAME);

    expect(screen.getByRole('button', { name: FULL_NAME })).toBe(button);
    expect(within(button).getByText('ОП')).toHaveAttribute('aria-hidden', 'true');
    expect(button).toHaveAttribute('aria-haspopup', 'menu');
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('keeps the name visible from md and visually hidden below it, and the chevron from md', () => {
    const { button } = renderMenu(FULL_NAME);

    expect(within(button).getByText(FULL_NAME)).toHaveClass('sr-only', 'md:not-sr-only');
    expect(button.querySelector('svg')).toHaveClass('hidden', 'md:block');
  });

  it('computes the initials with the active locale', () => {
    renderMenu('ada lovelace', 'uk');

    expect(screen.getByText('AL')).toBeInTheDocument();
  });

  it('shows the CircleUser icon instead of empty initials', () => {
    const { button } = renderMenu('   ');

    expect(button.textContent?.trim()).toBe('');
    expect(button.querySelectorAll('svg')).toHaveLength(2);
  });

  it.each([
    ['en', 'Profile'],
    ['uk', 'Профіль'],
  ] as const)('is named %s → %s while the name is unknown, with no initials', (locale, name) => {
    renderMenu(null, locale);

    expect(screen.getByRole('button', { name }).textContent?.trim()).toBe('');
  });

  it('has the narrow padding below sm and the built one from sm (AC-5)', () => {
    const { button } = renderMenu(FULL_NAME);

    expect(button).toHaveClass('px-0', 'sm:px-1');
    expect(button).not.toHaveClass('px-1');
  });
});

describe('ProfileMenu panel (AC-2)', () => {
  it('is a role menu with the label (avatar, name, Personal Workspace), a separator and one Log out item', async () => {
    const { user, button } = renderMenu(FULL_NAME);

    await user.click(button);

    const panel = await screen.findByRole('menu');
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(within(panel).getByText(FULL_NAME)).toBeInTheDocument();
    expect(within(panel).getByText('Personal Workspace')).toBeInTheDocument();
    expect(within(panel).getByText('ОП')).toHaveAttribute('aria-hidden', 'true');
    expect(within(panel).getByRole('separator')).toBeInTheDocument();
    const items = within(panel).getAllByRole('menuitem');
    expect(items).toHaveLength(1);
    expect(items[0]).toHaveAccessibleName('Log out');
    expect(within(panel).queryAllByRole('menuitemradio')).toHaveLength(0);
    expect(within(panel).queryAllByRole('link')).toHaveLength(0);
  });

  it('puts the label, then the separator, then Log out in that order', async () => {
    const { user, button } = renderMenu(FULL_NAME);
    await user.click(button);

    const panel = await screen.findByRole('menu');
    const label = within(panel).getByText('Personal Workspace');
    const separator = within(panel).getByRole('separator');
    const logOut = within(panel).getByRole('menuitem', { name: 'Log out' });
    const follows = (a: Node, b: Node) =>
      Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    expect(follows(label, separator)).toBe(true);
    expect(follows(separator, logOut)).toBe(true);
  });

  it('shows Log out as a destructive item with a hidden LogOut icon', async () => {
    const { user, button } = renderMenu(FULL_NAME);
    await user.click(button);

    const logOut = await screen.findByRole('menuitem', { name: 'Log out' });
    expect(logOut).toHaveClass('text-destructive');
    expect(logOut.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('shows only the Personal Workspace label while the name loads', async () => {
    const { user, button } = renderMenu(null);
    expect(button).toHaveAccessibleName('Profile');

    await user.click(button);

    const panel = await screen.findByRole('menu');
    expect(panel.textContent?.trim()).toBe('Personal WorkspaceLog out');
    expect(panel.querySelector('svg:not([aria-hidden="true"])')).toBeNull();
    expect(within(panel).getAllByRole('menuitem')).toHaveLength(1);
  });

  it.each([
    ['Personal Workspace', 'Log out', 'en'],
    ['Особистий робочий простір', 'Вийти', 'uk'],
  ] as const)('shows %s and %s in %s', async (workspace, logOut, locale) => {
    const { user, button } = renderMenu(FULL_NAME, locale);

    await user.click(button);

    expect(within(await screen.findByRole('menu')).getByText(workspace)).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: logOut })).toBeInTheDocument();
  });

  it('never focuses the label: the first option takes the focus on open', async () => {
    const { user, button } = renderMenu(FULL_NAME);

    await user.click(button);

    await waitFor(() => expect(screen.getByRole('menuitem', { name: 'Log out' })).toHaveFocus());
    expect(within(menu()).getByText('Personal Workspace')).not.toHaveAttribute('tabindex');
  });

  it('calls onLogOut once when Log out is chosen, by click and by Enter', async () => {
    const { user, button } = renderMenu(FULL_NAME);
    await user.click(button);

    await user.click(await screen.findByRole('menuitem', { name: 'Log out' }));
    await waitFor(() => expect(onLogOut).toHaveBeenCalledTimes(1));

    await user.keyboard('{Enter}');
    await waitFor(() => expect(screen.getByRole('menuitem', { name: 'Log out' })).toHaveFocus());
    await user.keyboard('{Enter}');
    await waitFor(() => expect(onLogOut).toHaveBeenCalledTimes(2));
  });

  it('does not call onLogOut on Escape', async () => {
    const { user, button } = renderMenu(FULL_NAME);
    await user.click(button);
    await screen.findByRole('menu');

    await user.keyboard('{Escape}');

    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
    expect(onLogOut).not.toHaveBeenCalled();
    await waitFor(() => expect(button).toHaveFocus());
  });
});

describe('ProfileMenu and Welcome', () => {
  it('has no link to /welcome, closed or open', async () => {
    const { container, user, button } = renderMenu(FULL_NAME);
    const hrefs = () =>
      Array.from(container.ownerDocument.querySelectorAll('[href]')).map((node) =>
        node.getAttribute('href'),
      );
    expect(hrefs().filter((href) => href?.includes('welcome'))).toEqual([]);

    await user.click(button);
    await screen.findByRole('menu');

    expect(hrefs().filter((href) => href?.includes('welcome'))).toEqual([]);
  });
});
