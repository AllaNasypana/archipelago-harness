import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fakeLeaveGuard, guardWrapper } from '@/test/fake-leave-guard';
import { renderWithI18n } from '@/test/render-with-i18n';
import { SidebarNav } from './sidebar-nav';

const nav = vi.hoisted(() => ({ pathname: '/en/dashboard' }));
vi.mock('next/navigation', () => ({
  usePathname: () => nav.pathname,
  useRouter: () => ({ push: vi.fn() }),
}));

const paths = [
  '/dashboard',
  '/projects',
  '/goals',
  '/contributions',
  '/weekly-focus',
  '/reflection',
  '/settings',
  '/account',
];
const labels = {
  en: [
    'Dashboard',
    'Projects',
    'Goals',
    'Contributions',
    'Weekly Focus',
    'Reflection',
    'Settings',
    'Account',
  ],
  uk: [
    'Дашборд',
    'Проєкти',
    'Цілі',
    'Внески',
    'Тижневий фокус',
    'Рефлексія',
    'Налаштування',
    'Акаунт',
  ],
};
const workspaceHeading = { en: 'Workspace', uk: 'Робочий простір' };

function renderNav(locale: 'en' | 'uk' = 'en', onNavigate?: () => void) {
  nav.pathname = `/${locale}/dashboard`;
  return renderWithI18n(<SidebarNav onNavigate={onNavigate} />, locale);
}

beforeEach(() => {
  nav.pathname = '/en/dashboard';
});

describe('SidebarNav', () => {
  it.each(['en', 'uk'] as const)('lists the eight links in D17 order in %s (AC-2)', (locale) => {
    renderNav(locale);

    const links = screen.getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual(labels[locale]);
    expect(links.map((link) => link.getAttribute('href'))).toEqual(
      paths.map((path) => `/${locale}${path}`),
    );
  });

  it.each(['en', 'uk'] as const)(
    'puts the first six in the main list and Settings and Account in the %s Workspace list (AC-2)',
    (locale) => {
      renderNav(locale);

      const workspace = screen.getByRole('list', { name: workspaceHeading[locale] });
      expect(
        within(workspace)
          .getAllByRole('link')
          .map((link) => link.textContent),
      ).toEqual(labels[locale].slice(6));
      const main = screen.getAllByRole('list').find((list) => list !== workspace) as HTMLElement;
      expect(
        within(main)
          .getAllByRole('link')
          .map((link) => link.textContent),
      ).toEqual(labels[locale].slice(0, 6));
      expect(screen.getByText(workspaceHeading[locale])).toBeVisible();
    },
  );

  it('marks only the current item with aria-current="page" and the active style (AC-2)', () => {
    renderNav();

    const current = screen.getByRole('link', { name: 'Dashboard' });
    expect(current).toHaveAttribute('aria-current', 'page');
    expect(current).toHaveClass('bg-primary-soft', 'text-primary', 'font-medium');
    for (const link of screen.getAllByRole('link').filter((link) => link !== current)) {
      expect(link).not.toHaveAttribute('aria-current');
      expect(link).not.toHaveClass('bg-primary-soft');
    }
  });

  it('marks Goals as current on a sub-path /en/goals/x (AC-2)', () => {
    nav.pathname = '/en/goals/x';
    renderWithI18n(<SidebarNav />, 'en');

    expect(screen.getByRole('link', { name: 'Goals' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Dashboard' })).not.toHaveAttribute('aria-current');
  });

  it('marks nothing as current on a path outside the items (AC-2)', () => {
    nav.pathname = '/en/goalsx';
    renderWithI18n(<SidebarNav />, 'en');

    for (const link of screen.getAllByRole('link')) {
      expect(link).not.toHaveAttribute('aria-current');
    }
  });

  it('marks Account as current in the Workspace group (AC-2)', () => {
    nav.pathname = '/uk/account';
    renderWithI18n(<SidebarNav />, 'uk');

    expect(screen.getByRole('link', { name: 'Акаунт' })).toHaveAttribute('aria-current', 'page');
  });

  it('calls onNavigate when a link is clicked, also the current one (AC-3)', async () => {
    const onNavigate = vi.fn();
    renderNav('en', onNavigate);
    const user = userEvent.setup();

    await user.click(screen.getByRole('link', { name: 'Goals' }));
    await user.click(screen.getByRole('link', { name: 'Dashboard' }));

    expect(onNavigate).toHaveBeenCalledTimes(2);
  });

  it('asks the leave guard after onNavigate and holds a click while armed (AC-1)', async () => {
    const guard = fakeLeaveGuard({ isArmed: vi.fn(() => true) });
    const Guard = guardWrapper(guard);
    const onNavigate = vi.fn();
    renderWithI18n(
      <Guard>
        <SidebarNav onNavigate={onNavigate} />
      </Guard>,
    );

    await userEvent.setup().click(screen.getByRole('link', { name: 'Goals' }));

    expect(guard.request).toHaveBeenCalledTimes(1);
    expect(onNavigate).toHaveBeenCalledTimes(1);
    expect(onNavigate.mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(guard.request).mock.invocationCallOrder[0] as number,
    );
  });
});
