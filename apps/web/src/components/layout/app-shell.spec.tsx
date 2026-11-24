import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithI18n } from '@/test/render-with-i18n';
import { AppShell } from './app-shell';

vi.mock('next/navigation', () => ({
  usePathname: () => '/en/dashboard',
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock('@/features/i18n/actions/set-locale-cookie', () => ({ setLocaleCookie: vi.fn() }));

function renderShell(collapsed = false, onCollapsedChange = vi.fn()) {
  renderWithI18n(
    <AppShell
      collapsed={collapsed}
      onCollapsedChange={onCollapsedChange}
      profile={<div>profile slot</div>}
    >
      <p>page content</p>
    </AppShell>,
  );
  return onCollapsedChange;
}

describe('AppShell', () => {
  it('has one banner, one labelled navigation and one main (AC-1, AC-2)', () => {
    renderShell();

    expect(screen.getAllByRole('banner')).toHaveLength(1);
    expect(screen.getAllByRole('navigation', { name: 'Main navigation' })).toHaveLength(1);
    expect(screen.getAllByRole('main')).toHaveLength(1);
  });

  it('renders the children inside main and the profile slot inside the banner (AC-1)', () => {
    renderShell();

    expect(screen.getByRole('main')).toContainElement(screen.getByText('page content'));
    expect(screen.getByRole('banner')).toContainElement(screen.getByText('profile slot'));
  });

  it('lets the main column shrink so nothing scrolls horizontally (AC-3)', () => {
    renderShell();

    expect(screen.getByRole('main')).toHaveClass('min-w-0');
  });

  it('passes collapsed to the sidebar: collapsed shows the Expand control (AC-2)', () => {
    renderShell(true);

    expect(screen.getByRole('button', { name: 'Expand' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Collapse' })).toBeNull();
  });

  it('passes onCollapsedChange to the sidebar (AC-2)', async () => {
    const onCollapsedChange = renderShell(false);

    await userEvent.setup().click(screen.getByRole('button', { name: 'Collapse' }));

    expect(onCollapsedChange).toHaveBeenCalledExactlyOnceWith(true);
  });
});
