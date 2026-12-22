import { render, screen } from '@testing-library/react';
import { TestProviders } from '@/test/render-with-i18n';
import type { Locale } from '@/features/i18n';
import { WizardFrame } from './index';

const push = vi.fn();
const replace = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, replace }),
  usePathname: () => '/en/onboarding/project',
}));
vi.mock('@/features/i18n/actions/set-locale-cookie', () => ({ setLocaleCookie: vi.fn() }));

const TEXTS = {
  en: { skip: 'Skip Setup' },
  uk: { skip: 'Пропустити налаштування' },
} as const;

function renderFrame(locale: Locale) {
  return render(
    <TestProviders locale={locale}>
      <WizardFrame>
        <p>step content</p>
      </WizardFrame>
    </TestProviders>,
  );
}

describe.each(['en', 'uk'] as const)('WizardFrame in %s (US-06-13-web)', (locale) => {
  it('has no sidebar or navigation, one main and the logo name (AC-2)', () => {
    const { container } = renderFrame(locale);

    expect(container.querySelectorAll('nav, aside')).toHaveLength(0);
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getByRole('main')).toHaveTextContent('step content');
    expect(screen.getByText('Archipelago')).toBeInTheDocument();
  });

  it('links Skip Setup to the dashboard of the same locale, after the logo in the card (AC-2, AC-4)', () => {
    renderFrame(locale);

    const skip = screen.getByRole('link', { name: TEXTS[locale].skip });
    expect(skip).toHaveAttribute('href', `/${locale}/dashboard`);
    expect(skip.closest('.card')).toContainElement(screen.getByText('Archipelago'));
    expect(
      screen.getByText('Archipelago').compareDocumentPosition(skip) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('puts the language toggle before main (AC-2)', () => {
    renderFrame(locale);

    expect(
      screen.getByRole('group').compareDocumentPosition(screen.getByRole('main')) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});
