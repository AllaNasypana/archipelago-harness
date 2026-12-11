import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { fakeLeaveGuard, guardWrapper } from '@/test/fake-leave-guard';
import { renderWithI18n } from '@/test/render-with-i18n';
import { LocaleSwitchHarness, pushToLocale } from '@/test/locale-switch-harness';
import { getMessages } from '../../utils/messages';
import { I18nProvider } from '../i18n-provider';
import { LocaleMenu } from './index';
import { setLocaleCookie } from '../../actions/set-locale-cookie';
import { clearLocaleFocus } from '../../utils/pending-locale-focus';

const push = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({
  usePathname: () => '/en/projects/create',
  useRouter: () => ({ push }),
}));
vi.mock('../../actions/set-locale-cookie', () => ({ setLocaleCookie: vi.fn() }));

const trigger = (name = 'Language: EN') => screen.getByRole('button', { name });
const radio = (name: string) => screen.getByRole('menuitemradio', { name });

function renderMenu(locale: 'en' | 'uk' = 'en') {
  renderWithI18n(<LocaleMenu />, locale);
  return { user: userEvent.setup({ pointerEventsCheck: 0 }) };
}

beforeEach(() => {
  window.history.replaceState({}, '', '/en/projects/create?tab=2');
  push.mockReset();
  clearLocaleFocus();
  vi.mocked(setLocaleCookie).mockReset().mockResolvedValue(undefined);
});

describe('LocaleMenu button (AC-3)', () => {
  it.each([
    ['en', 'EN', 'Language: EN'],
    ['uk', 'УКР', 'Мова: УКР'],
  ] as const)('in %s shows %s, is named %s and has a hidden chevron', (locale, text, name) => {
    renderMenu(locale);

    const button = trigger(name);
    expect(button).toHaveTextContent(text);
    expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(button).toHaveAttribute('aria-haspopup', 'menu');
    expect(button).toHaveAttribute('aria-expanded', 'false');
  });

  it('keeps the visible text inside the accessible name (WCAG 2.5.3)', () => {
    renderMenu();

    expect(trigger().textContent?.trim()).toBe('EN');
    expect(trigger()).toHaveAccessibleName(expect.stringContaining('EN'));
  });
});

describe('LocaleMenu panel (AC-3)', () => {
  it('lists EN and УКР as radio options with the language set, the current one checked and marked', async () => {
    const { user } = renderMenu();

    await user.click(trigger());

    await screen.findByRole('menu');
    expect(radio('EN')).toHaveAttribute('lang', 'en');
    expect(radio('УКР')).toHaveAttribute('lang', 'uk');
    expect(radio('EN')).toHaveAttribute('aria-checked', 'true');
    expect(radio('УКР')).toHaveAttribute('aria-checked', 'false');
    expect(radio('EN').querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(radio('УКР').querySelector('svg')).toBeNull();
    expect(screen.getAllByRole('menuitemradio')).toHaveLength(2);
  });

  it('checks УКР in uk and focuses the first option, EN', async () => {
    const { user } = renderMenu('uk');

    await user.click(trigger('Мова: УКР'));

    await screen.findByRole('menu');
    expect(radio('УКР')).toHaveAttribute('aria-checked', 'true');
    await waitFor(() => expect(radio('EN')).toHaveFocus());
  });

  it('is operated with the arrow keys and typeahead: у goes to УКР', async () => {
    const { user } = renderMenu();
    trigger().focus();
    await user.keyboard('{ArrowDown}');
    await waitFor(() => expect(radio('EN')).toHaveFocus());

    await user.keyboard('{ArrowDown}');
    expect(radio('УКР')).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(radio('УКР')).toHaveFocus();
    await user.keyboard('{Home}');
    expect(radio('EN')).toHaveFocus();
    await user.keyboard('у');
    expect(radio('УКР')).toHaveFocus();
  });
});

describe('LocaleMenu choice (AC-3)', () => {
  it('switches as the toggle does: cookie first, then push with the search string', async () => {
    const { user } = renderMenu();
    await user.click(trigger());

    await user.click(await screen.findByRole('menuitemradio', { name: 'УКР' }));

    await waitFor(() => expect(push).toHaveBeenCalledExactlyOnceWith('/uk/projects/create?tab=2'));
    expect(setLocaleCookie).toHaveBeenCalledExactlyOnceWith('uk');
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('closes on the current language and does nothing else', async () => {
    const { user } = renderMenu();
    await user.click(trigger());

    await user.click(await screen.findByRole('menuitemradio', { name: 'EN' }));

    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
    await waitFor(() => expect(trigger()).toHaveFocus());
    expect(setLocaleCookie).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
  });
});

describe('LocaleMenu with the leave guard (AC-4)', () => {
  function ArmButton() {
    const guard = useLeaveGuard();
    return (
      <button type="button" onClick={() => guard.arm(() => {})}>
        arm
      </button>
    );
  }

  it('asks with the menu already closed and the focus on its button', async () => {
    const seen: { menuOpen: boolean; focusIsTrigger: boolean }[] = [];
    const guard = fakeLeaveGuard({
      request: vi.fn(() => {
        seen.push({
          menuOpen: screen.queryByRole('menu') !== null,
          focusIsTrigger: document.activeElement === trigger(),
        });
      }),
    });
    const Guard = guardWrapper(guard);
    render(
      <I18nProvider locale="en" messages={getMessages('en')}>
        <Guard>
          <LocaleMenu />
        </Guard>
      </I18nProvider>,
    );
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(trigger());

    await user.click(await screen.findByRole('menuitemradio', { name: 'УКР' }));

    await waitFor(() => expect(guard.request).toHaveBeenCalledTimes(1));
    expect(seen).toEqual([{ menuOpen: false, focusIsTrigger: true }]);
    expect(push).not.toHaveBeenCalled();
  });

  async function chooseUkrainianWhenArmed() {
    renderWithI18n(
      <>
        <ArmButton />
        <LocaleMenu />
      </>,
    );
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    await user.click(screen.getByRole('button', { name: 'arm' }));
    await user.click(trigger());
    await user.click(await screen.findByRole('menuitemradio', { name: 'УКР' }));
    return user;
  }

  it('opens Unsaved changes, switches nothing, and Stay on Page returns the focus to the button', async () => {
    const user = await chooseUkrainianWhenArmed();

    expect(await screen.findByRole('dialog', { name: 'Unsaved changes' })).toBeInTheDocument();
    expect(screen.queryByRole('menu')).toBeNull();
    expect(push).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Stay on Page' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(trigger()).toHaveFocus());
    expect(push).not.toHaveBeenCalled();
  });

  it('switches on Discard Changes', async () => {
    const user = await chooseUkrainianWhenArmed();
    await screen.findByRole('dialog', { name: 'Unsaved changes' });

    await user.click(screen.getByRole('button', { name: 'Discard Changes' }));

    await waitFor(() => expect(push).toHaveBeenCalledExactlyOnceWith('/uk/projects/create?tab=2'));
  });

  it('switches at once when nothing is armed, without a dialog', async () => {
    const { user } = renderMenu();
    await user.click(trigger());

    await user.click(await screen.findByRole('menuitemradio', { name: 'УКР' }));

    await waitFor(() => expect(push).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(within(document.body).queryByText('Unsaved changes')).toBeNull();
  });
});

describe('LocaleMenu focus after a locale switch (AC-1, AC-2, AC-5)', () => {
  function renderSwitching(locale: 'en' | 'uk') {
    push.mockImplementation((path: string) => pushToLocale(path));
    render(<LocaleSwitchHarness initialLocale={locale} />);
    return userEvent.setup({ pointerEventsCheck: 0 });
  }

  it('focuses the languages menu button of the new page after Enter on УКР (AC-1, AC-5)', async () => {
    const user = renderSwitching('en');
    trigger().focus();
    await user.keyboard('{ArrowDown}');
    await waitFor(() => expect(radio('EN')).toHaveFocus());
    await user.keyboard('{ArrowDown}');
    expect(radio('УКР')).toHaveFocus();

    await user.keyboard('{Enter}');

    await waitFor(() => expect(trigger('Мова: УКР')).toHaveFocus());
    expect(screen.queryByRole('menu')).toBeNull();
    expect(trigger('Мова: УКР')).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('button', { name: 'УКР', pressed: true })).not.toHaveFocus();
    expect(document.activeElement).not.toBe(document.body);
  });

  it('focuses the languages menu button after Space on EN in uk, then again on a revisited locale (AC-2, AC-5)', async () => {
    const user = renderSwitching('uk');
    trigger('Мова: УКР').focus();
    await user.keyboard('{ArrowDown}');
    await waitFor(() => expect(radio('EN')).toHaveFocus());

    await user.keyboard(' ');

    await waitFor(() => expect(trigger('Language: EN')).toHaveFocus());
    expect(screen.queryByRole('menu')).toBeNull();

    await user.keyboard('{ArrowDown}');
    await waitFor(() => expect(radio('EN')).toHaveFocus());
    await user.keyboard('{ArrowDown}');
    expect(radio('УКР')).toHaveFocus();
    await user.keyboard('{Enter}');

    await waitFor(() => expect(trigger('Мова: УКР')).toHaveFocus());
    expect(document.activeElement).not.toBe(document.body);
  });
});
