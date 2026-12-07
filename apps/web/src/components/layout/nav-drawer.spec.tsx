import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { renderWithI18n } from '@/test/render-with-i18n';
import { NavDrawer } from './nav-drawer';

vi.mock('next/navigation', () => ({
  usePathname: () => '/en/dashboard',
  useRouter: () => ({ push: vi.fn() }),
}));

function renderDrawer(locale: 'en' | 'uk' = 'en') {
  renderWithI18n(<NavDrawer />, locale);
  // pointer-events: none on body while the modal is open would block a click outside it.
  return { user: userEvent.setup({ pointerEventsCheck: 0 }) };
}

// `hidden: true`: while the modal is open the page behind it is aria-hidden.
const menuButton = (name = 'Menu') => screen.getByRole('button', { name, hidden: true });
const dialog = (name = 'Menu') => screen.getByRole('dialog', { name });

async function open() {
  const view = renderDrawer();
  await view.user.click(menuButton());
  return view;
}

describe('NavDrawer', () => {
  it('has a closed Menu button with aria-expanded false and no dialog (AC-3)', () => {
    renderDrawer();

    expect(menuButton()).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('never shrinks below its size (AC-5)', () => {
    renderDrawer();

    expect(menuButton()).toHaveClass('shrink-0');
  });

  it('is shown only below md (AC-3)', () => {
    renderDrawer();

    expect(menuButton().closest('.md\\:hidden')).not.toBeNull();
  });

  it('opens a modal dialog named Menu with the same navigation, always expanded (AC-3)', async () => {
    await open();

    expect(menuButton()).toHaveAttribute('aria-expanded', 'true');
    expect(dialog()).toHaveAttribute('aria-modal', 'true');
    const nav = within(dialog()).getByRole('navigation', { name: 'Main navigation' });
    const links = within(nav).getAllByRole('link');
    expect(links).toHaveLength(8);
    for (const link of links) {
      expect(within(link).getByText(link.textContent as string)).not.toHaveClass('sr-only');
    }
  });

  it('has no Collapse or Expand control (AC-3)', async () => {
    await open();

    expect(within(dialog()).queryByRole('button', { name: /collapse|expand/i })).toBeNull();
  });

  it('moves focus into the drawer, onto the first link (AC-3)', async () => {
    await open();

    await waitFor(() => expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveFocus());
  });

  it('keeps Tab and Shift+Tab inside the dialog (AC-3)', async () => {
    const { user } = await open();
    const close = within(dialog()).getByRole('button', { name: 'Close menu' });

    close.focus();
    await user.tab();
    expect(dialog()).toContainElement(document.activeElement as HTMLElement);

    screen.getByRole('link', { name: 'Dashboard' }).focus();
    await user.tab({ shift: true });
    expect(dialog()).toContainElement(document.activeElement as HTMLElement);
  });

  it('makes the page behind inert to assistive technology (AC-3)', async () => {
    await open();

    expect(screen.queryByRole('button', { name: 'Menu' })).toBeNull();
  });

  it.each([
    ['Escape', async (user: ReturnType<typeof userEvent.setup>) => user.keyboard('{Escape}')],
    [
      'the Close menu button',
      async (user: ReturnType<typeof userEvent.setup>) =>
        user.click(within(dialog()).getByRole('button', { name: 'Close menu' })),
    ],
    [
      'a click on the backdrop',
      async (user: ReturnType<typeof userEvent.setup>) => user.click(document.body),
    ],
    [
      'a click on a link',
      async (user: ReturnType<typeof userEvent.setup>) =>
        user.click(within(dialog()).getByRole('link', { name: 'Goals' })),
    ],
    [
      'a click on the current page link',
      async (user: ReturnType<typeof userEvent.setup>) =>
        user.click(within(dialog()).getByRole('link', { name: 'Dashboard' })),
    ],
  ])('closes on %s and returns focus to the Menu button (AC-3)', async (_name, close) => {
    const { user } = await open();

    await close(user);

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(menuButton()).toHaveFocus());
    expect(menuButton()).toHaveAttribute('aria-expanded', 'false');
  });

  it('can be reopened after closing (AC-3)', async () => {
    const { user } = await open();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    await user.click(menuButton());

    expect(dialog()).toBeInTheDocument();
  });

  it('uses the uk names Меню and Закрити меню (AC-3)', async () => {
    const { user } = renderDrawer('uk');

    await user.click(menuButton('Меню'));

    expect(dialog('Меню')).toBeInTheDocument();
    expect(
      within(dialog('Меню')).getByRole('button', { name: 'Закрити меню' }),
    ).toBeInTheDocument();
    expect(
      within(dialog('Меню')).getByRole('navigation', { name: 'Основна навігація' }),
    ).toBeInTheDocument();
  });
});

describe('NavDrawer with the leave guard (AC-1)', () => {
  function ArmButton() {
    const guard = useLeaveGuard();
    return (
      <button type="button" onClick={() => guard.arm(() => {})}>
        arm
      </button>
    );
  }

  it('closes before the dialog opens, and stays closed on Stay on Page (A4)', async () => {
    renderWithI18n(
      <>
        <ArmButton />
        <NavDrawer />
      </>,
    );
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByRole('button', { name: 'arm' }));
    await user.click(menuButton());

    await user.click(within(dialog()).getByRole('link', { name: 'Goals' }));

    expect(await screen.findByRole('dialog', { name: 'Unsaved changes' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: 'Menu' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Stay on Page' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});
