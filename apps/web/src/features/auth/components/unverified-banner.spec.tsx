import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/toaster';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { UnverifiedBanner } from './unverified-banner';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const original = window.location;
const replace = vi.fn();
const fetchMock = vi.fn<typeof fetch>();
const URL_PATH = '/api/auth/dismiss-unverified-banner';
const UNEXPECTED = 'Something went wrong. Please try again.';
const TEXTS = {
  en: {
    title: 'Verify your email',
    text: 'Confirm your email address to keep your account secure.',
    dismiss: 'Dismiss reminder',
  },
  uk: {
    title: 'Підтвердьте електронну адресу',
    text: 'Підтвердьте адресу електронної пошти, щоб захистити свій акаунт.',
    dismiss: 'Закрити нагадування',
  },
} as const;

function renderBanner(locale: Locale = 'en') {
  const client = new QueryClient();
  const tree = () => (
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <LeaveGuardProvider>
        <QueryClientProvider client={client}>
          <main>
            <h1 tabIndex={-1}>Dashboard</h1>
            <p>Subtitle</p>
            <UnverifiedBanner />
          </main>
        </QueryClientProvider>
        <Toaster />
      </LeaveGuardProvider>
    </I18nProvider>
  );
  const view = render(tree());
  return { ...view, rerenderSame: () => view.rerender(tree()) };
}

const banner = (locale: Locale = 'en') =>
  screen.queryByRole('region', { name: TEXTS[locale].title });
const dismissButton = (locale: Locale = 'en') =>
  screen.getByRole('button', { name: TEXTS[locale].dismiss });
const reply = (status: number, body?: unknown) =>
  fetchMock.mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), { status }),
  );

beforeEach(() => {
  fetchMock.mockReset();
  replace.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: { pathname: '/en/dashboard', search: '', replace },
  });
});
afterEach(async () => {
  vi.unstubAllGlobals();
  Object.defineProperty(window, 'location', { configurable: true, value: original });
  act(() => {
    toast.dismiss();
  });
  await waitFor(() => expect(toast.getToasts()).toHaveLength(0));
});

describe('UnverifiedBanner content (AC-1, AC-4)', () => {
  it.each(['en', 'uk'] as const)(
    'shows a section named by its h2 title, the text and one dismiss button in %s',
    (locale) => {
      renderBanner(locale);

      const region = banner(locale);
      expect(region).toBeInTheDocument();
      const section = within(region as HTMLElement);
      expect(section.getByRole('heading', { level: 2, name: TEXTS[locale].title })).toBeVisible();
      expect(section.getByText(TEXTS[locale].text)).toBeVisible();
      expect(section.getAllByRole('button')).toHaveLength(1);
      expect(section.getByRole('button', { name: TEXTS[locale].dismiss })).toHaveAttribute(
        'type',
        'button',
      );
      expect(section.getAllByRole('link')).toHaveLength(1);
    },
  );

  it.each([
    ['en', 'Go to Account', '/en/account'],
    ['uk', 'Перейти до акаунта', '/uk/account'],
  ] as const)(
    'has a text link to Account under the text in %s and keeps the dismiss button (US-01-08-web AC-5)',
    (locale, name, href) => {
      renderBanner(locale);

      const section = within(banner(locale) as HTMLElement);
      const link = section.getByRole('link', { name });
      expect(link).toHaveAttribute('href', href);
      expect(link).toHaveClass('link');
      expect(section.getByText(TEXTS[locale].text).compareDocumentPosition(link)).toBe(
        Node.DOCUMENT_POSITION_FOLLOWING,
      );
      expect(section.getByRole('button', { name: TEXTS[locale].dismiss })).toBeInTheDocument();
    },
  );

  it('sends no request when the Account link is followed (US-01-08-web AC-5)', async () => {
    const user = userEvent.setup();
    renderBanner();

    await user.click(screen.getByRole('link', { name: 'Go to Account' }));

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('hides both icons from assistive technology (AC-4)', () => {
    renderBanner();

    const icons = (banner() as HTMLElement).querySelectorAll('svg');
    expect(icons).toHaveLength(2);
    for (const icon of icons) expect(icon).toHaveAttribute('aria-hidden', 'true');
  });

  it('gives the dismiss button the visible focus ring class of Button (AC-4)', () => {
    renderBanner();

    expect(dismissButton().className).toContain('focus-ring');
  });

  it('adds no live region and no alert role: it is not an interruption (AC-4)', () => {
    renderBanner();

    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('sends no request on render (AC-1)', () => {
    renderBanner();

    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('UnverifiedBanner dismiss (AC-2)', () => {
  it('disappears at once, before the request answers, and posts once without a body', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    renderBanner();

    await userEvent.setup().click(dismissButton());

    expect(banner()).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(URL_PATH);
    expect(init.method).toBe('POST');
    expect(init.body).toBeUndefined();
  });

  it('stays gone after 204 and shows no toast', async () => {
    reply(204);
    renderBanner();

    await userEvent.setup().click(dismissButton());

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(banner()).toBeNull();
    expect(toast.getToasts()).toHaveLength(0);
  });

  it('stays gone when the same mounted tree renders again, with no cookie anywhere (AC-2 Back/Forward state)', async () => {
    reply(204);
    const view = renderBanner();
    await userEvent.setup().click(dismissButton());
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

    view.rerenderSame();

    expect(banner()).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('sends a single request for a double click (AC-2)', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    renderBanner();
    const button = dismissButton();

    await userEvent.setup().dblClick(button);

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('UnverifiedBanner keyboard and focus (AC-4)', () => {
  it('reaches the Account link with the first Tab and the dismiss button with the second (AC-4, US-01-08-web AC-5)', async () => {
    const user = userEvent.setup();
    renderBanner();

    await user.tab();
    expect(screen.getByRole('link', { name: 'Go to Account' })).toHaveFocus();

    await user.tab();
    expect(dismissButton()).toHaveFocus();
  });

  it.each([
    ['Enter', '{Enter}'],
    ['Space', ' '],
  ])('dismisses with %s (AC-4)', async (_name, key) => {
    reply(204);
    const user = userEvent.setup();
    renderBanner();
    await user.tab();
    await user.tab();
    expect(dismissButton()).toHaveFocus();

    await user.keyboard(key);

    expect(banner()).toBeNull();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
  });

  it('moves focus to the page heading after dismiss instead of losing it (AC-4)', async () => {
    reply(204);
    const user = userEvent.setup();
    renderBanner();
    await user.tab();
    await user.tab();
    expect(dismissButton()).toHaveFocus();
    await user.keyboard('{Enter}');

    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
    expect(document.activeElement).not.toBe(document.body);
  });

  it('moves focus to the heading by click as well (AC-4)', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    renderBanner();

    await userEvent.setup().click(dismissButton());

    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
  });
});

describe('UnverifiedBanner failure (AC-7)', () => {
  it.each([
    ['a 500', () => reply(500, { code: 'unexpected' })],
    ['a 403', () => reply(403, { code: 'origin_not_allowed' })],
    ['a network error', () => fetchMock.mockRejectedValue(new TypeError('fetch failed'))],
    ['a 401 with another code', () => reply(401, { code: 'invalid_credentials' })],
  ])('brings the banner back with an error toast after %s (AC-7)', async (_name, arrange) => {
    arrange();
    renderBanner();

    await userEvent.setup().click(dismissButton());

    expect(await screen.findByRole('region', { name: TEXTS.en.title })).toBeInTheDocument();
    expect(
      within(screen.getByRole('region', { name: 'Notifications' })).getByText(UNEXPECTED),
    ).toBeVisible();
    expect(replace).not.toHaveBeenCalled();
  });

  it('shows the Ukrainian unexpected text in uk (AC-7)', async () => {
    reply(500);
    renderBanner('uk');

    await userEvent.setup().click(dismissButton('uk'));

    expect(
      await within(screen.getByRole('region', { name: getMessages('uk').toast.region })).findByText(
        getMessages('uk').errors.unexpected,
      ),
    ).toBeVisible();
  });

  it('puts focus on the restored dismiss button (AC-7)', async () => {
    reply(500);
    renderBanner();

    await userEvent.setup().click(dismissButton());

    await waitFor(() => expect(dismissButton()).toHaveFocus());
  });

  it('lets the user retry: a second click posts again and can succeed (AC-7)', async () => {
    reply(500);
    const user = userEvent.setup();
    renderBanner();
    await user.click(dismissButton());
    await screen.findByRole('region', { name: TEXTS.en.title });

    reply(204);
    await user.click(dismissButton());

    await waitFor(() => expect(banner()).toBeNull());
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('replaces the page with Login on 401 session_missing, without restoring or a toast (AC-7)', async () => {
    reply(401, { code: 'session_missing' });
    renderBanner();

    await userEvent.setup().click(dismissButton());

    await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith('/en/login'));
    expect(banner()).toBeNull();
    expect(toast.getToasts()).toHaveLength(0);
  });

  it('replaces the page with Session Expired on 401 session_expired (AC-7)', async () => {
    reply(401, { code: 'session_expired' });
    renderBanner();

    await userEvent.setup().click(dismissButton());

    await waitFor(() =>
      expect(replace).toHaveBeenCalledExactlyOnceWith(
        '/en/session-expired?reason=expired&returnTo=%2Fen%2Fdashboard',
      ),
    );
    expect(banner()).toBeNull();
    expect(toast.getToasts()).toHaveLength(0);
  });
});
