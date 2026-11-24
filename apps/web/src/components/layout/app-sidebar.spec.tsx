import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithI18n } from '@/test/render-with-i18n';
import { AppSidebar } from './app-sidebar';

vi.mock('next/navigation', () => ({
  usePathname: () => '/en/dashboard',
  useRouter: () => ({ push: vi.fn() }),
}));

function renderSidebar(
  collapsed: boolean,
  onCollapsedChange = vi.fn().mockResolvedValue(undefined),
) {
  renderWithI18n(<AppSidebar collapsed={collapsed} onCollapsedChange={onCollapsedChange} />);
  return { user: userEvent.setup(), onCollapsedChange };
}

const label = (link: HTMLElement) => within(link).getByText(link.textContent as string);

describe('AppSidebar', () => {
  it('is a navigation named Main navigation, hidden below md (AC-2, AC-3)', () => {
    renderSidebar(false);

    const nav = screen.getByRole('navigation', { name: 'Main navigation' });
    const hiddenBelowMd = nav.closest('.hidden');
    expect(hiddenBelowMd).not.toBeNull();
    expect(hiddenBelowMd).toHaveClass('md:flex');
  });

  it('shows the eight labelled links and the Workspace heading when expanded (AC-2)', () => {
    renderSidebar(false);

    expect(screen.getAllByRole('link')).toHaveLength(8);
    expect(screen.getByText('Workspace')).not.toHaveClass('sr-only');
    for (const link of screen.getAllByRole('link')) expect(label(link)).not.toHaveClass('sr-only');
  });

  it('has a Collapse button with aria-expanded true after the last link, controlling the nav (AC-2)', () => {
    renderSidebar(false);

    const button = screen.getByRole('button', { name: 'Collapse' });
    const links = screen.getAllByRole('link');
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(links.at(-1)?.compareDocumentPosition(button)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(button.getAttribute('aria-controls')).toBe(
      screen.getByRole('navigation', { name: 'Main navigation' }).id,
    );
  });

  it('collapses on click: Expand, icon-only links with kept names, onCollapsedChange(true) once (AC-2)', async () => {
    const { user, onCollapsedChange } = renderSidebar(false);

    await user.click(screen.getByRole('button', { name: 'Collapse' }));

    const expand = screen.getByRole('button', { name: 'Expand' });
    expect(expand).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('button', { name: 'Collapse' })).toBeNull();
    for (const name of ['Dashboard', 'Projects', 'Goals', 'Settings', 'Account']) {
      expect(label(screen.getByRole('link', { name }))).toHaveClass('sr-only');
    }
    expect(screen.getByText('Workspace')).toHaveClass('sr-only');
    expect(onCollapsedChange).toHaveBeenCalledExactlyOnceWith(true);
  });

  it('expands again on the second click and calls onCollapsedChange(false) (AC-2)', async () => {
    const { user, onCollapsedChange } = renderSidebar(false);

    await user.click(screen.getByRole('button', { name: 'Collapse' }));
    await user.click(screen.getByRole('button', { name: 'Expand' }));

    expect(screen.getByRole('button', { name: 'Collapse' })).toBeInTheDocument();
    expect(label(screen.getByRole('link', { name: 'Dashboard' }))).not.toHaveClass('sr-only');
    expect(onCollapsedChange.mock.calls).toEqual([[true], [false]]);
  });

  it('renders the stored collapsed state at once, with no change before an interaction (AC-2)', () => {
    const { onCollapsedChange } = renderSidebar(true);

    expect(screen.getByRole('button', { name: 'Expand' })).toBeInTheDocument();
    expect(label(screen.getByRole('link', { name: 'Dashboard' }))).toHaveClass('sr-only');
    expect(onCollapsedChange).not.toHaveBeenCalled();
  });

  it('keeps the new state when onCollapsedChange rejects (AC-2)', async () => {
    const { user } = renderSidebar(false, vi.fn().mockRejectedValue(new Error('network')));

    await user.click(screen.getByRole('button', { name: 'Collapse' }));

    expect(screen.getByRole('button', { name: 'Expand' })).toBeInTheDocument();
  });

  it('shows a tooltip with the label on keyboard focus of a collapsed link, and Escape hides it (AC-2)', async () => {
    const { user } = renderSidebar(true);

    screen.getByRole('link', { name: 'Projects' }).focus();

    const tooltip = await screen.findByRole('tooltip');
    expect(tooltip).toHaveTextContent('Projects');
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('tooltip')).toBeNull());
  });

  it('shows a tooltip with the label on hover of a collapsed link (AC-2)', async () => {
    const { user } = renderSidebar(true);

    await user.hover(screen.getByRole('link', { name: 'Goals' }));

    expect(await screen.findByRole('tooltip', {}, { timeout: 3000 })).toHaveTextContent('Goals');
  });

  it('shows no tooltip for an expanded sidebar on focus (AC-2)', async () => {
    renderSidebar(false);

    screen.getByRole('link', { name: 'Projects' }).focus();

    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(screen.queryByRole('tooltip')).toBeNull();
  });
});
