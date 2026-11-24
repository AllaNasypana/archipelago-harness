import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithI18n } from '@/test/render-with-i18n';
import { ProfileMenu } from './profile-menu';

vi.mock('next/navigation', () => ({
  usePathname: () => '/en/dashboard',
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock('@/features/i18n/actions/set-locale-cookie', () => ({ setLocaleCookie: vi.fn() }));

const FULL_NAME = 'Олена Петренко';
const LOG_OUT = <button type="button">Log out</button>;

function renderMenu(fullName: string | null, locale: 'en' | 'uk' = 'en') {
  renderWithI18n(<ProfileMenu fullName={fullName} logOut={LOG_OUT} />, locale);
  return { user: userEvent.setup(), button: screen.getByRole('button') };
}

const panelOf = (button: HTMLElement) =>
  document.getElementById(button.getAttribute('aria-controls') ?? '') as HTMLElement;

describe('ProfileMenu with a known name', () => {
  it('has the Full Name as the accessible name and aria-hidden initials (AC-1)', () => {
    renderMenu(FULL_NAME);

    const button = screen.getByRole('button', { name: FULL_NAME });
    const initials = within(button).getByText('ОП');
    expect(initials).toHaveAttribute('aria-hidden', 'true');
  });

  it('keeps the name visible from md and visually hidden below it (AC-1)', () => {
    renderMenu(FULL_NAME);

    const name = within(screen.getByRole('button', { name: FULL_NAME })).getByText(FULL_NAME);
    expect(name).toHaveClass('sr-only', 'md:not-sr-only');
  });

  it('computes the initials with the active locale (AC-1)', () => {
    renderMenu('ada lovelace', 'uk');

    expect(screen.getByText('AL')).toBeInTheDocument();
  });

  it('starts closed: aria-expanded false and no panel content (AC-4)', () => {
    const { button } = renderMenu(FULL_NAME);

    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Personal Workspace')).toBeNull();
  });

  it('opens on click: avatar, Full Name and Personal Workspace, aria-controls to the panel (AC-4)', async () => {
    const { user, button } = renderMenu(FULL_NAME);

    await user.click(button);

    expect(button).toHaveAttribute('aria-expanded', 'true');
    const panel = panelOf(button);
    expect(panel).toBeInTheDocument();
    expect(within(panel).getByText(FULL_NAME)).toBeInTheDocument();
    expect(within(panel).getByText('Personal Workspace')).toBeInTheDocument();
    expect(within(panel).getByText('ОП')).toHaveAttribute('aria-hidden', 'true');
  });

  it.each([
    ['Enter', '{Enter}'],
    ['Space', ' '],
    ['ArrowDown', '{ArrowDown}'],
  ])('opens with the %s key and keeps focus on the button (AC-4)', async (_name, key) => {
    const { user, button } = renderMenu(FULL_NAME);

    button.focus();
    await user.keyboard(key);

    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(within(panelOf(button)).getByText('Personal Workspace')).toBeInTheDocument();
    expect(button).toHaveFocus();
  });

  it('shows Особистий робочий простір in uk (AC-4)', async () => {
    const { user, button } = renderMenu(FULL_NAME, 'uk');

    await user.click(button);

    expect(within(panelOf(button)).getByText('Особистий робочий простір')).toBeInTheDocument();
  });

  it('closes on Escape with focus on the button (AC-4)', async () => {
    const { user, button } = renderMenu(FULL_NAME);
    await user.click(button);

    await user.keyboard('{Escape}');

    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Personal Workspace')).toBeNull();
    expect(button).toHaveFocus();
  });

  it('closes on a click outside (AC-4)', async () => {
    const { user, button } = renderMenu(FULL_NAME);
    await user.click(button);

    await user.click(document.body);

    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Personal Workspace')).toBeNull();
  });

  it('does not close on a click inside the panel (AC-4)', async () => {
    const { user, button } = renderMenu(FULL_NAME);
    await user.click(button);

    await user.click(within(panelOf(button)).getByText('Personal Workspace'));

    expect(button).toHaveAttribute('aria-expanded', 'true');
  });

  it('closes when the button is activated again, with focus on it (AC-4)', async () => {
    const { user, button } = renderMenu(FULL_NAME);
    await user.click(button);

    await user.click(button);

    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).toHaveFocus();
  });

  it('has the slot as the only interactive item: one button, no link, no menuitem, no role menu (AC-1)', async () => {
    const { user, button } = renderMenu(FULL_NAME);
    await user.click(button);

    const panel = panelOf(button);
    expect(within(panel).getAllByRole('button')).toHaveLength(1);
    expect(within(panel).getByRole('button', { name: 'Log out' })).toBeInTheDocument();
    expect(within(panel).queryAllByRole('link')).toHaveLength(0);
    expect(within(panel).queryAllByRole('menuitem')).toHaveLength(0);
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('shows the header, then a divider, then the slot (AC-1)', async () => {
    const { user, button } = renderMenu(FULL_NAME);
    await user.click(button);

    const [header, divider, slot, ...rest] = Array.from(panelOf(button).children);
    expect(header).toHaveTextContent('Personal Workspace');
    expect(divider).toHaveClass('border-t');
    expect(divider).toBeEmptyDOMElement();
    expect(slot).toBe(within(panelOf(button)).getByRole('button', { name: 'Log out' }));
    expect(rest).toHaveLength(0);
  });

  it('moves focus from the profile button to the slot with Tab (AC-1)', async () => {
    const { user, button } = renderMenu(FULL_NAME);
    await user.click(button);

    await user.tab();

    expect(within(panelOf(button)).getByRole('button', { name: 'Log out' })).toHaveFocus();
  });

  it('closes on Escape from the slot, with focus back on the profile button (AC-1)', async () => {
    const { user, button } = renderMenu(FULL_NAME);
    await user.click(button);
    await user.tab();

    await user.keyboard('{Escape}');

    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).toHaveFocus();
  });

  it('renders the slot when the name is unknown (AC-1)', async () => {
    const { user, button } = renderMenu(null);
    await user.click(button);

    expect(within(panelOf(button)).getByRole('button', { name: 'Log out' })).toBeInTheDocument();
  });

  it('shows the CircleUser icon instead of empty initials (AC-1)', () => {
    renderMenu('   ');

    const button = screen.getByRole('button');
    expect(button.textContent?.trim()).toBe('');
    // CircleUser avatar + ChevronDown, against the ChevronDown alone when initials exist.
    expect(button.querySelectorAll('svg')).toHaveLength(2);
  });
});

describe('ProfileMenu without a name (AC-7)', () => {
  it.each([
    ['en', 'Profile'],
    ['uk', 'Профіль'],
  ] as const)('has the accessible name %s → %s and no initials (AC-7)', (locale, name) => {
    renderMenu(null, locale);

    const button = screen.getByRole('button', { name });
    expect(button.textContent?.trim()).toBe('');
  });

  it.each([
    ['en', 'Personal Workspace'],
    ['uk', 'Особистий робочий простір'],
  ] as const)(
    'shows only %s → %s in the panel, without avatar or name (AC-7)',
    async (locale, text) => {
      const { user, button } = renderMenu(null, locale);

      await user.click(button);

      const panel = panelOf(button);
      expect(button).toHaveAttribute('aria-expanded', 'true');
      expect(panel.textContent?.trim()).toBe(`${text}Log out`);
      expect(panel.querySelector('svg')).toBeNull();
    },
  );
});

describe('ProfileMenu and Welcome', () => {
  it('has no link to /welcome, closed or open (AC-4)', async () => {
    const { container } = renderWithI18n(<ProfileMenu fullName={FULL_NAME} logOut={LOG_OUT} />);
    const hrefs = () =>
      Array.from(container.ownerDocument.querySelectorAll('[href]')).map((node) =>
        node.getAttribute('href'),
      );
    expect(hrefs().filter((href) => href?.includes('welcome'))).toEqual([]);

    await userEvent.setup().click(screen.getByRole('button'));

    expect(hrefs().filter((href) => href?.includes('welcome'))).toEqual([]);
  });
});
