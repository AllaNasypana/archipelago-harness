import { screen, within } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import { AppHeader } from './app-header';

vi.mock('next/navigation', () => ({
  usePathname: () => '/en/dashboard',
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock('@/features/i18n/actions/set-locale-cookie', () => ({ setLocaleCookie: vi.fn() }));

function renderHeader(locale: 'en' | 'uk' = 'en') {
  return renderWithI18n(<AppHeader profile={<div>profile slot</div>} />, locale);
}

describe('AppHeader language controls and widths (AC-3, AC-5)', () => {
  it('renders both language controls: the toggle and the menu button', () => {
    renderHeader();

    expect(screen.getByRole('group', { name: 'Language' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Language: EN' })).toHaveAttribute(
      'aria-haspopup',
      'menu',
    );
  });

  it('shows the toggle from xs and the menu below it, by CSS only', () => {
    renderHeader();

    const toggle = screen.getByRole('group', { name: 'Language' }).closest('.xs\\:flex');
    expect(toggle).toHaveClass('hidden');
    const menu = screen.getByRole('button', { name: 'Language: EN' }).closest('.xs\\:hidden');
    expect(menu).not.toBeNull();
  });

  it('names the menu in uk', () => {
    renderHeader('uk');

    expect(screen.getByRole('button', { name: 'Мова: УКР' })).toBeInTheDocument();
  });

  it('has the narrow padding below sm and the built one from sm', () => {
    renderHeader();

    const header = screen.getByRole('banner');
    expect(header).toHaveClass('px-2', 'sm:px-4');
    expect(header).not.toHaveClass('px-4');
  });

  it('keeps the Menu button at its size at every width', () => {
    renderHeader();

    expect(screen.getByRole('button', { name: 'Menu' })).toHaveClass('shrink-0');
  });
});

describe('AppHeader', () => {
  it('is a banner with the logo, the EN / УКР toggle and the profile slot (AC-1)', () => {
    renderHeader();

    const header = screen.getByRole('banner');
    expect(within(header).getByText('Archipelago')).toBeInTheDocument();
    const group = within(header).getByRole('group', { name: 'Language' });
    expect(within(group).getByRole('button', { name: 'EN' })).toBeInTheDocument();
    expect(within(group).getByRole('button', { name: 'УКР' })).toBeInTheDocument();
    expect(within(header).getByText('profile slot')).toBeInTheDocument();
  });

  it('puts the logo first, then the toggle, then the profile slot (AC-1)', () => {
    renderHeader();

    const logo = screen.getByText('Archipelago');
    const toggle = screen.getByRole('group', { name: 'Language' });
    const profile = screen.getByText('profile slot');
    const follows = (a: Node, b: Node) =>
      Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    expect(follows(logo, toggle)).toBe(true);
    expect(follows(toggle, profile)).toBe(true);
  });

  it.each([
    ['en', 'Archipelago, Dashboard', '/en/dashboard'],
    ['uk', 'Archipelago, Дашборд', '/uk/dashboard'],
  ] as const)('makes the brand one link to the Dashboard in %s', (locale, name, href) => {
    renderHeader(locale);

    expect(screen.getByRole('link', { name })).toHaveAttribute('href', href);
  });

  it.each([
    ['en', 'Menu'],
    ['uk', 'Меню'],
  ] as const)('has a Menu button named %s → %s that starts collapsed (AC-3)', (locale, name) => {
    renderHeader(locale);

    expect(screen.getByRole('button', { name })).toHaveAttribute('aria-expanded', 'false');
  });

  it('shows the Menu button only below md (AC-3)', () => {
    renderHeader();

    const hiddenFromMd = screen.getByRole('button', { name: 'Menu' }).closest('.md\\:hidden');
    expect(hiddenFromMd).not.toBeNull();
  });
});
