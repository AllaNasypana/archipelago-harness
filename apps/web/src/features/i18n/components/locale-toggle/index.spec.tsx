import { render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import userEvent from '@testing-library/user-event';
import { I18nProvider } from '../i18n-provider';
import { LocaleToggle } from './index';
import en from '../../messages/en.json';
import { setLocaleCookie } from '../../actions/set-locale-cookie';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';
import { useI18n } from '../../hooks/use-i18n';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes-guard';
import { LocaleSwitchHarness, pushToLocale } from '@/test/locale-switch-harness';
import { clearLocaleFocus, markLocaleFocus } from '../../utils/pending-locale-focus';

const push = vi.fn();

let pathname = '/en/login';
vi.mock('next/navigation', () => ({
  usePathname: () => pathname,
  useRouter: () => ({ push }),
}));

vi.mock('../../actions/set-locale-cookie', () => ({ setLocaleCookie: vi.fn() }));
vi.mock('../../utils/pending-locale-focus', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../utils/pending-locale-focus')>();
  return { ...actual, markLocaleFocus: vi.fn(actual.markLocaleFocus) };
});

const setCookie = vi.mocked(setLocaleCookie);

function renderToggle(url = '/en/login?returnTo=x') {
  window.history.replaceState({}, '', url);
  render(
    <I18nProvider locale="en" messages={en}>
      <LeaveGuardProvider>
        <LocaleToggle />
      </LeaveGuardProvider>
    </I18nProvider>,
  );
  return {
    user: userEvent.setup(),
    en: screen.getByRole('button', { name: 'EN' }),
    uk: screen.getByRole('button', { name: 'УКР' }),
  };
}

beforeEach(() => {
  pathname = '/en/login';
  push.mockReset();
  clearLocaleFocus();
  vi.mocked(markLocaleFocus).mockClear();
  setCookie.mockReset().mockResolvedValue(undefined);
});

describe('LocaleToggle', () => {
  it('is a group labelled Language with EN and УКР buttons (AC-6)', () => {
    const { en: enButton, uk } = renderToggle();

    const group = screen.getByRole('group', { name: 'Language' });
    expect(group).toContainElement(enButton);
    expect(group).toContainElement(uk);
    expect(uk).toHaveAttribute('lang', 'uk');
  });

  it('marks the active locale with aria-pressed, bold and underline (AC-6)', () => {
    const { en: enButton, uk } = renderToggle();

    expect(enButton).toHaveAttribute('aria-pressed', 'true');
    expect(enButton).toHaveClass('font-semibold', 'underline');
    expect(uk).toHaveAttribute('aria-pressed', 'false');
    expect(uk).not.toHaveClass('font-semibold');
    expect(uk).not.toHaveClass('underline');
  });

  it('reaches EN then УКР with Tab (AC-6)', async () => {
    const { user, en: enButton, uk } = renderToggle();

    await user.tab();
    expect(enButton).toHaveFocus();
    await user.tab();
    expect(uk).toHaveFocus();
  });

  it.each([['{Enter}'], [' ']])('switches with the %j key on УКР (AC-6)', async (key) => {
    const { user, uk } = renderToggle();

    uk.focus();
    await user.keyboard(key);

    await waitFor(() => expect(push).toHaveBeenCalledWith('/uk/login?returnTo=x'));
  });

  it('saves the cookie before navigating to the same path and query under /uk (AC-2)', async () => {
    const { user, uk } = renderToggle();

    await user.click(uk);

    await waitFor(() => expect(push).toHaveBeenCalledWith('/uk/login?returnTo=x'));
    expect(setCookie).toHaveBeenCalledWith('uk');
    expect(setCookie.mock.invocationCallOrder[0]).toBeLessThan(push.mock.invocationCallOrder[0]);
  });

  it('still navigates when saving the cookie fails (AC-2)', async () => {
    setCookie.mockRejectedValue(new Error('network'));
    const { user, uk } = renderToggle();

    await user.click(uk);

    await waitFor(() => expect(push).toHaveBeenCalledWith('/uk/login?returnTo=x'));
  });

  it('does nothing when the active locale is clicked (AC-2)', async () => {
    const { user, en: enButton } = renderToggle();

    await user.click(enButton);

    expect(setCookie).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
  });

  it('keeps reason and returnTo when switching on Session Expired (AC-1)', async () => {
    pathname = '/en/session-expired';
    const { user, uk } = renderToggle('/en/session-expired?reason=replaced&returnTo=%2Fen%2Fgoals');

    await user.click(uk);

    await waitFor(() =>
      expect(push).toHaveBeenCalledWith(
        '/uk/session-expired?reason=replaced&returnTo=%2Fen%2Fgoals',
      ),
    );
  });
});

describe('LocaleToggle focus after a locale switch', () => {
  const pressed = () => screen.getByRole('button', { pressed: true });
  const option = (name: 'EN' | 'УКР') => screen.getByRole('button', { name });

  function renderSwitching(children?: ReactNode) {
    push.mockImplementation((path: string) => pushToLocale(path));
    render(<LocaleSwitchHarness>{children}</LocaleSwitchHarness>);
    return userEvent.setup();
  }

  it('focuses the chosen option after Enter on УКР, then Space on EN (AC-3, AC-5)', async () => {
    const user = renderSwitching();
    option('УКР').focus();

    await user.keyboard('{Enter}');

    await waitFor(() => expect(pressed()).toHaveFocus());
    expect(pressed()).toHaveTextContent('УКР');
    expect(screen.getByRole('button', { name: 'Мова: УКР' })).not.toHaveFocus();

    option('EN').focus();
    await user.keyboard(' ');

    await waitFor(() => expect(pressed()).toHaveFocus());
    expect(pressed()).toHaveTextContent('EN');
    expect(screen.getByRole('button', { name: 'Language: EN' })).not.toHaveFocus();
    expect(document.activeElement).not.toBe(document.body);
  });

  describe('with a changed form (AC-4, AC-5)', () => {
    const onDiscard = vi.fn();

    function Page() {
      const { locale } = useI18n();
      useUnsavedChangesGuard(locale === 'en', onDiscard);
      return (
        <main>
          <h1 tabIndex={-1}>Title</h1>
        </main>
      );
    }

    beforeEach(() => {
      onDiscard.mockReset();
    });

    async function chooseUkrainianWhenChanged() {
      const user = renderSwitching(<Page />);
      option('УКР').focus();
      await user.keyboard('{Enter}');
      await screen.findByRole('dialog', { name: 'Unsaved changes' });
      return user;
    }

    it('focuses the chosen option, not the title or the body, after Discard Changes (AC-4, AC-5)', async () => {
      const user = await chooseUkrainianWhenChanged();

      await user.click(screen.getByRole('button', { name: 'Discard Changes' }));

      await waitFor(() => expect(pressed()).toHaveTextContent('УКР'), { timeout: 3000 });
      await waitFor(() => expect(pressed()).toHaveFocus());
      expect(onDiscard).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(screen.getByRole('group', { name: 'Мова' })).toContainElement(pressed());
      expect(document.activeElement).not.toBe(document.body);
      expect(screen.getByRole('heading', { name: 'Title' })).not.toHaveFocus();
    });

    it('returns the focus to the toggle on Stay on Page and marks nothing (AC-5)', async () => {
      const user = await chooseUkrainianWhenChanged();

      await user.click(screen.getByRole('button', { name: 'Stay on Page' }));

      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      await waitFor(() => expect(option('УКР')).toHaveFocus());
      expect(markLocaleFocus).not.toHaveBeenCalled();
      expect(push).not.toHaveBeenCalled();
      expect(screen.getByRole('heading', { name: 'Title' })).not.toHaveFocus();
    });
  });
});
