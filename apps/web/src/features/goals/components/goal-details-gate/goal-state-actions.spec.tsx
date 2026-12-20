import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { buttonVariants } from '@/styles/button-variants';
import { Toaster } from '@/components/ui/toaster';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';
import { QUERY_DEFAULTS } from '@/providers/query-provider';
import { GOAL_BANNER_ID } from '../../constants';
import { GoalStateActions } from './goal-state-actions';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn(), refresh }) }));

const fetchMock = vi.fn<typeof fetch>();
/** The impact reads (US-06-21-web) are answered apart: `fetchMock` sees only the action calls. */
const impactMock = vi.fn<(url: string) => Promise<Response>>();
const impactOk = async () =>
  new Response(JSON.stringify({ weeks: [], staysInCurrentWeek: false }), { status: 200 });
type View = {
  archived: boolean;
  projectArchived: boolean;
  archivedWithProject?: boolean;
  progress?: number;
  canComplete?: boolean;
  canReopen?: boolean;
};
const ACTIVE: View = { archived: false, projectArchived: false };
const ARCHIVED: View = { archived: true, projectArchived: false };
const BOTH: View = { archived: true, projectArchived: true };
const PROJECT_ARCHIVED: View = { archived: false, projectArchived: true };
const WITH_PROJECT: View = { archived: true, projectArchived: true, archivedWithProject: true };

const bff = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });
const TEXTS = {
  en: {
    archive: 'Archive',
    restore: 'Restore Goal',
    cancel: 'Cancel',
    confirm: 'Archive Goal',
    dialog: 'Archive this goal?',
    error: "Couldn't archive the goal. Try again.",
    archiveProjectArchived: "This goal's project was archived, so the goal wasn't archived.",
    restoreProjectArchived: "This goal's project was archived, so the goal wasn't restored.",
    unexpected: 'Something went wrong. Please try again.',
  },
  uk: {
    archive: 'Архівувати',
    restore: 'Відновити ціль',
    cancel: 'Скасувати',
    confirm: 'Архівувати ціль',
    dialog: 'Архівувати цю ціль?',
    error: 'Не вдалося архівувати ціль. Спробуйте ще раз.',
    archiveProjectArchived: 'Проєкт цієї цілі заархівували, тому ціль не архівовано.',
    restoreProjectArchived: 'Проєкт цієї цілі заархівували, тому ціль не відновлено.',
    unexpected: '',
  },
} as const;

let client = new QueryClient();
const tree = (view: View, locale: Locale) => (
  <I18nProvider locale={locale} messages={getMessages(locale)}>
    <LeaveGuardProvider>
      <QueryClientProvider client={client}>
        <h1 id="page-title" tabIndex={-1}>
          Run a marathon
        </h1>
        {view.archived && view.projectArchived && !view.archivedWithProject ? (
          <p id={GOAL_BANNER_ID}>Restore the project first, then restore the goal.</p>
        ) : null}
        <GoalStateActions
          id="g-1"
          name="Run a marathon"
          archived={view.archived}
          projectArchived={view.projectArchived}
          archivedWithProject={view.archivedWithProject ?? false}
          progress={view.progress ?? 50}
          canComplete={view.canComplete ?? false}
          canReopen={view.canReopen ?? false}
        >
          <a href="#edit">{locale === 'en' ? 'Edit' : 'Редагувати'}</a>
        </GoalStateActions>
      </QueryClientProvider>
      <Toaster />
    </LeaveGuardProvider>
  </I18nProvider>
);
function renderActions({ view = ACTIVE, locale = 'en' }: { view?: View; locale?: Locale } = {}) {
  const rendered = render(tree(view, locale));
  return {
    user: userEvent.setup({ pointerEventsCheck: 0 }),
    show: (next: View) => rendered.rerender(tree(next, locale)),
  };
}
const T = (locale: Locale = 'en') => TEXTS[locale];
const archiveButton = (locale: Locale = 'en') =>
  screen.getByRole('button', { name: new RegExp(`^${T(locale).archive}$`) });
const restoreButton = (locale: Locale = 'en') =>
  screen.getByRole('button', { name: new RegExp(`^${T(locale).restore}`) });
const dialog = (locale: Locale = 'en') => screen.queryByRole('dialog', { name: T(locale).dialog });
const confirm = (locale: Locale = 'en') =>
  screen.getByRole('button', { name: new RegExp(`^${T(locale).confirm}`) });
const cancel = (locale: Locale = 'en') => screen.getByRole('button', { name: T(locale).cancel });
const heading = () => screen.getByRole('heading', { level: 1 });
/** The open dialog's confirm (its last button) takes clicks: the impact read has ended well. */
const lastButton = () =>
  within(screen.getByRole('dialog')).getAllByRole('button').at(-1) as HTMLElement;
const ready = () => waitFor(() => expect(lastButton()).not.toHaveAttribute('aria-disabled'));

function holdRefresh() {
  let finish = () => {};
  refresh.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));
  return () => act(async () => finish());
}

beforeEach(() => {
  client = new QueryClient({ defaultOptions: QUERY_DEFAULTS });
  fetchMock.mockReset();
  impactMock.mockReset().mockImplementation(impactOk);
  refresh.mockReset();
  vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) =>
    String(input).startsWith('/api/focus/impact/')
      ? impactMock(String(input))
      : fetchMock(input, init),
  );
});
afterEach(async () => {
  vi.unstubAllGlobals();
  act(() => {
    toast.dismiss();
  });
  await waitFor(() => expect(toast.getToasts()).toHaveLength(0));
});

describe('GoalStateActions per state (AC-1, AC-3, AC-4)', () => {
  it.each(['en', 'uk'] as const)(
    'offers only an outline Archive button with a hidden icon for a Goal that can be archived in %s, with no dialog (AC-1)',
    (locale) => {
      renderActions({ locale });

      expect(screen.getAllByRole('button')).toHaveLength(1);
      expect(archiveButton(locale)).toHaveClass(
        ...buttonVariants({ variant: 'outline' }).split(' '),
      );
      expect(archiveButton(locale).querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
      expect(screen.queryByRole('button', { name: /delete|видалити/i })).toBeNull();
      expect(dialog(locale)).toBeNull();
    },
  );

  it.each(['en', 'uk'] as const)(
    'offers only a default Restore Goal button with a hidden icon for an archived Goal in %s (AC-3)',
    (locale) => {
      renderActions({ view: ARCHIVED, locale });

      expect(screen.getAllByRole('button')).toHaveLength(1);
      expect(restoreButton(locale)).toHaveClass(
        ...buttonVariants({ variant: 'default' }).split(' '),
      );
      expect(restoreButton(locale).querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
      expect(restoreButton(locale)).not.toHaveAttribute('aria-disabled');
      expect(dialog(locale)).toBeNull();
    },
  );

  it('offers no action for a Goal that is not archived under an archived Project (AC-1)', () => {
    renderActions({ view: PROJECT_ARCHIVED });

    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  it.each(['en', 'uk'] as const)(
    'offers no action at all, not even Restore Goal, for a Goal archived with its Project in %s (AC-1)',
    (locale) => {
      renderActions({ view: WITH_PROJECT, locale });

      expect(screen.queryAllByRole('button')).toHaveLength(0);
      expect(screen.queryByRole('button', { name: new RegExp(T(locale).restore) })).toBeNull();
      expect(dialog(locale)).toBeNull();
    },
  );

  it('shows Restore Goal disabled, focusable and described by the banner when both are archived (AC-4)', async () => {
    const { user } = renderActions({ view: BOTH });

    expect(restoreButton()).toHaveAttribute('aria-disabled', 'true');
    expect(restoreButton()).toHaveAttribute('aria-describedby', GOAL_BANNER_ID);
    expect(restoreButton()).toHaveAccessibleDescription(
      'Restore the project first, then restore the goal.',
    );
    await user.tab();
    expect(restoreButton()).toHaveFocus();
  });

  it('makes no call when the disabled Restore Goal is pressed by click or key (AC-4)', async () => {
    const { user } = renderActions({ view: BOTH });

    await user.click(restoreButton());
    restoreButton().focus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');

    expect(fetchMock).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
    expect(toast.getToasts()).toHaveLength(0);
  });
});

describe('GoalStateActions Archive dialog (AC-1, AC-2)', () => {
  it('opens the dialog on Archive, with focus on Cancel, and sends nothing (AC-1)', async () => {
    const { user } = renderActions();

    await user.click(archiveButton());

    await ready();

    expect(dialog()).toBeVisible();
    expect(cancel()).toHaveFocus();
    expect(confirm()).toHaveClass(...buttonVariants({ variant: 'default' }).split(' '));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ['Cancel', (user: ReturnType<typeof userEvent.setup>) => user.click(cancel())],
    ['Esc', (user: ReturnType<typeof userEvent.setup>) => user.keyboard('{Escape}')],
    ['a click outside', (user: ReturnType<typeof userEvent.setup>) => user.click(document.body)],
  ])('closes on %s, sends nothing and returns focus to Archive (AC-2)', async (_name, close) => {
    const { user } = renderActions();
    await user.click(archiveButton());
    await ready();

    await close(user);

    await waitFor(() => expect(dialog()).toBeNull());
    expect(fetchMock).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
    expect(archiveButton()).toHaveFocus();
  });

  it('wraps Tab and Shift+Tab inside the dialog (pattern 12)', async () => {
    const { user } = renderActions();
    await user.click(archiveButton());
    await ready();
    await waitFor(() => expect(cancel()).toHaveFocus());

    await user.tab();
    expect(confirm()).toHaveFocus();
    await user.tab();
    expect(cancel()).toHaveFocus();
    await user.tab({ shift: true });
    expect(confirm()).toHaveFocus();
  });

  it('hides everything outside the dialog from assistive technology and pulls the focus back (pattern 12)', async () => {
    const { user } = renderActions();
    const outside = archiveButton();
    const title = heading();
    await user.click(outside);

    await waitFor(() => expect(outside.closest('[aria-hidden="true"]')).not.toBeNull());
    expect(title.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(
      screen.getByRole('dialog', { name: T().dialog }).closest('[aria-hidden="true"]'),
    ).toBeNull();

    act(() => outside.focus());
    await waitFor(() =>
      expect(screen.getByRole('dialog')).toContainElement(document.activeElement as HTMLElement),
    );
  });
});

describe('GoalStateActions Archive confirm (AC-2, AC-5)', () => {
  it('POSTs the archive route; the dialog stays open and non-closable until the re-read ends, then shows Archived with the title focused and no toast (AC-2, AC-5)', async () => {
    fetchMock.mockResolvedValue(bff(200, { id: 'g-1' }));
    const end = holdRefresh();
    const { user, show } = renderActions();
    await user.click(archiveButton());
    await ready();

    await user.click(confirm());

    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/goals/g-1/archive');
    expect((fetchMock.mock.calls[0]?.[1] as RequestInit).method).toBe('POST');
    expect(confirm()).toHaveAttribute('aria-busy', 'true');
    expect(cancel()).toHaveAttribute('aria-disabled', 'true');
    await user.click(cancel());
    await user.keyboard('{Escape}');
    await user.click(document.body);
    expect(dialog()).toBeVisible();

    show(ARCHIVED);
    await end();

    await waitFor(() => expect(dialog()).toBeNull());
    expect(restoreButton()).toBeVisible();
    expect(screen.queryByRole('button', { name: /^Archive$/ })).toBeNull();
    expect(heading()).toHaveFocus();
    expect(toast.getToasts()).toHaveLength(0);
  });

  it('sends one request for a second confirm click while pending (AC-5)', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const { user } = renderActions();
    await user.click(archiveButton());
    await ready();

    await user.click(confirm());
    await user.click(confirm());

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each(['en', 'uk'] as const)(
    'keeps the dialog open with the %s alert and a usable confirm after a failure that leaves the Goal unarchived (AC-2)',
    async (locale) => {
      fetchMock.mockResolvedValue(bff(500, { code: 'unexpected' }));
      const end = holdRefresh();
      const { user } = renderActions({ locale });
      await user.click(archiveButton(locale));
      await ready();

      await user.click(confirm(locale));
      await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
      await end();

      expect(await screen.findByRole('alert')).toHaveTextContent(T(locale).error);
      expect(dialog(locale)).toBeVisible();
      expect(confirm(locale)).not.toHaveAttribute('aria-busy');
      expect(cancel(locale)).not.toHaveAttribute('aria-disabled');
      expect(toast.getToasts()).toHaveLength(0);
    },
  );

  it('closes the dialog, focuses the title and keeps a destructive toast when the re-read shows Archived after a failure (AC-2)', async () => {
    fetchMock.mockResolvedValue(bff(500, { code: 'unexpected' }));
    const end = holdRefresh();
    const { user, show } = renderActions();
    await user.click(archiveButton());
    await ready();

    await user.click(confirm());
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    show(ARCHIVED);
    await end();

    await waitFor(() => expect(dialog()).toBeNull());
    expect(heading()).toHaveFocus();
    expect(await screen.findByText(T().error)).toBeInTheDocument();
  });

  it.each(['en', 'uk'] as const)(
    'closes the dialog, focuses the title and only then shows the %s warning toast on a 409 project_archived (AC-6)',
    async (locale) => {
      fetchMock.mockResolvedValue(bff(409, { code: 'project_archived' }));
      const end = holdRefresh();
      const { user, show } = renderActions({ locale });
      await user.click(archiveButton(locale));
      await ready();

      await user.click(confirm(locale));
      await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
      expect(screen.queryByText(T(locale).archiveProjectArchived)).toBeNull();
      expect(screen.queryByRole('alert')).toBeNull();
      show(PROJECT_ARCHIVED);
      await end();

      await waitFor(() => expect(dialog(locale)).toBeNull());
      expect(heading()).toHaveFocus();
      expect(await screen.findByText(T(locale).archiveProjectArchived)).toBeInTheDocument();
      expect(screen.queryAllByRole('button', { name: new RegExp(T(locale).archive) })).toHaveLength(
        0,
      );
    },
  );
});

describe('GoalStateActions Restore (AC-3, AC-5, AC-6)', () => {
  it('runs at once with no dialog, POSTs the restore route and keeps focus on the loading button (AC-3, AC-5)', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const { user } = renderActions({ view: ARCHIVED });

    await user.click(restoreButton());

    expect(dialog()).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/goals/g-1/restore');
    expect((fetchMock.mock.calls[0]?.[1] as RequestInit).method).toBe('POST');
    expect(restoreButton()).toHaveAttribute('aria-busy', 'true');
    expect(restoreButton()).toHaveFocus();
    await user.click(restoreButton());
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each(['en', 'uk'] as const)(
    'shows the %s Archive action once the re-read ends, with focus on the title and no toast (AC-3)',
    async (locale) => {
      fetchMock.mockResolvedValue(bff(200, { id: 'g-1' }));
      const end = holdRefresh();
      const { user, show } = renderActions({ view: ARCHIVED, locale });

      await user.click(restoreButton(locale));
      await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
      show(ACTIVE);
      await end();

      await waitFor(() => expect(archiveButton(locale)).toBeVisible());
      expect(heading()).toHaveFocus();
      expect(toast.getToasts()).toHaveLength(0);
    },
  );

  it('shows a destructive toast and keeps Restore Goal, not busy and focused, after a failure (AC-3)', async () => {
    fetchMock.mockResolvedValue(bff(500, { code: 'unexpected' }));
    const end = holdRefresh();
    const { user } = renderActions({ view: ARCHIVED });

    await user.click(restoreButton());
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    await end();

    expect(await screen.findByText(T().unexpected)).toBeInTheDocument();
    expect(restoreButton()).not.toHaveAttribute('aria-busy');
    expect(restoreButton()).toHaveFocus();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each(['en', 'uk'] as const)(
    'shows the %s warning toast and keeps the focus on the now-disabled Restore Goal on a 409 project_archived (AC-6)',
    async (locale) => {
      fetchMock.mockResolvedValue(bff(409, { code: 'project_archived' }));
      const end = holdRefresh();
      const { user, show } = renderActions({ view: ARCHIVED, locale });

      await user.click(restoreButton(locale));
      await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
      show(BOTH);
      await end();

      expect(await screen.findByText(T(locale).restoreProjectArchived)).toBeInTheDocument();
      expect(restoreButton(locale)).toHaveAttribute('aria-disabled', 'true');
      expect(restoreButton(locale)).not.toHaveAttribute('aria-busy');
      expect(restoreButton(locale)).toHaveFocus();
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );

  it('is operable by keyboard (AC-3)', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const { user } = renderActions({ view: ARCHIVED });
    await user.tab();

    expect(restoreButton()).toHaveFocus();
    await user.keyboard('{Enter}');

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

const COMPLETABLE: View = { ...ACTIVE, progress: 100, canComplete: true };
const COMPLETED: View = { ...ACTIVE, progress: 100, canReopen: true };
const BELOW_100: View = { ...ACTIVE, progress: 99 };
const COMPLETED_PROJECT_ARCHIVED: View = { ...PROJECT_ARCHIVED, progress: 100 };

const CT = {
  en: {
    complete: 'Mark as Completed',
    reopen: 'Reopen Goal',
    edit: 'Edit',
    dialog: 'Mark this goal as completed?',
    error: "Couldn't mark the goal as completed. Try again.",
    completeProjectArchived:
      "This goal's project was archived, so the goal wasn't marked as completed.",
    reopenProjectArchived: "This goal's project was archived, so the goal wasn't reopened.",
    changedNotCompleted: "This goal was changed elsewhere, so it wasn't marked as completed.",
    changedNotReopened: "This goal was changed elsewhere, so it wasn't reopened.",
  },
  uk: {
    complete: 'Позначити виконаною',
    reopen: 'Відкрити знову',
    edit: 'Редагувати',
    dialog: 'Позначити цю ціль виконаною?',
    error: 'Не вдалося позначити ціль виконаною. Спробуйте ще раз.',
    completeProjectArchived: 'Проєкт цієї цілі заархівували, тому ціль не позначено виконаною.',
    reopenProjectArchived: 'Проєкт цієї цілі заархівували, тому ціль не відкрито знову.',
    changedNotCompleted: 'Цю ціль змінили в іншому місці, тому її не позначено виконаною.',
    changedNotReopened: 'Цю ціль змінили в іншому місці, тому її не відкрито знову.',
  },
} as const;
const completeTrigger = (locale: Locale = 'en') =>
  screen.getByRole('button', { name: new RegExp(`^${CT[locale].complete}$`) });
const reopenButton = (locale: Locale = 'en') =>
  screen.getByRole('button', { name: new RegExp(`^${CT[locale].reopen}`) });
const completeDialog = (locale: Locale = 'en') =>
  screen.queryByRole('dialog', { name: CT[locale].dialog });
const completeConfirm = (locale: Locale = 'en') =>
  within(screen.getByRole('dialog', { name: CT[locale].dialog })).getByRole('button', {
    name: new RegExp(`^${CT[locale].complete}`),
  });

describe('GoalStateActions lifecycle buttons (US-03-08-web AC-1, AC-4)', () => {
  it.each(['en', 'uk'] as const)(
    'renders Mark as Completed (default, circle-check), then Edit, then Archive (outline) for a Goal at 100 in %s (AC-1)',
    (locale) => {
      renderActions({ view: COMPLETABLE, locale });

      const complete = completeTrigger(locale);
      const edit = screen.getByRole('link', { name: CT[locale].edit });
      const archive = archiveButton(locale);
      expect(complete).toHaveClass(...buttonVariants({ variant: 'default' }).split(' '));
      expect(complete.querySelector('svg.lucide-circle-check')).toHaveAttribute(
        'aria-hidden',
        'true',
      );
      expect(archive).toHaveClass(...buttonVariants({ variant: 'outline' }).split(' '));
      expect(
        complete.compareDocumentPosition(edit) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      expect(edit.compareDocumentPosition(archive) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(completeDialog(locale)).toBeNull();
    },
  );

  it.each(['en', 'uk'] as const)(
    'renders Reopen Goal (outline, rotate-ccw), then Edit, then Archive for a Completed Goal in %s (AC-4)',
    (locale) => {
      renderActions({ view: COMPLETED, locale });

      const reopen = reopenButton(locale);
      const edit = screen.getByRole('link', { name: CT[locale].edit });
      expect(reopen).toHaveClass(...buttonVariants({ variant: 'outline' }).split(' '));
      expect(reopen.querySelector('svg.lucide-rotate-ccw')).toHaveAttribute('aria-hidden', 'true');
      expect(reopen.compareDocumentPosition(edit) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(
        edit.compareDocumentPosition(archiveButton(locale)) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      expect(screen.queryByRole('button', { name: new RegExp(CT[locale].complete) })).toBeNull();
    },
  );

  it.each([
    ['below 100', BELOW_100],
    ['archived', { ...ARCHIVED, progress: 100 }],
    ['under an archived Project', { ...PROJECT_ARCHIVED, progress: 100 }],
  ])(
    'offers neither Mark as Completed nor Reopen Goal for an Active Goal %s (AC-1, AC-4)',
    (_n, view) => {
      renderActions({ view });

      expect(screen.queryByRole('button', { name: CT.en.complete })).toBeNull();
      expect(screen.queryByRole('button', { name: CT.en.reopen })).toBeNull();
    },
  );

  it('offers no Reopen Goal for a Completed Goal that is archived or under an archived Project (AC-4)', () => {
    renderActions({ view: COMPLETED_PROJECT_ARCHIVED });

    expect(screen.queryByRole('button', { name: CT.en.reopen })).toBeNull();
  });
});

describe('GoalStateActions Complete dialog (US-03-08-web AC-2, AC-3)', () => {
  it('opens the dialog on Mark as Completed, with focus on Cancel, and sends nothing (AC-2)', async () => {
    const { user } = renderActions({ view: COMPLETABLE });

    await user.click(completeTrigger());

    await ready();

    expect(completeDialog()).toBeVisible();
    expect(cancel()).toHaveFocus();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ['Cancel', (user: ReturnType<typeof userEvent.setup>) => user.click(cancel())],
    ['Esc', (user: ReturnType<typeof userEvent.setup>) => user.keyboard('{Escape}')],
    ['a click outside', (user: ReturnType<typeof userEvent.setup>) => user.click(document.body)],
  ])(
    'closes on %s, sends nothing and returns focus to Mark as Completed (AC-2)',
    async (_n, close) => {
      const { user } = renderActions({ view: COMPLETABLE });
      await user.click(completeTrigger());
      await ready();

      await close(user);

      await waitFor(() => expect(completeDialog()).toBeNull());
      expect(fetchMock).not.toHaveBeenCalled();
      expect(refresh).not.toHaveBeenCalled();
      expect(completeTrigger()).toHaveFocus();
    },
  );

  it('wraps Tab and Shift+Tab inside the dialog (pattern 12, AC-2)', async () => {
    const { user } = renderActions({ view: COMPLETABLE });
    await user.click(completeTrigger());
    await ready();
    await waitFor(() => expect(cancel()).toHaveFocus());

    await user.tab();
    expect(completeConfirm()).toHaveFocus();
    await user.tab();
    expect(cancel()).toHaveFocus();
    await user.tab({ shift: true });
    expect(completeConfirm()).toHaveFocus();
  });

  it('hides everything outside the dialog from assistive technology and pulls the focus back (pattern 12, AC-2)', async () => {
    const { user } = renderActions({ view: COMPLETABLE });
    const outside = completeTrigger();
    const title = heading();
    await user.click(outside);

    await waitFor(() => expect(outside.closest('[aria-hidden="true"]')).not.toBeNull());
    expect(title.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(
      screen.getByRole('dialog', { name: CT.en.dialog }).closest('[aria-hidden="true"]'),
    ).toBeNull();

    act(() => outside.focus());
    await waitFor(() =>
      expect(screen.getByRole('dialog')).toContainElement(document.activeElement as HTMLElement),
    );
  });

  it('shows the dialog in uk with the Goal name as stored (AC-2, AC-10)', async () => {
    const { user } = renderActions({ view: COMPLETABLE, locale: 'uk' });

    await user.click(completeTrigger('uk'));

    await ready();

    expect(completeDialog('uk')).toBeVisible();
    expect(screen.getByRole('dialog')).toHaveAccessibleDescription(/Run a marathon/);
  });
});

describe('GoalStateActions Complete confirm (US-03-08-web AC-3, AC-6, AC-7, AC-8)', () => {
  it('POSTs the complete route; the dialog stays open and non-closable until the re-read ends, then shows Completed with the title focused and no toast (AC-3, AC-8)', async () => {
    fetchMock.mockResolvedValue(bff(200, { id: 'g-1' }));
    const end = holdRefresh();
    const { user, show } = renderActions({ view: COMPLETABLE });
    await user.click(completeTrigger());
    await ready();

    await user.click(completeConfirm());

    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/goals/g-1/complete');
    expect((fetchMock.mock.calls[0]?.[1] as RequestInit).method).toBe('POST');
    expect(completeConfirm()).toHaveAttribute('aria-busy', 'true');
    expect(cancel()).toHaveAttribute('aria-disabled', 'true');
    await user.click(cancel());
    await user.keyboard('{Escape}');
    await user.click(document.body);
    expect(completeDialog()).toBeVisible();

    show(COMPLETED);
    await end();

    await waitFor(() => expect(completeDialog()).toBeNull());
    expect(reopenButton()).toBeVisible();
    expect(screen.queryByRole('button', { name: CT.en.complete })).toBeNull();
    expect(heading()).toHaveFocus();
    expect(toast.getToasts()).toHaveLength(0);
  });

  it('sends one request for a second confirm click while pending (AC-8)', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const { user } = renderActions({ view: COMPLETABLE });
    await user.click(completeTrigger());
    await ready();

    await user.click(completeConfirm());
    await user.click(completeConfirm());

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each(['en', 'uk'] as const)(
    'keeps the dialog open with the %s alert and a usable confirm after a failure while the Goal still offers Complete (AC-6)',
    async (locale) => {
      fetchMock.mockResolvedValue(bff(500, { code: 'unexpected' }));
      const end = holdRefresh();
      const { user } = renderActions({ view: COMPLETABLE, locale });
      await user.click(completeTrigger(locale));
      await ready();

      await user.click(completeConfirm(locale));
      await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
      await end();

      expect(await screen.findByRole('alert')).toHaveTextContent(CT[locale].error);
      expect(completeDialog(locale)).toBeVisible();
      expect(completeConfirm(locale)).not.toHaveAttribute('aria-busy');
      expect(cancel(locale)).not.toHaveAttribute('aria-disabled');
      expect(toast.getToasts()).toHaveLength(0);
    },
  );

  it('closes the dialog, focuses the title and keeps a destructive toast when the re-read no longer offers Complete after a failure (AC-6)', async () => {
    fetchMock.mockResolvedValue(bff(500, { code: 'unexpected' }));
    const end = holdRefresh();
    const { user, show } = renderActions({ view: COMPLETABLE });
    await user.click(completeTrigger());
    await ready();

    await user.click(completeConfirm());
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    show(COMPLETED);
    await end();

    await waitFor(() => expect(completeDialog()).toBeNull());
    expect(heading()).toHaveFocus();
    expect(await screen.findByText(CT.en.error)).toBeInTheDocument();
  });

  it.each([
    ['en', 'project_archived', 'completeProjectArchived', PROJECT_ARCHIVED],
    ['uk', 'project_archived', 'completeProjectArchived', PROJECT_ARCHIVED],
    ['en', 'goal_archived', 'changedNotCompleted', ARCHIVED],
    ['uk', 'goal_archived', 'changedNotCompleted', ARCHIVED],
    ['en', 'goal_progress_below_100', 'changedNotCompleted', BELOW_100],
    ['uk', 'goal_progress_below_100', 'changedNotCompleted', BELOW_100],
  ] as const)(
    'closes the dialog, focuses the title and only then shows the %s warning toast on a 409 %s (AC-7)',
    async (locale, code, key, after) => {
      fetchMock.mockResolvedValue(bff(409, { code }));
      const end = holdRefresh();
      const { user, show } = renderActions({ view: COMPLETABLE, locale });
      await user.click(completeTrigger(locale));
      await ready();

      await user.click(completeConfirm(locale));
      await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
      expect(screen.queryByText(CT[locale][key])).toBeNull();
      expect(screen.queryByRole('alert')).toBeNull();
      show(after);
      await end();

      await waitFor(() => expect(completeDialog(locale)).toBeNull());
      expect(heading()).toHaveFocus();
      expect(await screen.findByText(CT[locale][key])).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: new RegExp(`^${CT[locale].complete}$`) }),
      ).toBeNull();
    },
  );
});

describe('GoalStateActions Reopen (US-03-08-web AC-5, AC-6, AC-7, AC-8)', () => {
  it('runs at once with no dialog, POSTs the reopen route and keeps focus on the loading button (AC-5, AC-8)', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const { user } = renderActions({ view: COMPLETED });

    await user.click(reopenButton());

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/goals/g-1/reopen');
    expect((fetchMock.mock.calls[0]?.[1] as RequestInit).method).toBe('POST');
    expect(reopenButton()).toHaveAttribute('aria-busy', 'true');
    expect(reopenButton()).toHaveFocus();
    await user.click(reopenButton());
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('shows Active again once the re-read ends, with the title focused and no toast (AC-5)', async () => {
    fetchMock.mockResolvedValue(bff(200, { id: 'g-1' }));
    const end = holdRefresh();
    const { user, show } = renderActions({ view: COMPLETED });

    await user.click(reopenButton());
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    show(COMPLETABLE);
    await end();

    await waitFor(() => expect(completeTrigger()).toBeVisible());
    expect(screen.queryByRole('button', { name: CT.en.reopen })).toBeNull();
    expect(heading()).toHaveFocus();
    expect(toast.getToasts()).toHaveLength(0);
  });

  it('shows a destructive toast and keeps Reopen Goal, not busy and focused, after a failure (AC-6)', async () => {
    fetchMock.mockResolvedValue(bff(500, { code: 'unexpected' }));
    const end = holdRefresh();
    const { user } = renderActions({ view: COMPLETED });

    await user.click(reopenButton());
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    await end();

    expect(await screen.findByText(T().unexpected)).toBeInTheDocument();
    expect(reopenButton()).not.toHaveAttribute('aria-busy');
    expect(reopenButton()).toHaveFocus();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['en', 'project_archived', 'reopenProjectArchived'],
    ['uk', 'project_archived', 'reopenProjectArchived'],
    ['en', 'goal_archived', 'changedNotReopened'],
    ['uk', 'goal_archived', 'changedNotReopened'],
  ] as const)(
    'shows the %s warning toast for a 409 %s, re-reads once and sends no second call (AC-7)',
    async (locale, code, key) => {
      fetchMock.mockResolvedValue(bff(409, { code }));
      const end = holdRefresh();
      const { user, show } = renderActions({ view: COMPLETED, locale });

      await user.click(reopenButton(locale));
      await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
      show(COMPLETED_PROJECT_ARCHIVED);
      await end();

      expect(await screen.findByText(CT[locale][key])).toBeInTheDocument();
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(heading()).toHaveFocus();
    },
  );

  it('does not mark Reopen Goal busy while an Archive call of a Completed Goal is pending (plan F4)', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const { user } = renderActions({ view: COMPLETED });
    await user.click(archiveButton());
    await ready();

    await user.click(confirm());

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(screen.getByText(CT.en.reopen).closest('button')).not.toHaveAttribute('aria-busy');
  });
});

type Kind = {
  name: string;
  view: View;
  after: View;
  trigger: (locale?: Locale) => HTMLElement;
  path: string;
  post: string;
};
const KINDS: Kind[] = [
  {
    name: 'Archive',
    view: ACTIVE,
    after: ARCHIVED,
    trigger: archiveButton,
    path: '/api/focus/impact/goal-archive/g-1',
    post: '/api/goals/g-1/archive',
  },
  {
    name: 'Mark as Completed',
    view: COMPLETABLE,
    after: COMPLETED,
    trigger: completeTrigger,
    path: '/api/focus/impact/goal-completion/g-1',
    post: '/api/goals/g-1/complete',
  },
];

describe('GoalStateActions impact read (US-06-21-web AC-3, AC-5, AC-6)', () => {
  it.each(KINDS)(
    'reads the weeks once on opening %s, then confirms with one POST and no second read (AC-6)',
    async ({ view, after, trigger, path, post }) => {
      fetchMock.mockResolvedValue(bff(200, { id: 'g-1' }));
      const end = holdRefresh();
      const { user, show } = renderActions({ view });
      await user.click(trigger());
      await ready();
      expect(impactMock).toHaveBeenCalledExactlyOnceWith(path);
      expect(fetchMock).not.toHaveBeenCalled();

      await user.click(lastButton());

      await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(fetchMock.mock.calls[0]?.[0]).toBe(post);
      expect((fetchMock.mock.calls[0]?.[1] as RequestInit).method).toBe('POST');
      expect(impactMock).toHaveBeenCalledTimes(1);
      show(after);
      await end();
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      expect(toast.getToasts()).toHaveLength(0);
    },
  );

  it.each(KINDS)('reads again on a second opening of %s (AC-3)', async ({ view, trigger }) => {
    const { user } = renderActions({ view });
    await user.click(trigger());
    await ready();
    await user.click(cancel());
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    await user.click(trigger());
    await ready();

    expect(impactMock).toHaveBeenCalledTimes(2);
  });

  it.each(
    KINDS.flatMap((kind) =>
      ['loading', 'failed'].flatMap((state) =>
        ['Cancel', 'Esc', 'a click outside'].map(
          (closer) => [kind.name, closer, state, kind] as const,
        ),
      ),
    ),
  )(
    '%s: closes on %s while the read is %s, sends no POST and returns focus to the opening button (AC-5)',
    async (_name, closer, state, kind) => {
      if (state === 'loading') impactMock.mockReturnValue(new Promise(() => {}));
      else impactMock.mockResolvedValue(bff(500, { code: 'unexpected' }));
      const { user } = renderActions({ view: kind.view });
      await user.click(kind.trigger());
      if (state === 'failed') await screen.findByRole('alert');
      else await waitFor(() => expect(impactMock).toHaveBeenCalledTimes(1));

      if (closer === 'Cancel') await user.click(cancel());
      else if (closer === 'Esc') await user.keyboard('{Escape}');
      else await user.click(document.body);

      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      expect(fetchMock).not.toHaveBeenCalled();
      expect(refresh).not.toHaveBeenCalled();
      expect(kind.trigger()).toHaveFocus();
    },
  );

  it('keeps the dialog open with the action alert and no toast when the POST is not answered, while the action is still offered (AC-6)', async () => {
    fetchMock.mockRejectedValue(new TypeError('network'));
    const end = holdRefresh();
    const { user } = renderActions();
    await user.click(archiveButton());
    await ready();

    await user.click(confirm());
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    await end();

    expect(await screen.findByRole('alert')).toHaveTextContent(T().error);
    expect(dialog()).toBeVisible();
    expect(toast.getToasts()).toHaveLength(0);
    expect(impactMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

/** The toast's own dismiss button is not an action of the page. */
const actionButtons = () =>
  screen.queryAllByRole('button').filter((button) => !button.closest('[data-sonner-toaster]'));

describe('GoalStateActions re-read lands on a Goal archived with its Project (AC-1)', () => {
  it.each([
    ['Archive', ACTIVE, archiveButton, T().archiveProjectArchived],
    ['Mark as Completed', COMPLETABLE, completeTrigger, CT.en.completeProjectArchived],
  ] as const)(
    '%s answered 409 project_archived: closes the dialog, leaves no button, focuses the title and shows the toast (AC-1)',
    async (_name, view, trigger, toastText) => {
      fetchMock.mockResolvedValue(bff(409, { code: 'project_archived' }));
      const end = holdRefresh();
      const { user, show } = renderActions({ view });
      await user.click(trigger());
      await ready();

      await user.click(lastButton());
      await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
      show(WITH_PROJECT);
      await end();

      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      expect(actionButtons()).toHaveLength(0);
      expect(heading()).toHaveFocus();
      expect(await screen.findByText(toastText)).toBeInTheDocument();
    },
  );

  it('Reopen answered 409 project_archived: leaves no button, focuses the title and shows the toast (AC-1)', async () => {
    fetchMock.mockResolvedValue(bff(409, { code: 'project_archived' }));
    const end = holdRefresh();
    const { user, show } = renderActions({ view: COMPLETED });

    await user.click(reopenButton());
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    show(WITH_PROJECT);
    await end();

    expect(await screen.findByText(CT.en.reopenProjectArchived)).toBeInTheDocument();
    expect(actionButtons()).toHaveLength(0);
    expect(heading()).toHaveFocus();
  });

  it('Restore answered 500: focuses the title because Restore Goal is gone, with the destructive toast (AC-1)', async () => {
    fetchMock.mockResolvedValue(bff(500, { code: 'unexpected' }));
    const end = holdRefresh();
    const { user, show } = renderActions({ view: ARCHIVED });

    await user.click(restoreButton());
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    show(WITH_PROJECT);
    await end();

    expect(await screen.findByText(T().unexpected)).toBeInTheDocument();
    expect(actionButtons()).toHaveLength(0);
    expect(heading()).toHaveFocus();
  });
});
