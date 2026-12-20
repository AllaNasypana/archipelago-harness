import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { buttonVariants } from '@/styles/button-variants';
import type { Locale } from '@/features/i18n';
import { QUERY_DEFAULTS } from '@/providers/query-provider';
import { IMPACT_ERROR, IMPACT_LOADING, IMPACT_WEEKS, TRY_AGAIN } from '@/test/fixtures/goal-impact';
import {
  PROJECT_STATIC_LINES,
  projectDialogItems,
  projectGoalsLine,
  projectWeeksLine,
} from '@/test/fixtures/project-archive-impact';
import { TestProviders } from '@/test/render-with-i18n';
import { ArchiveProjectDialog } from './archive-project-dialog';

vi.mock('next/navigation', () => ({
  usePathname: () => '/en/projects/p-1',
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }),
}));

const onOpenChange = vi.fn();
const onConfirm = vi.fn();
const onCloseFocus = vi.fn();
const fetchMock = vi.fn<typeof fetch>();
let answer: () => Response | Promise<Response>;
let client: QueryClient;

const ok = (goalCount: number, weekCount: number) =>
  new Response(JSON.stringify({ goalCount, weeks: IMPACT_WEEKS.slice(0, weekCount) }), {
    status: 200,
  });
const status = (code: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status: code });
const held = () => {
  let resolve!: (response: Response) => void;
  const promise = new Promise<Response>((done) => (resolve = done));
  return { promise, resolve };
};

const TEXTS = {
  en: {
    title: 'Archive this project?',
    intro: '“Health Plan” will be archived.',
    cancel: 'Cancel',
    confirm: 'Archive Project',
    error: "Couldn't archive the project. Try again.",
  },
  uk: {
    title: 'Архівувати цей проєкт?',
    intro: 'Проєкт «Health Plan» буде архівовано.',
    cancel: 'Скасувати',
    confirm: 'Архівувати проєкт',
    error: 'Не вдалося архівувати проєкт. Спробуйте ще раз.',
  },
} as const;
const OLD_LINES = [
  'Its goals keep their current statuses.',
  'Goals in your current Weekly Focus stay there, marked Archived.',
  'Його цілі збережуть свої поточні статуси.',
  'Цілі з поточного Тижневого фокусу залишаться в ньому з позначкою «Архівна».',
];

type Setup = { locale?: Locale; open?: boolean; isBusy?: boolean; hasError?: boolean };
const tree = ({ locale = 'en', open = true, isBusy = false, hasError = false }: Setup) => (
  <QueryClientProvider client={client}>
    <TestProviders locale={locale}>
      <ArchiveProjectDialog
        projectId="p-1"
        name="Health Plan"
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
  answer = () => ok(0, 0);
  fetchMock.mockReset().mockImplementation(async () => answer());
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('ArchiveProjectDialog content (US-06-22-web AC-1, AC-2)', () => {
  it.each(['en', 'uk'] as const)(
    'is a dialog named by the question, naming the Project, with the four lines in order in %s (AC-1)',
    async (locale) => {
      answer = () => ok(3, 2);
      renderDialog({ locale });
      await ready(locale);

      const dialog = screen.getByRole('dialog', { name: TEXTS[locale].title });
      expect(dialog).toHaveAccessibleDescription(TEXTS[locale].intro);
      expect(items()).toEqual(projectDialogItems(locale, 3, 2));
      expect(items()).toHaveLength(4);
    },
  );

  it.each([
    ['en', 1],
    ['en', 3],
    ['uk', 1],
    ['uk', 3],
    ['uk', 5],
  ] as const)('words the Goals line for %s and %i Goal(s) (AC-1)', async (locale, goalCount) => {
    answer = () => ok(goalCount, 1);
    renderDialog({ locale });
    await ready(locale);

    expect(items()[0]).toBe(projectGoalsLine(locale, goalCount));
    expect(items()[0]).toContain(String(goalCount));
  });

  it.each(
    (['en', 'uk'] as const).flatMap((locale) => [1, 2, 5].map((count) => [locale, count] as const)),
  )(
    'words the weeks line for %s and %i Week(s), between blocksWork and nothingDeleted (AC-1)',
    async (locale, count) => {
      answer = () => ok(2, count);
      renderDialog({ locale });
      await ready(locale);

      expect(items()[2]).toBe(projectWeeksLine(locale, count));
      expect(items()).toEqual(projectDialogItems(locale, 2, count));
    },
  );

  it('names a Week that crosses a year with both years (AC-1)', async () => {
    answer = () =>
      new Response(JSON.stringify({ goalCount: 1, weeks: IMPACT_WEEKS.slice(4) }), { status: 200 });
    renderDialog();
    await ready();

    expect(items()[2]).toContain('Dec 28, 2026 – Jan 3, 2027');
  });

  it.each(['en', 'uk'] as const)(
    'shows only blocksWork and nothingDeleted for no Goal and no Week in %s (AC-2)',
    async (locale) => {
      renderDialog({ locale });
      await ready(locale);

      expect(items()).toEqual([
        PROJECT_STATIC_LINES[locale].blocksWork,
        PROJECT_STATIC_LINES[locale].nothingDeleted,
      ]);
    },
  );

  it('drops the weeks line for Goals and no Week, and the Goals line for Weeks and no Goal (AC-2)', async () => {
    answer = () => ok(2, 0);
    const { reopen } = renderDialog();
    await ready();
    expect(items()).toEqual(projectDialogItems('en', 2, 0));

    answer = () => ok(0, 2);
    reopen({ open: false });
    reopen({ open: true });
    await waitFor(() => expect(items()).toEqual(projectDialogItems('en', 0, 2)));
  });

  it.each(['en', 'uk'] as const)(
    'no longer shows the keeps-statuses or Weekly Focus bullets in %s (AC-1)',
    async (locale) => {
      answer = () => ok(2, 2);
      renderDialog({ locale });
      await ready(locale);

      for (const line of OLD_LINES) expect(items()).not.toContain(line);
    },
  );

  it('shows the Project name as stored, never translated (AC-1)', () => {
    renderDialog({ locale: 'uk' });

    expect(screen.getByRole('dialog')).toHaveAccessibleDescription(/Health Plan/);
  });

  it('renders nothing while closed, and reads nothing (AC-1)', () => {
    renderDialog({ open: false });

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('reads the Project route once on opening, with no query (AC-3)', async () => {
    renderDialog();
    await ready();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect((fetchMock.mock.calls[0] as [string])[0]).toBe('/api/focus/impact/project-archive/p-1');
  });
});

describe('ArchiveProjectDialog loading (AC-3)', () => {
  it.each(['en', 'uk'] as const)(
    'opens at once with focus on Cancel, shows the loading status in the Goals line place and keeps the confirm aria-disabled in %s (AC-3)',
    async (locale) => {
      answer = () => held().promise;
      renderDialog({ locale });
      await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

      expect(screen.getByRole('dialog', { name: TEXTS[locale].title })).toBeVisible();
      expect(cancel(locale)).toHaveFocus();
      expect(screen.getByRole('status')).toHaveTextContent(IMPACT_LOADING[locale]);
      expect(items()).toEqual([
        IMPACT_LOADING[locale],
        PROJECT_STATIC_LINES[locale].blocksWork,
        PROJECT_STATIC_LINES[locale].nothingDeleted,
      ]);
      expect(confirm(locale)).toHaveAttribute('aria-disabled', 'true');
      expect(screen.queryByRole('alert')).toBeNull();
    },
  );

  it('sends nothing on a click or Enter on the confirm while it loads (AC-3)', async () => {
    answer = () => held().promise;
    const { user } = renderDialog();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

    await user.click(confirm());
    act(() => confirm().focus());
    await user.keyboard('{Enter}');

    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('shows the lines and enables the confirm when the read ends, without moving the focus (AC-3)', async () => {
    const read = held();
    answer = () => read.promise;
    renderDialog();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

    await act(async () => read.resolve(ok(2, 1)));
    await ready();

    expect(items()).toEqual(projectDialogItems('en', 2, 1));
    expect(screen.queryByRole('status')).toBeNull();
    expect(cancel()).toHaveFocus();
  });

  it('confirms once ready: a click and Enter call onConfirm (AC-5)', async () => {
    const { user } = renderDialog();
    await ready();

    await user.click(confirm());
    expect(onConfirm).toHaveBeenCalledTimes(1);
    act(() => confirm().focus());
    await user.keyboard('{Enter}');
    expect(onConfirm).toHaveBeenCalledTimes(2);
  });

  it('reads again on reopening and shows loading, never the earlier opening answer (AC-3)', async () => {
    answer = () => ok(3, 2);
    const { reopen } = renderDialog();
    await ready();
    reopen({ open: false });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    answer = () => held().promise;

    reopen({ open: true });

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(screen.getByRole('status')).toHaveTextContent(IMPACT_LOADING.en);
    expect(items()).not.toContain(projectGoalsLine('en', 3));
    expect(items()).not.toContain(projectWeeksLine('en', 2));
    expect(confirm()).toHaveAttribute('aria-disabled', 'true');
  });
});

describe('ArchiveProjectDialog read failure (AC-4)', () => {
  it.each([
    ['a 500', () => status(500, { code: 'unexpected' })],
    ['a 404', () => status(404, { code: 'project_not_found' })],
    ['a network error', () => Promise.reject(new TypeError('network'))],
    ['an unreadable 200', () => new Response('{"goalCount":"3","weeks":[]}', { status: 200 })],
  ])(
    'shows the alert with Try again after %s, no read line, and an inert confirm (AC-4)',
    async (_name, reply) => {
      answer = reply;
      const { user } = renderDialog();

      const alert = await failed();

      expect(alert).toHaveClass('border-destructive');
      expect(alert).toHaveTextContent(IMPACT_ERROR.en);
      expect(within(alert).getByRole('button', { name: TRY_AGAIN.en })).toBeInTheDocument();
      expect(screen.getByRole('dialog')).toContainElement(alert);
      expect(screen.queryByRole('status')).toBeNull();
      expect(items()).toEqual([
        PROJECT_STATIC_LINES.en.blocksWork,
        PROJECT_STATIC_LINES.en.nothingDeleted,
      ]);
      expect(confirm()).toHaveAttribute('aria-disabled', 'true');
      await user.click(confirm());
      expect(onConfirm).not.toHaveBeenCalled();
    },
  );

  it('words the alert and Try again in uk, after a network error (AC-4)', async () => {
    answer = () => Promise.reject(new TypeError('network'));
    renderDialog({ locale: 'uk' });

    const alert = await failed();

    expect(alert).toHaveTextContent(IMPACT_ERROR.uk);
    expect(within(alert).getByRole('button', { name: TRY_AGAIN.uk })).toBeInTheDocument();
  });

  it('puts Try again, Cancel and the confirm in the tab order, the alert below the list (AC-4)', async () => {
    answer = () => status(500);
    const { user } = renderDialog();
    await failed();
    const list = screen.getByRole('dialog').querySelector('ul');

    expect(list?.compareDocumentPosition(screen.getByRole('alert'))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    act(() => tryAgain().focus());
    await user.tab();
    expect(cancel()).toHaveFocus();
    await user.tab();
    expect(confirm()).toHaveFocus();
  });

  it('keeps the alert and the focus on Try again while it retries, one read per click (AC-4)', async () => {
    answer = () => status(500);
    const { user } = renderDialog();
    await failed();
    const retry = held();
    answer = () => retry.promise;

    await user.click(tryAgain());
    await user.click(tryAgain());

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(screen.getByRole('alert')).toHaveTextContent(IMPACT_ERROR.en);
    expect(tryAgain()).toHaveFocus();
    expect(tryAgain()).toHaveAttribute('aria-busy', 'true');
    expect(confirm()).toHaveAttribute('aria-disabled', 'true');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('removes the alert on success, shows the lines and moves the focus from Try again to Cancel (AC-4)', async () => {
    answer = () => status(500);
    const { user } = renderDialog();
    await failed();
    answer = () => ok(2, 1);

    await user.click(tryAgain());

    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    await ready();
    expect(items()).toEqual(projectDialogItems('en', 2, 1));
    expect(cancel()).toHaveFocus();
  });

  it('keeps the alert and the focus on Try again when the retry fails again (AC-4)', async () => {
    answer = () => status(500);
    const { user } = renderDialog();
    await failed();

    await user.click(tryAgain());

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(tryAgain()).not.toHaveAttribute('aria-busy'));
    expect(screen.getByRole('alert')).toHaveTextContent(IMPACT_ERROR.en);
    expect(tryAgain()).toHaveFocus();
    expect(items()).toHaveLength(2);
    expect(confirm()).toHaveAttribute('aria-disabled', 'true');
  });
});

describe('ArchiveProjectDialog actions (AC-5)', () => {
  it('asks to close on Cancel and does not confirm, with the read answered first (AC-5)', async () => {
    const { user } = renderDialog();
    await ready();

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

  it('opens with Cancel outline and the confirm the one default action, no icon (AC-5)', async () => {
    renderDialog();
    await ready();

    expect(cancel()).toHaveClass(...buttonVariants({ variant: 'outline' }).split(' '));
    expect(confirm()).toHaveClass(...buttonVariants({ variant: 'default' }).split(' '));
    expect(confirm().querySelector('svg')).toBeNull();
    expect(screen.getAllByRole('button')).toHaveLength(2);
  });

  it.each(['en', 'uk'] as const)(
    'shows the destructive archive alert with the %s text when hasError, keeps the read lines and a usable confirm (AC-5)',
    async (locale) => {
      answer = () => ok(2, 1);
      renderDialog({ locale, hasError: true });
      await ready(locale);

      const alert = screen.getByRole('alert');
      expect(alert).toHaveClass('border-destructive');
      expect(alert).toHaveTextContent(TEXTS[locale].error);
      expect(screen.getByRole('dialog')).toContainElement(alert);
      expect(items()).toEqual(projectDialogItems(locale, 2, 1));
      expect(confirm(locale)).not.toHaveAttribute('aria-disabled');
    },
  );

  it('puts the archive alert after the read alert (AC-5)', async () => {
    answer = () => status(500);
    renderDialog({ hasError: true });
    await waitFor(() => expect(screen.getAllByRole('alert')).toHaveLength(2));

    const [first, second] = screen.getAllByRole('alert');

    expect(first).toHaveTextContent(IMPACT_ERROR.en);
    expect(second).toHaveTextContent(TEXTS.en.error);
  });

  it('shows no alert while the read works and nothing failed (AC-5)', async () => {
    renderDialog();
    await ready();

    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('ArchiveProjectDialog busy (AC-5)', () => {
  it('marks Cancel aria-disabled and does not close on its click (AC-5)', async () => {
    const { user } = renderDialog({ isBusy: true });

    expect(cancel()).toHaveAttribute('aria-disabled', 'true');
    await user.click(cancel());

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('shows the confirm as loading with its label kept (AC-5)', async () => {
    renderDialog({ isBusy: true });

    expect(confirm()).toHaveAttribute('aria-busy', 'true');
    expect(confirm()).toHaveAttribute('aria-disabled', 'true');
    expect(confirm()).toHaveTextContent('Archive Project');
    expect(within(confirm()).getByText('Loading…', { exact: false })).toBeInTheDocument();
  });

  it('keeps the read lines while busy (AC-5)', async () => {
    answer = () => ok(2, 1);
    const { reopen } = renderDialog();
    await ready();

    reopen({ isBusy: true });

    expect(items()).toEqual(projectDialogItems('en', 2, 1));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('ignores Esc while busy and asks to close on Esc when idle (AC-5)', async () => {
    const busy = renderDialog({ isBusy: true });
    await busy.user.keyboard('{Escape}');
    expect(onOpenChange).not.toHaveBeenCalled();

    busy.reopen({ isBusy: false });
    await busy.user.keyboard('{Escape}');
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
