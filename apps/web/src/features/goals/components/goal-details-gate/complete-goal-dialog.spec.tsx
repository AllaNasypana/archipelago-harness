import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { buttonVariants } from '@/styles/button-variants';
import { formatPercent, type Locale } from '@/features/i18n';
import { usePageReread } from '@/components/layout/page-reread-listener/use-page-reread';
import { QUERY_DEFAULTS } from '@/providers/query-provider';
import {
  completeWeeksLine,
  IMPACT_ERROR,
  IMPACT_LOADING,
  IMPACT_WEEKS,
  STAYS_LINE,
  TRY_AGAIN,
} from '@/test/fixtures/goal-impact';
import { TestProviders } from '@/test/render-with-i18n';
import { CompleteGoalDialog } from './complete-goal-dialog';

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

const ok = (weeks: unknown[], staysInCurrentWeek = false) =>
  new Response(JSON.stringify({ weeks, staysInCurrentWeek }), { status: 200 });
const status = (code: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status: code });
const held = () => {
  let resolve!: (response: Response) => void;
  const promise = new Promise<Response>((done) => (resolve = done));
  return { promise, resolve };
};

const TEXTS = {
  en: {
    title: 'Mark this goal as completed?',
    intro: '“Run a marathon” will be marked as completed.',
    progressLocked: 'Its progress stays at {percent} and is locked.',
    blocksWork: "You can't add contributions or update progress until you reopen it.",
    nothingDeleted: 'Nothing is deleted. You can reopen the goal at any time.',
    cancel: 'Cancel',
    confirm: 'Mark as Completed',
    error: "Couldn't mark the goal as completed. Try again.",
  },
  uk: {
    title: 'Позначити цю ціль виконаною?',
    intro: 'Ціль «Run a marathon» буде позначено виконаною.',
    progressLocked: 'Її прогрес залишиться на рівні {percent} і буде заблокований.',
    blocksWork: 'Доки ви не відкриєте її знову, не можна додавати внески чи оновлювати прогрес.',
    nothingDeleted: 'Нічого не видаляється. Ціль можна відкрити знову будь-коли.',
    cancel: 'Скасувати',
    confirm: 'Позначити виконаною',
    error: 'Не вдалося позначити ціль виконаною. Спробуйте ще раз.',
  },
} as const;
const bullets = (locale: Locale, middle: string[]) => [
  TEXTS[locale].progressLocked.replace('{percent}', formatPercent(locale, 100)),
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
      <CompleteGoalDialog
        goalId="g-1"
        name="Run a marathon"
        progress={100}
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

describe('CompleteGoalDialog content (US-06-21-web AC-2)', () => {
  it.each(['en', 'uk'] as const)(
    'is a dialog named by the question, naming the Goal, with the three static consequences when nothing applies in %s (AC-2)',
    async (locale) => {
      renderDialog({ locale });
      await ready(locale);

      const dialog = screen.getByRole('dialog', { name: TEXTS[locale].title });
      expect(dialog).toHaveAccessibleDescription(TEXTS[locale].intro);
      expect(items()).toEqual(bullets(locale, []));
    },
  );

  it.each(
    (['en', 'uk'] as const).flatMap((locale) =>
      (
        [
          [true, 0],
          [false, 2],
          [true, 1],
          [true, 5],
        ] as const
      ).map(([stays, count]) => [locale, stays, count] as const),
    ),
  )(
    'in %s, with stays=%s and %i Week(s): the stays line first, then the weeks line, each only when it applies (AC-2)',
    async (locale, stays, count) => {
      answer = () => ok(IMPACT_WEEKS.slice(0, count), stays);
      renderDialog({ locale });
      await ready(locale);

      expect(items()).toEqual(
        bullets(locale, [
          ...(stays ? [STAYS_LINE[locale]] : []),
          ...(count > 0 ? [completeWeeksLine(locale, count)] : []),
        ]),
      );
    },
  );

  it('shows the stays line as a plain bullet, with no icon and no warning tone (AC-2)', async () => {
    answer = () => ok(IMPACT_WEEKS.slice(0, 1), true);
    renderDialog();
    await ready();

    const stays = screen.getByText(STAYS_LINE.en).closest('li');
    expect(stays).not.toBeNull();
    expect(stays?.querySelector('svg')).toBeNull();
    expect(stays?.outerHTML).not.toMatch(/warning/i);
    expect(screen.getByRole('dialog').querySelector('.lucide-triangle-alert')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows the Goal name as stored, never translated (AC-2)', () => {
    renderDialog({ locale: 'uk' });

    expect(screen.getByRole('dialog')).toHaveAccessibleDescription(/Run a marathon/);
  });

  it('renders nothing while closed, and reads nothing (AC-2)', () => {
    renderDialog({ open: false });

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each(['en', 'uk'] as const)(
    'opens with focus on Cancel; Cancel is outline, the confirm is the one default action in %s (AC-2)',
    (locale) => {
      renderDialog({ locale });

      expect(cancel(locale)).toHaveFocus();
      expect(cancel(locale)).toHaveClass(...buttonVariants({ variant: 'outline' }).split(' '));
      expect(confirm(locale)).toHaveClass(...buttonVariants({ variant: 'default' }).split(' '));
      expect(screen.getAllByRole('button')).toHaveLength(2);
    },
  );

  it('shows the circle-check icon, hidden from assistive technology, on the confirm button', () => {
    renderDialog();

    expect(confirm().querySelector('svg.lucide-circle-check')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
  });
});

describe('CompleteGoalDialog loading (US-06-21-web AC-3)', () => {
  it.each(['en', 'uk'] as const)(
    'reads the completion route once, shows the loading line and keeps the confirm aria-disabled in %s (AC-3)',
    async (locale) => {
      answer = () => held().promise;
      renderDialog({ locale });

      await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
      expect(new URL((fetchMock.mock.calls[0] as [string])[0], 'http://x').pathname).toBe(
        '/api/focus/impact/goal-completion/g-1',
      );
      expect(items()).toEqual(bullets(locale, [IMPACT_LOADING[locale]]));
      expect(screen.getByRole('status')).toHaveTextContent(IMPACT_LOADING[locale]);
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

  it('confirms once the read is ready (AC-3)', async () => {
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

  it('reads again on reopening and shows loading, never the earlier opening answer (AC-3)', async () => {
    answer = () => ok(IMPACT_WEEKS.slice(0, 2), true);
    const { reopen } = renderDialog();
    await ready();
    expect(items()).toContain(STAYS_LINE.en);
    reopen({ open: false });
    answer = () => held().promise;

    reopen({ open: true });

    expect(items()).toEqual(bullets('en', [IMPACT_LOADING.en]));
    expect(screen.queryByText(STAYS_LINE.en)).toBeNull();
    expect(confirm()).toHaveAttribute('aria-disabled', 'true');
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  });
});

describe('CompleteGoalDialog read failure (US-06-21-web AC-4)', () => {
  it.each([
    ['a 500', () => status(500, { code: 'unexpected' })],
    ['a 403', () => status(403, { code: 'forbidden' })],
    ['a 404', () => status(404, { code: 'goal_not_found' })],
    ['an unreadable 200', () => new Response('{"weeks":[]}', { status: 200 })],
  ])(
    'shows the alert with Try again after %s and keeps the confirm aria-disabled (AC-4)',
    async (_name, reply) => {
      answer = reply;
      renderDialog();

      const alert = await failed();

      expect(alert).toHaveClass('border-destructive');
      expect(alert).toHaveTextContent(IMPACT_ERROR.en);
      expect(within(alert).getByRole('button', { name: TRY_AGAIN.en })).toBeInTheDocument();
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
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('removes the Banner on success and moves the focus from Try again to Cancel (AC-4)', async () => {
    answer = () => status(500);
    const { user } = renderDialog();
    await failed();
    const retry = held();
    answer = () => retry.promise;
    await user.click(tryAgain());

    await act(async () => retry.resolve(ok(IMPACT_WEEKS.slice(0, 1), true)));

    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    expect(cancel()).toHaveFocus();
    expect(confirm()).not.toHaveAttribute('aria-disabled');
    expect(items()).toEqual(bullets('en', [STAYS_LINE.en, completeWeeksLine('en', 1)]));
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
});

describe('CompleteGoalDialog actions (AC-2, AC-3, AC-5)', () => {
  it('asks to close on Cancel and does not confirm (AC-2)', async () => {
    const { user } = renderDialog();

    await user.click(cancel());

    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it.each([
    ['loading', () => held().promise],
    ['failed', () => status(500)],
  ])('closes on Cancel and on Esc while %s, confirming nothing (AC-5)', async (_name, reply) => {
    answer = reply;
    const { user } = renderDialog();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

    await user.click(cancel());
    await user.keyboard('{Escape}');

    expect(onOpenChange).toHaveBeenCalledTimes(2);
    expect(onOpenChange).toHaveBeenNthCalledWith(1, false);
    expect(onOpenChange).toHaveBeenNthCalledWith(2, false);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it.each(['en', 'uk'] as const)(
    'shows the destructive action alert with the %s text when hasError, with the confirm usable (AC-6)',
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

describe('CompleteGoalDialog busy (AC-2, AC-8)', () => {
  it('marks Cancel aria-disabled and does not close on its click (AC-2)', async () => {
    const { user } = renderDialog({ isBusy: true });

    expect(cancel()).toHaveAttribute('aria-disabled', 'true');
    await user.click(cancel());

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('shows the confirm as loading with its label kept, and keeps focus on it (AC-8)', () => {
    renderDialog({ isBusy: true });

    expect(confirm()).toHaveAttribute('aria-busy', 'true');
    expect(confirm()).toHaveAttribute('aria-disabled', 'true');
    expect(confirm()).toHaveTextContent('Mark as Completed');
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

describe('CompleteGoalDialog and the page re-read (US-06-22-web AC-7)', () => {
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
    expect(items()).toEqual(bullets('en', [completeWeeksLine('en', 2)]));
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
