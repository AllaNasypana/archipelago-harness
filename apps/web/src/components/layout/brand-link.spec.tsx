import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fakeLeaveGuard, guardWrapper } from '@/test/fake-leave-guard';
import { renderWithI18n } from '@/test/render-with-i18n';
import { BrandLink } from './brand-link';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

describe('BrandLink', () => {
  it.each([
    ['en', 'Archipelago, Dashboard', '/en/dashboard'],
    ['uk', 'Archipelago, Дашборд', '/uk/dashboard'],
  ] as const)('in %s is one link named %s to %s', (locale, name, href) => {
    renderWithI18n(<BrandLink />, locale);

    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAccessibleName(name);
    expect(links[0]).toHaveAttribute('href', href);
  });

  it('starts its name with the visible app name (WCAG 2.5.3)', () => {
    renderWithI18n(<BrandLink />);

    expect(screen.getByRole('link').textContent?.startsWith('Archipelago')).toBe(true);
  });

  it('wraps the logo mark, which stays decorative', () => {
    renderWithI18n(<BrandLink />);

    expect(screen.getByRole('link').querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('takes its states from the shared ghost variant with a focus ring', () => {
    renderWithI18n(<BrandLink />);

    const link = screen.getByRole('link');
    expect(link).toHaveClass(
      'focus-ring',
      'hover:bg-muted',
      'active:bg-pressed',
      'transition-colors',
    );
    expect(link.className).not.toMatch(/hover:(text-(xl|lg|sm)|font-|p[xy]?-|border-\d|scale)/);
  });

  it('has no horizontal padding below sm and the built one from sm (US-00-16 AC-8)', () => {
    renderWithI18n(<BrandLink />);

    const link = screen.getByRole('link');
    expect(link).toHaveClass('px-0', 'sm:px-2', 'text-xl', 'font-semibold');
    expect(link).not.toHaveClass('px-1');
    expect(link).not.toHaveClass('px-2');
    expect(link).not.toHaveClass('px-4');
  });

  it.each([
    ['en', 'Archipelago'],
    ['uk', 'Archipelago'],
  ] as const)(
    'hides the app name below 360 px but keeps it for the name and from xs in %s (AC-7)',
    (locale, appName) => {
      renderWithI18n(<BrandLink />, locale);

      const name = screen.getByText(appName);
      expect(name).toHaveClass('sr-only', 'xs:not-sr-only');
      expect(screen.getByRole('link')).toContainElement(name);
      expect(screen.getByRole('link').querySelector('svg')).toBeVisible();
    },
  );

  it('keeps the link target and accessible name with the compact logo (AC-7)', () => {
    renderWithI18n(<BrandLink />, 'uk');

    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', '/uk/dashboard');
    expect(link).toHaveAccessibleName('Archipelago, Дашборд');
  });

  it('asks the leave guard first and holds the navigation while armed (AC-1)', async () => {
    const guard = fakeLeaveGuard({ isArmed: vi.fn(() => true) });
    const Guard = guardWrapper(guard);
    renderWithI18n(
      <Guard>
        <BrandLink />
      </Guard>,
    );

    await userEvent.setup().click(screen.getByRole('link'));

    expect(guard.request).toHaveBeenCalledTimes(1);
  });
});
