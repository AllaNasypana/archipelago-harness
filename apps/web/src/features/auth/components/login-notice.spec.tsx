import { act, cleanup, render, screen } from '@testing-library/react';
import { Suspense } from 'react';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { LoginNotice } from './login-notice';

type Query = Record<string, string | string[] | undefined>;

// `use(promise)` resumes only inside an awaited act scope (React 19).
async function renderNotice(query: Query, locale: Locale = 'en') {
  await act(async () => {
    render(
      <I18nProvider locale={locale} messages={getMessages(locale)}>
        <Suspense fallback={null}>
          <LoginNotice query={Promise.resolve(query)} />
        </Suspense>
      </I18nProvider>,
    );
  });
}

describe('LoginNotice signed-out', () => {
  it.each([
    ['en', 'You have been signed out.'],
    ['uk', 'Ви вийшли з системи.'],
  ] as const)(
    'shows a status with the %s text and a hidden icon for signed-out=1 (AC-7)',
    async (locale, text) => {
      await renderNotice({ 'signed-out': '1' }, locale);

      const status = await screen.findByRole('status');
      expect(status).toHaveTextContent(text);
      expect(status.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    },
  );

  it('uses the soft success background with foreground text, not success text (AC-7)', async () => {
    await renderNotice({ 'signed-out': '1' });

    const status = await screen.findByRole('status');
    expect(status).toHaveClass('bg-success-soft', 'text-foreground');
    expect(status).not.toHaveClass('text-success');
  });

  it.each([
    ['absent', {}],
    ['0', { 'signed-out': '0' }],
    ['repeated', { 'signed-out': ['1', '1'] }],
    ['an unrelated key', { returnTo: '/en/goals' }],
  ] satisfies [string, Query][])(
    'renders nothing when signed-out is %s (AC-7)',
    async (_name, query) => {
      await renderNotice(query);

      expect(screen.queryByRole('status')).toBeNull();
    },
  );
});

describe('LoginNotice password-updated (US-01-10-web AC-2)', () => {
  it.each([
    ['en', 'Your password has been updated. Sign in with your new password.'],
    ['uk', 'Пароль оновлено. Увійдіть з новим паролем.'],
  ] as const)(
    'shows a status with the %s text and a hidden icon for password-updated=1 (AC-2)',
    async (locale, text) => {
      await renderNotice({ 'password-updated': '1' }, locale);

      const status = await screen.findByRole('status');
      expect(status).toHaveTextContent(text);
      expect(status.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    },
  );

  it('shows exactly one status, with the password-updated text, when both flags are set (AC-2)', async () => {
    await renderNotice({ 'signed-out': '1', 'password-updated': '1' });

    const statuses = await screen.findAllByRole('status');
    expect(statuses).toHaveLength(1);
    expect(statuses[0]).toHaveTextContent('Your password has been updated.');
    expect(statuses[0]).not.toHaveTextContent('You have been signed out.');
  });

  it('renders nothing when password-updated is 0 or repeated, yet shows it for 1 (AC-2)', async () => {
    await renderNotice({ 'password-updated': '1' });
    expect(await screen.findByRole('status')).toBeInTheDocument();
    cleanup();

    for (const query of [{ 'password-updated': '0' }, { 'password-updated': ['1', '1'] }]) {
      await renderNotice(query);
      expect(screen.queryByRole('status')).toBeNull();
      cleanup();
    }
  });
});
