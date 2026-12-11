import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Suspense } from 'react';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import type { VerifyViewer } from '../../types';
import { VerifyEmail } from './verify-email';

const fetchMock = vi.fn<typeof fetch>();
const TOKEN = 'tok-SECRET_123';

type Query = Record<string, string | string[] | undefined>;

const TEXT = {
  en: {
    ready: 'Verify Your Email',
    verify: 'Verify Email',
    verifying: /Verifying…/,
    verified: 'Email Verified',
    alreadyVerified: 'Email Already Verified',
    expired: 'Verification Link Expired',
    invalid: 'Invalid Verification Link',
    serverError: "We Couldn't Verify Your Email",
    tryAgain: 'Try Again',
    continue: 'Continue to App',
    login: 'Go to Login',
    account: 'Go to Account',
  },
  uk: {
    ready: 'Підтвердьте електронну адресу',
    verify: 'Підтвердити адресу',
    verifying: /Підтвердження…/,
    verified: 'Адресу підтверджено',
    alreadyVerified: 'Адресу вже підтверджено',
    expired: 'Термін дії посилання минув',
    invalid: 'Недійсне посилання для підтвердження',
    serverError: 'Не вдалося підтвердити адресу',
    tryAgain: 'Спробувати ще раз',
    continue: 'Перейти до застосунку',
    login: 'Перейти до входу',
    account: 'Перейти до акаунта',
  },
} as const;
const ACCOUNT_LINE = {
  en: 'on your Account page',
  uk: 'сторінці «Акаунт»',
} as const;

const signedOut: VerifyViewer = { isSignedIn: false, isEmailVerified: false };
const unverified: VerifyViewer = { isSignedIn: true, isEmailVerified: false };
const verified: VerifyViewer = { isSignedIn: true, isEmailVerified: true };

// `use(promise)` resumes only inside an awaited act scope (React 19).
async function renderVerify(
  { query = { token: TOKEN }, viewer = signedOut, locale = 'en' as Locale } = {} as {
    query?: Query;
    viewer?: VerifyViewer;
    locale?: Locale;
  },
) {
  const client = new QueryClient();
  await act(async () => {
    render(
      <I18nProvider locale={locale} messages={getMessages(locale)}>
        <QueryClientProvider client={client}>
          <Suspense fallback={null}>
            <VerifyEmail query={Promise.resolve(query)} viewer={viewer} />
          </Suspense>
        </QueryClientProvider>
      </I18nProvider>,
    );
  });
  return userEvent.setup();
}

const heading = (name: string) => screen.findByRole('heading', { level: 1, name });
const verifyButton = (locale: Locale = 'en') =>
  screen.findByRole('button', { name: TEXT[locale].verify });
const actions = () => [...screen.queryAllByRole('button'), ...screen.queryAllByRole('link')];

function deferred() {
  let resolve!: (response: Response) => void;
  const promise = new Promise<Response>((r) => (resolve = r));
  return { promise, resolve };
}
const answer = (status: number, body?: unknown) =>
  new Response(status === 204 ? null : JSON.stringify(body ?? {}), { status });

let replaceState: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  replaceState = vi.spyOn(window.history, 'replaceState');
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('VerifyEmail ready state (AC-1)', () => {
  it.each([
    ['signed out', signedOut],
    ['signed in unverified', unverified],
    ['signed in verified', verified],
  ])(
    'shows the heading, text and one Verify Email button, %s, and posts nothing (AC-1)',
    async (_n, viewer) => {
      await renderVerify({ viewer });

      expect(await heading(TEXT.en.ready)).toBeInTheDocument();
      expect(
        screen.getByText(
          'To confirm your email address and keep your account secure, select the button below.',
        ),
      ).toBeInTheDocument();
      expect(await verifyButton()).toBeEnabled();
      expect(actions()).toHaveLength(1);
      expect(fetchMock).not.toHaveBeenCalled();
      expect(replaceState).not.toHaveBeenCalled();
    },
  );

  it('does not move focus on the initial render (AC-4)', async () => {
    await renderVerify();

    expect(await heading(TEXT.en.ready)).not.toHaveFocus();
    expect(document.body).toHaveFocus();
  });
});

describe('VerifyEmail missing token (AC-2)', () => {
  it.each([
    ['missing', {}],
    ['empty', { token: '' }],
    ['repeated', { token: ['a', 'b'] }],
  ])(
    'shows Invalid with Go to Login for a signed-out visitor, token %s, and posts nothing (AC-2)',
    async (_n, query) => {
      await renderVerify({ query });

      const h1 = await heading(TEXT.en.invalid);
      expect(h1).not.toHaveFocus();
      expect(screen.getByRole('link', { name: TEXT.en.login })).toHaveAttribute(
        'href',
        '/en/login',
      );
      expect(actions()).toHaveLength(1);
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it('shows Invalid with Go to Account for a signed-in unverified visitor (US-01-08-web AC-5)', async () => {
    await renderVerify({ query: {}, viewer: unverified });

    await heading(TEXT.en.invalid);
    expect(screen.getByRole('link', { name: TEXT.en.account })).toHaveAttribute(
      'href',
      '/en/account',
    );
    expect(screen.queryByRole('link', { name: TEXT.en.continue })).toBeNull();
    expect(actions()).toHaveLength(1);
    expect(screen.getByText(new RegExp(ACCOUNT_LINE.en))).toBeInTheDocument();
  });

  it('shows Email Already Verified for a signed-in verified visitor (AC-2)', async () => {
    await renderVerify({ query: {}, viewer: verified });

    await heading(TEXT.en.alreadyVerified);
    expect(screen.getByRole('link', { name: TEXT.en.continue })).toBeInTheDocument();
    expect(actions()).toHaveLength(1);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('VerifyEmail pressing Verify Email (AC-3)', () => {
  it('shows the verifying state: busy, disabled, Verifying… (AC-3)', async () => {
    const pending = deferred();
    fetchMock.mockReturnValue(pending.promise);
    const user = await renderVerify();

    await user.click(await verifyButton());

    const button = await screen.findByRole('button', { name: TEXT.en.verifying });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    await act(async () => pending.resolve(answer(204)));
  });

  it('posts once with {token} to the same-origin route, whatever presses follow (AC-3)', async () => {
    const pending = deferred();
    fetchMock.mockReturnValue(pending.promise);
    const user = await renderVerify();
    const button = await verifyButton();

    await user.click(button);
    await user.click(button);
    await user.keyboard('{Enter}');
    await user.keyboard(' ');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/auth/verify-email');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body as string)).toEqual({ token: TOKEN });
    expect(new Headers(init.headers).get('content-type')).toBe('application/json');
    await act(async () => pending.resolve(answer(204)));
  });

  it('sends the token unchanged, without trimming or encoding (AC-3)', async () => {
    fetchMock.mockResolvedValue(answer(204));
    const user = await renderVerify({ query: { token: ' токен/+= ' } });

    await user.click(await verifyButton());

    await screen.findByRole('heading', { name: TEXT.en.verified });
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(JSON.parse(init.body as string)).toEqual({ token: ' токен/+= ' });
  });

  it('keeps fetch on its default mode so the browser still sends Origin under no-referrer (D4)', async () => {
    fetchMock.mockResolvedValue(answer(204));
    const user = await renderVerify();

    await user.click(await verifyButton());

    await screen.findByRole('heading', { name: TEXT.en.verified });
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init).not.toHaveProperty('mode');
  });
});

describe('VerifyEmail tells the other tabs', () => {
  const postMessage = vi.fn();
  const close = vi.fn();
  class FakeChannel {
    constructor(readonly name: string) {}
    postMessage = postMessage;
    close = close;
  }

  beforeEach(() => {
    postMessage.mockReset();
    close.mockReset();
    vi.stubGlobal('BroadcastChannel', FakeChannel);
  });

  it('broadcasts email-verified once after a successful verification', async () => {
    fetchMock.mockResolvedValue(answer(204));
    const user = await renderVerify();

    await user.click(await verifyButton());

    await screen.findByRole('heading', { name: TEXT.en.verified });
    expect(postMessage).toHaveBeenCalledExactlyOnceWith('email-verified');
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('broadcasts nothing when the link is refused', async () => {
    fetchMock.mockResolvedValue(answer(422, { code: 'verification_link_expired' }));
    const user = await renderVerify();

    await user.click(await verifyButton());

    await screen.findByRole('heading', { name: TEXT.en.expired });
    expect(postMessage).not.toHaveBeenCalled();
  });
});

describe('VerifyEmail verified (AC-4)', () => {
  it.each([
    ['signed out', signedOut, TEXT.en.login, '/en/login'],
    ['signed in unverified', unverified, TEXT.en.continue, '/en/dashboard'],
    ['signed in verified', verified, TEXT.en.continue, '/en/dashboard'],
  ])('shows Email Verified with one link, %s (AC-4)', async (_n, viewer, label, href) => {
    fetchMock.mockResolvedValue(answer(204));
    const user = await renderVerify({ viewer });

    await user.click(await verifyButton());

    const h1 = await heading(TEXT.en.verified);
    expect(screen.getByText('Your email address has been verified.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: label })).toHaveAttribute('href', href);
    expect(actions()).toHaveLength(1);
    await waitFor(() => expect(h1).toHaveFocus());
  });
});

describe('VerifyEmail expired and invalid (AC-5)', () => {
  const rows = [
    ['expired', 'verification_link_expired', TEXT.en.expired],
    ['invalid', 'verification_link_invalid', TEXT.en.invalid],
  ] as const;

  describe.each(rows)('%s', (_name, code, title) => {
    it.each([
      ['signed out', signedOut, title, TEXT.en.login, '/en/login', true],
      ['signed in unverified', unverified, title, TEXT.en.account, '/en/account', true],
      [
        'signed in verified',
        verified,
        TEXT.en.alreadyVerified,
        TEXT.en.continue,
        '/en/dashboard',
        false,
      ],
    ])(
      '%s (AC-5, US-01-08-web AC-5)',
      async (_n, viewer, expectedHeading, label, href, hasAccountLine) => {
        fetchMock.mockResolvedValue(answer(422, { code }));
        const user = await renderVerify({ viewer });

        await user.click(await verifyButton());

        const h1 = await heading(expectedHeading);
        expect(screen.getByRole('link', { name: label })).toHaveAttribute('href', href);
        expect(actions()).toHaveLength(1);
        expect(Boolean(screen.queryByText(new RegExp(ACCOUNT_LINE.en)))).toBe(hasAccountLine);
        expect(screen.queryByRole('button')).not.toBeInTheDocument();
        expect(screen.queryByText(/resend|send new link|request a new link/i)).toBeNull();
        await waitFor(() => expect(h1).toHaveFocus());
      },
    );
  });
});

describe('VerifyEmail Go to Account in Ukrainian (US-01-08-web AC-5)', () => {
  it.each([
    ['expired', 'verification_link_expired'],
    ['invalid', 'verification_link_invalid'],
  ])('links a signed-in unverified viewer to /uk/account for %s', async (_name, code) => {
    fetchMock.mockResolvedValue(answer(422, { code }));
    const user = await renderVerify({ viewer: unverified, locale: 'uk' });

    await user.click(await verifyButton('uk'));

    await screen.findByRole('heading', { level: 1 });
    expect(await screen.findByRole('link', { name: TEXT.uk.account })).toHaveAttribute(
      'href',
      '/uk/account',
    );
    expect(actions()).toHaveLength(1);
  });

  it('keeps Go to Login for a signed-out viewer in the invalid state (US-01-08-web AC-5)', async () => {
    fetchMock.mockResolvedValue(answer(422, { code: 'verification_link_invalid' }));
    const user = await renderVerify({ viewer: signedOut, locale: 'uk' });

    await user.click(await verifyButton('uk'));

    expect(await screen.findByRole('link', { name: TEXT.uk.login })).toHaveAttribute(
      'href',
      '/uk/login',
    );
    expect(screen.queryByRole('link', { name: TEXT.uk.account })).toBeNull();
  });
});

describe('VerifyEmail server error (AC-6)', () => {
  it.each([
    ['a 500', () => fetchMock.mockResolvedValue(answer(500, { code: 'unexpected' }))],
    ['a 403', () => fetchMock.mockResolvedValue(answer(403, { code: 'origin_not_allowed' }))],
    ['a 422 with an unknown code', () => fetchMock.mockResolvedValue(answer(422, { code: 'x' }))],
    ['a network failure', () => fetchMock.mockRejectedValue(new TypeError('network'))],
    [
      'an unreadable body',
      () => fetchMock.mockResolvedValue(new Response('<html>', { status: 500 })),
    ],
    [
      'an unreadable 422 body',
      () => fetchMock.mockResolvedValue(new Response('<html>', { status: 422 })),
    ],
  ])(
    'shows the server-error state with one Try Again button for %s (AC-6)',
    async (_n, arrange) => {
      arrange();
      const user = await renderVerify();

      await user.click(await verifyButton());

      const h1 = await heading(TEXT.en.serverError);
      expect(
        screen.getByText('Something went wrong on our side. Please try again.'),
      ).toBeInTheDocument();
      expect(screen.getByRole('button', { name: TEXT.en.tryAgain })).toBeEnabled();
      expect(actions()).toHaveLength(1);
      await waitFor(() => expect(h1).toHaveFocus());
    },
  );

  it('keeps the token in the URL after a server error (AC-6)', async () => {
    fetchMock.mockResolvedValue(answer(500, { code: 'unexpected' }));
    const user = await renderVerify();

    await user.click(await verifyButton());

    await heading(TEXT.en.serverError);
    expect(replaceState).not.toHaveBeenCalled();
  });

  it('Try Again posts the same token again and shows the server error while pending (AC-6)', async () => {
    const retry = deferred();
    fetchMock
      .mockResolvedValueOnce(answer(500, { code: 'unexpected' }))
      .mockReturnValueOnce(retry.promise);
    const user = await renderVerify();
    await user.click(await verifyButton());

    await user.click(await screen.findByRole('button', { name: TEXT.en.tryAgain }));

    const busy = await screen.findByRole('button', { name: TEXT.en.verifying });
    expect(busy).toBeDisabled();
    expect(busy).toHaveAttribute('aria-busy', 'true');
    expect(
      screen.getByRole('heading', { level: 1, name: TEXT.en.serverError }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: TEXT.en.ready })).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const bodies = fetchMock.mock.calls.map(([, init]) =>
      JSON.parse((init as RequestInit).body as string),
    );
    expect(bodies).toEqual([{ token: TOKEN }, { token: TOKEN }]);

    await user.keyboard('{Enter}');
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await act(async () => retry.resolve(answer(204)));
    await heading(TEXT.en.verified);
  });

  it('refocuses the heading after a repeated server error (AC-4, AC-6)', async () => {
    const retry = deferred();
    fetchMock
      .mockResolvedValueOnce(answer(500, { code: 'unexpected' }))
      .mockReturnValueOnce(retry.promise);
    const user = await renderVerify();
    await user.click(await verifyButton());
    const h1 = await heading(TEXT.en.serverError);
    await waitFor(() => expect(h1).toHaveFocus());
    await user.click(await screen.findByRole('button', { name: TEXT.en.tryAgain }));
    await screen.findByRole('button', { name: TEXT.en.verifying });
    act(() => (document.activeElement as HTMLElement | null)?.blur());
    expect(h1).not.toHaveFocus();

    await act(async () => retry.resolve(answer(500, { code: 'unexpected' })));

    await waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toHaveFocus());
    expect(
      screen.getByRole('heading', { level: 1, name: TEXT.en.serverError }),
    ).toBeInTheDocument();
  });

  it('recovers: Try Again after an error can end in a final result (AC-6)', async () => {
    fetchMock
      .mockResolvedValueOnce(answer(500, { code: 'unexpected' }))
      .mockResolvedValueOnce(answer(422, { code: 'verification_link_expired' }));
    const user = await renderVerify();
    await user.click(await verifyButton());

    await user.click(await screen.findByRole('button', { name: TEXT.en.tryAgain }));

    await heading(TEXT.en.expired);
    expect(replaceState).toHaveBeenCalledTimes(1);
  });
});

describe('VerifyEmail token privacy (AC-7)', () => {
  it.each([
    ['en', 'verified', answer(204)],
    ['uk', 'verified', answer(204)],
    ['en', 'expired', answer(422, { code: 'verification_link_expired' })],
    ['uk', 'invalid', answer(422, { code: 'verification_link_invalid' })],
  ] as const)(
    'cleans the URL once after a final result in %s (%s) and keeps the state (AC-7)',
    async (locale, view, response) => {
      fetchMock.mockResolvedValue(response);
      const user = await renderVerify({ locale });

      await user.click(await verifyButton(locale));

      await heading(TEXT[locale][view]);
      expect(replaceState).toHaveBeenCalledTimes(1);
      expect(replaceState).toHaveBeenCalledWith(null, '', `/${locale}/verify-email`);
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(TEXT[locale][view]);
    },
  );

  it('never cleans the URL before an answer (AC-7)', async () => {
    const pending = deferred();
    fetchMock.mockReturnValue(pending.promise);
    const user = await renderVerify();

    await user.click(await verifyButton());

    expect(replaceState).not.toHaveBeenCalled();
    await act(async () => pending.resolve(answer(204)));
  });

  it.each([
    ['ready', {}, undefined],
    ['verified', {}, answer(204)],
    ['server error', {}, answer(500)],
  ])(
    'loads no external resource and hides every icon in the %s state (AC-7)',
    async (_n, _q, response) => {
      if (response) fetchMock.mockResolvedValue(response);
      const user = await renderVerify();
      if (response) await user.click(await verifyButton());
      await screen.findByRole('heading', { level: 1 });

      for (const element of document.body.querySelectorAll('[src],[href]')) {
        const value = element.getAttribute('src') ?? element.getAttribute('href') ?? '';
        expect(value).not.toMatch(/^(https?:)?\/\//);
        expect(value).not.toContain(TOKEN);
      }
      const icons = document.body.querySelectorAll('svg');
      expect(icons.length).toBeGreaterThan(0);
      for (const icon of icons) expect(icon).toHaveAttribute('aria-hidden', 'true');
    },
  );
});

describe('VerifyEmail in Ukrainian', () => {
  it('shows the ready state in uk (AC-1)', async () => {
    await renderVerify({ locale: 'uk' });

    expect(await heading(TEXT.uk.ready)).toBeInTheDocument();
    expect(
      screen.getByText(
        'Щоб підтвердити електронну адресу й захистити свій акаунт, натисніть кнопку нижче.',
      ),
    ).toBeInTheDocument();
    expect(await verifyButton('uk')).toBeInTheDocument();
  });

  it('shows an expired result in uk with the Account line and a /uk link (AC-5)', async () => {
    fetchMock.mockResolvedValue(answer(422, { code: 'verification_link_expired' }));
    const user = await renderVerify({ locale: 'uk' });

    await user.click(await verifyButton('uk'));

    await heading(TEXT.uk.expired);
    expect(screen.getByText(new RegExp(ACCOUNT_LINE.uk))).toBeInTheDocument();
    expect(screen.getByRole('link', { name: TEXT.uk.login })).toHaveAttribute('href', '/uk/login');
  });
});
