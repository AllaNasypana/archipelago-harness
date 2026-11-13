import { screen } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import { AuthLayout } from './auth-layout';

vi.mock('next/navigation', () => ({
  usePathname: () => '/en/login',
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock('@/features/i18n/actions/set-locale-cookie', () => ({ setLocaleCookie: vi.fn() }));

function renderLayout(locale: 'en' | 'uk' = 'en') {
  return renderWithI18n(
    <AuthLayout>
      <p>page content</p>
    </AuthLayout>,
    locale,
  );
}

describe('AuthLayout', () => {
  it('renders children inside one main landmark (AC-1)', () => {
    renderLayout();

    const mains = screen.getAllByRole('main');
    expect(mains).toHaveLength(1);
    expect(mains[0]).toContainElement(screen.getByText('page content'));
  });

  it('puts the logo and the children in the same card, logo first (AC-1)', () => {
    renderLayout();

    const children = screen.getByText('page content');
    const logo = screen.getByText('Archipelago');
    const card = children.closest('.card');
    expect(card).not.toBeNull();
    expect(card).toContainElement(logo);
    expect(logo.compareDocumentPosition(children) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it.each(['en', 'uk'] as const)('shows the app name as the logo text in %s (AC-1)', (locale) => {
    renderLayout(locale);

    expect(screen.getByText('Archipelago')).toBeInTheDocument();
  });

  it('has an aria-hidden logo mark (AC-1)', () => {
    const { container } = renderLayout();

    const mark = container.querySelector('main svg');
    expect(mark).toHaveAttribute('aria-hidden', 'true');
  });

  it('has the EN / УКР toggle before main, and no navigation or complementary landmark (AC-1)', () => {
    renderLayout();

    const group = screen.getByRole('group', { name: 'Language' });
    expect(screen.getByRole('button', { name: 'EN' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'УКР' })).toBeInTheDocument();
    expect(
      group.compareDocumentPosition(screen.getByRole('main')) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.queryByRole('navigation')).toBeNull();
    expect(screen.queryByRole('complementary')).toBeNull();
  });

  it('is fluid: w-full, max-w-md, px-4 and no fixed pixel width (AC-5)', () => {
    const { container } = renderLayout();

    expect(screen.getByRole('main')).toHaveClass('w-full', 'max-w-md');
    expect(container.firstElementChild).toHaveClass('px-4');
    container.querySelectorAll('*').forEach((element) => {
      expect(element.getAttribute('class') ?? '').not.toMatch(/\b(min-)?w-\[\d+px\]/);
    });
  });
});
