import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { AccountEmail } from './account-email';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const HEADING_ID = 'account-email-heading';
const EMAIL = 'olena.petrenko-with-a-very-long-address@example.com';
const verified = { fullName: 'Олена Петренко', email: EMAIL, emailVerified: true };
const unverified = { ...verified, emailVerified: false };
const TEXT = {
  en: {
    title: 'Email',
    verified: 'Verified',
    unverified: 'Unverified',
    verifiedText: 'Your email address is confirmed.',
    unverifiedText: 'Verify your email address to keep your account secure.',
    loadError: "We couldn't load your email status. Reload the page to try again.",
    resend: 'Resend verification email',
    hint: 'You can resend in 60 seconds.',
  },
  uk: {
    title: 'Електронна пошта',
    verified: 'Підтверджено',
    unverified: 'Не підтверджено',
    verifiedText: 'Вашу електронну адресу підтверджено.',
    unverifiedText: 'Підтвердьте електронну адресу, щоб захистити свій акаунт.',
    loadError:
      'Не вдалося завантажити статус електронної пошти. Перезавантажте сторінку й спробуйте ще раз.',
    resend: 'Надіслати лист для підтвердження ще раз',
    hint: 'Надіслати повторно можна через 60 секунд.',
  },
} as const;

function renderCard(account: Parameters<typeof AccountEmail>[0]['account'], locale: Locale = 'en') {
  return render(
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <LeaveGuardProvider>
        <QueryClientProvider client={new QueryClient()}>
          <AccountEmail locale={locale} account={account} />
        </QueryClientProvider>
      </LeaveGuardProvider>
    </I18nProvider>,
  );
}

const card = (locale: Locale = 'en') => screen.getByRole('region', { name: TEXT[locale].title });

describe('AccountEmail Verified (AC-1, AC-4)', () => {
  it.each(['en', 'uk'] as const)(
    'shows the address, the Verified badge with a decorative icon and the confirmation in %s',
    (locale) => {
      renderCard(verified, locale);

      const section = within(card(locale));
      expect(section.getByRole('heading', { level: 2, name: TEXT[locale].title })).toBeVisible();
      expect(section.getByText(EMAIL)).toBeVisible();
      const badge = section.getByText(TEXT[locale].verified).closest('.badge') as HTMLElement;
      expect(badge).not.toBeNull();
      const icon = badge.querySelector('svg');
      expect(icon).toHaveAttribute('aria-hidden', 'true');
      expect(icon).toHaveClass('text-success');
      expect(section.getByText(TEXT[locale].verifiedText)).toBeVisible();
      expect(section.queryByText(TEXT[locale].unverified)).toBeNull();
    },
  );

  it.each(['en', 'uk'] as const)('has no button, hint or status line in %s (AC-4)', (locale) => {
    renderCard(verified, locale);

    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByText(TEXT[locale].hint)).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByText(TEXT[locale].unverifiedText)).toBeNull();
  });
});

describe('AccountEmail Unverified (AC-1, AC-2)', () => {
  it.each(['en', 'uk'] as const)(
    'shows the address, the Unverified badge with a decorative icon, the helper line and the resend button in %s',
    (locale) => {
      renderCard(unverified, locale);

      const section = within(card(locale));
      expect(section.getByText(EMAIL)).toBeVisible();
      const badge = section.getByText(TEXT[locale].unverified).closest('.badge') as HTMLElement;
      expect(badge).not.toBeNull();
      const icon = badge.querySelector('svg');
      expect(icon).toHaveAttribute('aria-hidden', 'true');
      expect(icon).toHaveClass('text-warning');
      expect(section.getByText(TEXT[locale].unverifiedText)).toBeVisible();
      expect(section.getByRole('button', { name: TEXT[locale].resend })).toBeVisible();
      expect(section.getByText(TEXT[locale].hint)).toBeVisible();
      expect(section.queryByText(TEXT[locale].verifiedText)).toBeNull();
    },
  );
});

describe('AccountEmail account read failed (AC-1)', () => {
  it.each(['en', 'uk'] as const)(
    'shows the heading and one load-error line only, no address, badge or button in %s',
    (locale) => {
      renderCard(null, locale);

      const section = within(card(locale));
      expect(section.getByRole('heading', { level: 2, name: TEXT[locale].title })).toBeVisible();
      expect(section.getByText(TEXT[locale].loadError)).toBeVisible();
      expect(section.queryByText(TEXT[locale].verified)).toBeNull();
      expect(section.queryByText(TEXT[locale].unverified)).toBeNull();
      expect(section.queryByRole('button')).toBeNull();
      expect(section.queryByText('@', { exact: false })).toBeNull();
      expect(card(locale).querySelector('.badge')).toBeNull();
    },
  );
});

describe('AccountEmail structure (AC-1, AC-2)', () => {
  it.each([
    ['verified', verified],
    ['unverified', unverified],
    ['null', null],
  ] as const)('keeps one focusable h2 with the fixed id in the %s state', (_name, account) => {
    renderCard(account);

    const heading = screen.getByRole('heading', { level: 2, name: 'Email' });
    expect(heading).toHaveAttribute('id', HEADING_ID);
    expect(heading).toHaveAttribute('tabindex', '-1');
    expect(card()).toHaveAttribute('aria-labelledby', HEADING_ID);
    expect(card().firstElementChild).toBe(heading);
  });

  it('lets a long address break so 360 px does not scroll (AC-1)', () => {
    renderCard(verified);

    expect(screen.getByText(EMAIL)).toHaveClass('break-all');
  });

  it('states the status in text, not inside the icon (NFR-005)', () => {
    renderCard(verified);

    const text = screen.getByText('Verified');
    expect(text.tagName).not.toBe('svg');
    expect(text.closest('svg')).toBeNull();
  });
});
