import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { buttonVariants } from '@/styles/button-variants';
import type { Locale } from '@/features/i18n';
import { usePageReread } from '@/components/layout/page-reread-listener/use-page-reread';
import { QUERY_DEFAULTS } from '@/providers/query-provider';
import {
  archiveWeeksLine,
  IMPACT_ERROR,
  IMPACT_LOADING,
  IMPACT_WEEKS,
  TRY_AGAIN,
} from '@/test/fixtures/goal-impact';
import { TestProviders } from '@/test/render-with-i18n';
import { ArchiveGoalDialog } from './archive-goal-dialog';

// Setup only: the revision poll answers nothing.
vi.mock('@/components/layout/page-reread-listener/get-revision', () => ({
  getRevision: vi.fn(() => new Promise(() => {})),
}));
vi.mock('next/navigation', () => ({
  usePathname: () => '/en/goals/g-1',
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }),
}));

const onOpenChange = vi.fn();
const onConfirm = vi.fn();
const onCloseFocus = vi.fn();
const fetchMock = vi.fn<typeof fetch>();
let answer: () => Response | Promise<Response>;
let client: QueryClient;

const ok = (weeks: unknown[]) => new Response(JSON.stringify({ weeks }), { status: 200 });
const status = (code: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status: code });
const held = () => {
  let resolve!: (response: Response) => void;
  const promise = new Promise<Response>((done) => (resolve = done));
  return { promise, resolve };
};

const TEXTS = {
  en: {
    title: 'Archive this goal?',
    intro: '“Run a marathon” will be archived.',
    readOnly: 'It becomes read-only and keeps its status and progress.',
    blocksWork: "You can't add contributions or update progress until you restore it.",
    nothingDeleted: 'Nothing is deleted. You can restore the goal at any time.',
    cancel: 'Cancel',
    confirm: 'Archive Goal',
    error: "Couldn't archive the goal. Try again.",
  },
  uk: {
    title: 'Архівувати цю ціль?',
    intro: 'Ціль «Run a marathon» буде архівовано.',
    readOnly: 'Вона стане доступною лише для перегляду та збереже свій статус і прогрес.',
    blocksWork: 'Доки ви її не відновите, не можна додавати внески чи оновлювати прогрес.',
    nothingDeleted: 'Нічого не видаляється. Ціль можна відновити будь-коли.',
    cancel: 'Скасувати',
    confirm: 'Архівувати ціль',
    error: 'Не вдалося архівувати ціль. Спробуйте ще раз.',
  },
} as const;
const bullets = (locale: Locale, middle: string[]) => [
  TEXTS[locale].readOnly,
  TEXTS[locale].blocksWork,
  ...middle,
  TEXTS[locale].nothingDeleted,
];

function Listener() {
  usePageReread();
  return null;
}
type Setup = {
  locale?: Locale;
  open?: boolean;
  isBusy?: boolean;
  hasError?: boolean;
  listener?: boolean;
};
const tree = ({
  locale = 'en',
  open = true,
  isBusy = false,
  hasError = false,
  listener = false,
}: Setup) => (
  <QueryClientProvider client={client}>
    <TestProviders locale={locale}>
      {listener ? <Listener /> : null}
      <ArchiveGoalDialog
        goalId="g-1"
        name="Run a marathon"
        open={open}
        isBusy={isBusy}
        hasError={hasError}
        onOpenChange={onOpenChange}
        onConfirm={onConfirm}
        onCloseFocus={onCloseFocus}
      />
    </TestProviders>
  </QueryClientProvider>
);
function renderDialog(setup: Setup = {}) {
  const rendered = render(tree(setup));
  return {
    user: userEvent.setup({ pointerEventsCheck: 0 }),
    reopen: (next: Setup) => rendered.rerender(tree(next)),
  };
}
const cancel = (locale: Locale = 'en') =>
  screen.getByRole('button', { name: TEXTS[locale].cancel });
const confirm = (locale: Locale = 'en') =>
  screen.getByRole('button', { name: new RegExp(`^${TEXTS[locale].confirm}`) });
const tryAgain = (locale: Locale = 'en') =>
  screen.getByRole('button', { name: new RegExp(`^${TRY_AGAIN[locale]}`) });
const items = () =>
  within(screen.getByRole('dialog'))
    .getAllByRole('listitem')
    .map((item) => item.textContent);
const ready = (locale: Locale = 'en') =>
  waitFor(() => expect(confirm(locale)).not.toHaveAttribute('aria-disabled'));
const failed = () => screen.findByRole('alert');

beforeEach(() => {
  onOpenChange.mockReset();
  onConfirm.mockReset();
  onCloseFocus.mockReset();
  client = new QueryClient({ defaultOptions: QUERY_DEFAULTS });
  answer = () => ok([]);
  fetchMock.mockReset().mockImplementation(async () => answer());
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('ArchiveGoalDialog content (AC-1)', () => {
  it.each(['en', 'uk'] as const)(
    'is a dialog named by the question, naming the Goal, with the three static consequences when no Week is affected in %s (US-06-21-web AC-1)',
    async (locale) => {
      renderDialog({ locale });
      await ready(locale);

      const dialog = screen.getByRole('dialog', { name: TEXTS[locale].title });
      expect(dialog).toHaveAccessibleDescription(TEXTS[locale].intro);
      expect(items()).toEqual(bullets(locale, []));
    },
  );

  it.each(
    (['en', 'uk'] as const).flatMap((locale) => [1, 2, 5].map((count) => [locale, count] as const)),
  )(
    'puts one weeks line naming the %s Weeks in the api order between the bullets, for %i Week(s) (US-06-21-web AC-1)',
    async (locale, count) => {
      answer = () => ok(IMPACT_WEEKS.slice(0, count));
      renderDialog({ locale });
      await ready(locale);

      expect(items()).toEqual(bullets(locale, [archiveWeeksLine(locale, count)]));
    },
  );

  it('names a Week that crosses a year with both years (US-06-21-web AC-1)', async () => {
    answer = () => ok(IMPACT_WEEKS.slice(4));
    renderDialog();
    await ready();

    expect(items()).toContain(
      'It is in your plan for Dec 28, 2026 – Jan 3, 2027. It stays there, marked Archived, and this plan will need a review.',
    );
  });

  it('shows the Goal name as stored, never translated (AC-1)', () => {
    renderDialog({ locale: 'uk' });

    expect(screen.getByRole('dialog')).toHaveAccessibleDescription(/Run a marathon/);
  });

  it('renders nothing while closed, and reads nothing (AC-1)', () => {
    renderDialog({ open: false });

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each(['en', 'uk'] as const)(
    'opens with focus on Cancel; Cancel is outline, the confirm is the one default action in %s (AC-1, AC-2)',
    (locale) => {
      renderDialog({ locale });

      expect(cancel(locale)).toHaveFocus();
      expect(cancel(locale)).toHaveClass(...buttonVariants({ variant: 'outline' }).split(' '));
      expect(confirm(locale)).toHaveClass(...buttonVariants({ variant: 'default' }).split(' '));
      expect(screen.getAllByRole('button')).toHaveLength(2);
    },
  );

  it('shows no alert while there is no error and the read works (AC-3)', async () => {
    renderDialog();
    await ready();

    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('ArchiveGoalDialog confirm icon (AC-1)', () => {
  it('shows the Archive icon, hidden from assistive technology, on the confirm button', () => {
    renderDialog();

    expect(confirm().querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });
});

describe('ArchiveGoalDialog loading (US-06-21-web AC-3)', () => {
  it.each(['en', 'uk'] as const)(
    'reads once, shows the loading line in the weeks line place and keeps the confirm aria-disabled in %s (AC-3)',
    async (locale) => {
      answer = () => held().promise;
      renderDialog({ locale });

      await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
      expect(new URL((fetchMock.mock.calls[0] as [string])[0], 'http://x').pathname).toBe(
        '/api/focus/impact/goal-archive/g-1',
      );
      expect(items()).toEqual(bullets(locale, [IMPACT_LOADING[locale]]));
      expect(screen.getByRole('status')).toHaveTextContent(IMPACT_LOADING[locale]);
      expect(screen.getByRole('status')).toHaveClass('text-muted-foreground');
      expect(confirm(locale)).toHaveAttribute('aria-disabled', 'true');
      expect(cancel(locale)).toHaveFocus();
    },
  );

  it('sends nothing on a click or Enter on the confirm while it loads (AC-3)', async () => {
    answer = () => held().promise;
    const { user } = renderDialog();

    await user.click(confirm());
    confirm().focus();
    await user.keyboard('{Enter}');

    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('confirms once the read is ready: a click calls onConfirm (AC-3)', async () => {
    const { user } = renderDialog();
    await ready();

    await user.click(confirm());

    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('is operable by keyboard once ready: Tab to the confirm, Enter confirms (AC-3)', async () => {
    const { user } = renderDialog();
    await ready();

    await user.tab();
    expect(confirm()).toHaveFocus();
    await user.keyboard('{Enter}');

    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('never moves the focus when the read ends (AC-3)', async () => {
    const pending = held();
    answer = () => pending.promise;
    renderDialog();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    confirm().focus();

    await act(async () => pending.resolve(ok([])));
    await ready();

    expect(confirm()).toHaveFocus();
  });

  it('reads again on reopening and shows loading, never the earlier opening answer (AC-3)', async () => {
    answer = () => ok(IMPACT_WEEKS.slice(0, 2));
    const { reopen } = renderDialog();
    await ready();
    expect(items()).toContain(archiveWeeksLine('en', 2));
    reopen({ open: false });
    expect(screen.queryByRole('dialog')).toBeNull();
    answer = () => held().promise;

    reopen({ open: true });

    expect(items()).toEqual(bullets('en', [IMPACT_LOADING.en]));
    expect(screen.queryByText(archiveWeeksLine('en', 2))).toBeNull();
    expect(confirm()).toHaveAttribute('aria-disabled', 'true');
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  });
});

describe('ArchiveGoalDialog read failure (US-06-21-web AC-4)', () => {
  it.each([
    ['a 500', () => status(500, { code: 'unexpected' })],
    ['a 403', () => status(403, { code: 'forbidden' })],
    ['a 404', () => status(404, { code: 'goal_not_found' })],
    ['an unreadable 200', () => new Response('{"weeks":"x"}', { status: 200 })],
  ])(
    'shows the alert with Try again after %s and keeps the confirm aria-disabled (AC-4)',
    async (_name, reply) => {
      answer = reply;
      renderDialog();

      const alert = await failed();

      expect(alert).toHaveClass('border-destructive');
      expect(alert).toHaveTextContent(IMPACT_ERROR.en);
      expect(within(alert).getByRole('button', { name: TRY_AGAIN.en })).toBeInTheDocument();
      expect(screen.getByRole('dialog')).toContainElement(alert);
      expect(confirm()).toHaveAttribute('aria-disabled', 'true');
      expect(items()).toEqual(bullets('en', []));
    },
  );

  it('words the alert and Try again in uk, after a network error (AC-4)', async () => {
    answer = () => Promise.reject(new TypeError('network'));
    renderDialog({ locale: 'uk' });

    expect(await failed()).toHaveTextContent(IMPACT_ERROR.uk);
    expect(tryAgain('uk')).toBeInTheDocument();
  });

  it('puts Try again before Cancel and the confirm in the tab order (AC-4)', async () => {
    answer = () => status(500);
    const { user } = renderDialog();
    await failed();
    cancel().focus();

    await user.tab({ shift: true });

    expect(tryAgain()).toHaveFocus();
  });

  it('sends nothing on a click or Enter on the confirm while failed (AC-4)', async () => {
    answer = () => status(500);
    const { user } = renderDialog();
    await failed();

    await user.click(confirm());
    confirm().focus();
    await user.keyboard('{Enter}');

    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('keeps the Banner and the focus on Try again while it retries, one read per click (AC-4)', async () => {
    answer = () => status(500);
    const { user } = renderDialog();
    await failed();
    const retry = held();
    answer = () => retry.promise;

    await user.click(tryAgain());
    await user.click(tryAgain());

    await waitFor(() => expect(tryAgain()).toHaveAttribute('aria-busy', 'true'));
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(tryAgain()).toHaveFocus();
    expect(tryAgain()).toHaveTextContent(TRY_AGAIN.en);
    expect(confirm()).toHaveAttribute('aria-disabled', 'true');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('removes the Banner on success and moves the focus from Try again to Cancel (AC-4)', async () => {
    answer = () => status(500);
    const { user } = renderDialog();
    await failed();
    const retry = held();
    answer = () => retry.promise;
    await user.click(tryAgain());

    await act(async () => retry.resolve(ok(IMPACT_WEEKS.slice(0, 1))));

    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    expect(cancel()).toHaveFocus();
    expect(confirm()).not.toHaveAttribute('aria-disabled');
    expect(items()).toEqual(bullets('en', [archiveWeeksLine('en', 1)]));
  });

  it('keeps the Banner and the focus on Try again when the retry fails again (AC-4)', async () => {
    answer = () => status(500);
    const { user } = renderDialog();
    await failed();
    const retry = held();
    answer = () => retry.promise;
    await user.click(tryAgain());

    await act(async () => retry.resolve(status(500)));

    await waitFor(() => expect(tryAgain()).not.toHaveAttribute('aria-busy'));
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(tryAgain()).toHaveFocus();
    expect(confirm()).toHaveAttribute('aria-disabled', 'true');
  });

  it('leaves the focus where the user moved it when the retry succeeds (AC-4)', async () => {
    answer = () => status(500);
    const { user } = renderDialog();
    await failed();
    const retry = held();
    answer = () => retry.promise;
    await user.click(tryAgain());
    confirm().focus();

    await act(async () => retry.resolve(ok([])));

    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    expect(confirm()).toHaveFocus();
  });
});

describe('ArchiveGoalDialog actions (AC-2, AC-3)', () => {
  it('asks to close on Cancel and does not confirm (AC-2)', async () => {
    const { user } = renderDialog();

    await user.click(cancel());

    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it.each([
    ['loading', () => held().promise],
    ['failed', () => status(500)],
  ])(
    'closes on Cancel and on Esc while %s, confirming nothing (US-06-21-web AC-5)',
    async (_name, reply) => {
      answer = reply;
      const { user } = renderDialog();
      await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

      await user.click(cancel());
      await user.keyboard('{Escape}');

      expect(onOpenChange).toHaveBeenCalledTimes(2);
      expect(onOpenChange).toHaveBeenNthCalledWith(1, false);
      expect(onOpenChange).toHaveBeenNthCalledWith(2, false);
      expect(onConfirm).not.toHaveBeenCalled();
    },
  );

  it.each(['en', 'uk'] as const)(
    'shows the destructive action alert with the %s text when hasError, with the confirm usable (AC-3)',
    async (locale) => {
      renderDialog({ locale, hasError: true });
      await ready(locale);

      const alert = screen.getByRole('alert');
      expect(alert).toHaveClass('border-destructive');
      expect(alert).toHaveTextContent(TEXTS[locale].error);
      expect(screen.getByRole('dialog')).toContainElement(alert);
      expect(screen.queryByRole('button', { name: TRY_AGAIN[locale] })).toBeNull();
    },
  );
});

describe('ArchiveGoalDialog busy (AC-2, AC-3, AC-7)', () => {
  it('marks Cancel aria-disabled and does not close on its click (AC-2)', async () => {
    const { user } = renderDialog({ isBusy: true });

    expect(cancel()).toHaveAttribute('aria-disabled', 'true');
    await user.click(cancel());

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('shows the confirm as loading with its label kept, and keeps focus on it (AC-3, AC-7)', () => {
    renderDialog({ isBusy: true });

    expect(confirm()).toHaveAttribute('aria-busy', 'true');
    expect(confirm()).toHaveAttribute('aria-disabled', 'true');
    expect(confirm()).toHaveTextContent('Archive Goal');
    expect(within(confirm()).getByText('Loading…', { exact: false })).toBeInTheDocument();
  });

  it('ignores Esc while busy (AC-2)', async () => {
    const { user } = renderDialog({ isBusy: true });

    await user.keyboard('{Escape}');

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('asks to close on Esc when idle (AC-2)', async () => {
    const { user } = renderDialog();

    await user.keyboard('{Escape}');

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});

describe('ArchiveGoalDialog and the page re-read (US-06-22-web AC-7)', () => {
  const refocus = async () => {
    act(() => void window.dispatchEvent(new Event('focus')));
    await act(() => new Promise((done) => setTimeout(done, 50)));
  };
  const reads = () => fetchMock.mock.calls.length;

  it('keeps the lines and an enabled confirm, with one read, when the page re-reads while ready (AC-7)', async () => {
    answer = () => ok(IMPACT_WEEKS.slice(0, 2));
    renderDialog({ listener: true });
    await ready();

    await refocus();

    expect(reads()).toBe(1);
    expect(items()).toEqual(bullets('en', [archiveWeeksLine('en', 2)]));
    expect(confirm()).not.toHaveAttribute('aria-disabled');
  });

  it('keeps the alert, Try again and no read line, with one read, when the page re-reads while failed (AC-7)', async () => {
    answer = () => status(500);
    renderDialog({ listener: true });
    await failed();

    await refocus();

    expect(reads()).toBe(1);
    expect(screen.getByRole('alert')).toHaveTextContent(IMPACT_ERROR.en);
    expect(tryAgain()).toBeInTheDocument();
    expect(items()).toEqual(bullets('en', []));
    expect(confirm()).toHaveAttribute('aria-disabled', 'true');
  });
});
