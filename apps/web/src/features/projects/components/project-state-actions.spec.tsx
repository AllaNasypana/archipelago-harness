import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { buttonVariants } from '@/components/ui/button-variants';
import { Toaster } from '@/components/ui/toaster';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { ProjectStateActions } from './project-state-actions';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn(), refresh }) }));

const fetchMock = vi.fn<typeof fetch>();
type Status = 'active' | 'archived';

const bff = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });
const TEXTS = {
  en: {
    archive: 'Archive',
    restore: 'Restore',
    cancel: 'Cancel',
    confirm: 'Archive Project',
    dialog: 'Archive this project?',
    error: "Couldn't archive the project. Try again.",
    restored: 'Project restored',
  },
  uk: {
    archive: 'Архівувати',
    restore: 'Відновити',
    cancel: 'Скасувати',
    confirm: 'Архівувати проєкт',
    dialog: 'Архівувати цей проєкт?',
    error: 'Не вдалося архівувати проєкт. Спробуйте ще раз.',
    restored: 'Проєкт відновлено',
  },
} as const;

let client = new QueryClient();
const tree = (status: Status, locale: Locale) => (
  <I18nProvider locale={locale} messages={getMessages(locale)}>
    <LeaveGuardProvider>
      <QueryClientProvider client={client}>
        <h1 id="project-title" tabIndex={-1}>
          Health Plan
        </h1>
        <ProjectStateActions id="p-1" name="Health Plan" status={status} />
      </QueryClientProvider>
      <Toaster />
    </LeaveGuardProvider>
  </I18nProvider>
);
function renderActions({
  status = 'active',
  locale = 'en',
}: { status?: Status; locale?: Locale } = {}) {
  const view = render(tree(status, locale));
  return {
    user: userEvent.setup({ pointerEventsCheck: 0 }),
    showStatus: (next: Status) => view.rerender(tree(next, locale)),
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

function holdRefresh() {
  let finish = () => {};
  refresh.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));
  return () => act(async () => finish());
}

beforeEach(() => {
  client = new QueryClient();
  fetchMock.mockReset();
  refresh.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(async () => {
  vi.unstubAllGlobals();
  act(() => {
    toast.dismiss();
  });
  await waitFor(() => expect(toast.getToasts()).toHaveLength(0));
});

describe('ProjectStateActions per status (AC-1, AC-7)', () => {
  it.each(['en', 'uk'] as const)(
    'offers only an outline Archive button for an Active Project in %s, with no dialog',
    (locale) => {
      renderActions({ locale });

      expect(archiveButton(locale)).toHaveClass(
        ...buttonVariants({ variant: 'outline' }).split(' '),
      );
      expect(archiveButton(locale).querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
      expect(screen.queryByRole('button', { name: new RegExp(T(locale).restore) })).toBeNull();
      expect(dialog(locale)).toBeNull();
    },
  );

  it.each(['en', 'uk'] as const)(
    'offers only a primary Restore button for an Archived Project in %s',
    (locale) => {
      renderActions({ status: 'archived', locale });

      expect(restoreButton(locale)).toHaveClass(
        ...buttonVariants({ variant: 'default' }).split(' '),
      );
      expect(screen.getAllByRole('button')).toHaveLength(1);
      expect(dialog(locale)).toBeNull();
    },
  );
});

describe('ProjectStateActions Archive dialog (AC-1, AC-2)', () => {
  it('opens the dialog on Archive, with focus on Cancel, and sends nothing (AC-1)', async () => {
    const { user } = renderActions();

    await user.click(archiveButton());

    expect(dialog()).toBeVisible();
    expect(cancel()).toHaveFocus();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('opens by keyboard with Enter and with Space (AC-7)', async () => {
    const { user } = renderActions();
    archiveButton().focus();

    await user.keyboard('{Enter}');
    expect(dialog()).toBeVisible();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(dialog()).toBeNull());
    archiveButton().focus();
    await user.keyboard(' ');

    expect(dialog()).toBeVisible();
  });

  it.each([
    ['Cancel', (user: ReturnType<typeof userEvent.setup>) => user.click(cancel())],
    ['Esc', (user: ReturnType<typeof userEvent.setup>) => user.keyboard('{Escape}')],
    ['a click outside', (user: ReturnType<typeof userEvent.setup>) => user.click(document.body)],
  ])('closes on %s, sends nothing and returns focus to Archive (AC-2)', async (_name, close) => {
    const { user } = renderActions();
    await user.click(archiveButton());

    await close(user);

    await waitFor(() => expect(dialog()).toBeNull());
    expect(fetchMock).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
    expect(archiveButton()).toHaveFocus();
  });
});

describe('ProjectStateActions Archive dialog focus trap (US-00-15-web AC-4)', () => {
  const dialogContent = () => screen.getByRole('dialog', { name: T().dialog });
  it('wraps Tab from Archive to Cancel and Shift+Tab from Cancel to Archive (AC-4)', async () => {
    const { user } = renderActions();
    await user.click(archiveButton());
    await waitFor(() => expect(cancel()).toHaveFocus());

    await user.tab();
    expect(confirm()).toHaveFocus();
    await user.tab();
    expect(cancel()).toHaveFocus();
    await user.tab({ shift: true });
    expect(confirm()).toHaveFocus();
    await user.tab({ shift: true });
    expect(cancel()).toHaveFocus();
  });

  it('hides everything outside the dialog from assistive technology (AC-4)', async () => {
    const { user } = renderActions();
    const outside = archiveButton();
    const title = heading();
    await user.click(outside);

    await waitFor(() => expect(outside.closest('[aria-hidden="true"]')).not.toBeNull());
    expect(title.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(document.body).not.toHaveAttribute('aria-hidden');
    expect(dialogContent().closest('[aria-hidden="true"]')).toBeNull();
    expect(screen.queryByRole('button', { name: T().archive })).toBeNull();
  });

  it('does not keep the focus on a control outside the dialog (AC-4)', async () => {
    const { user } = renderActions();
    const outside = archiveButton();
    await user.click(outside);
    await waitFor(() => expect(cancel()).toHaveFocus());

    act(() => outside.focus());

    await waitFor(() =>
      expect(dialogContent()).toContainElement(document.activeElement as HTMLElement),
    );
    expect(outside).not.toHaveFocus();
  });
});

describe('ProjectStateActions Archive confirm (AC-3)', () => {
  it('POSTs the archive route; the dialog stays open and non-closable until the re-read ends (AC-2, AC-3)', async () => {
    fetchMock.mockResolvedValue(bff(200, { id: 'p-1' }));
    const end = holdRefresh();
    const { user, showStatus } = renderActions();
    await user.click(archiveButton());

    await user.click(confirm());

    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/projects/p-1/archive');
    expect((fetchMock.mock.calls[0]?.[1] as RequestInit).method).toBe('POST');
    expect(confirm()).toHaveAttribute('aria-busy', 'true');
    expect(cancel()).toHaveAttribute('aria-disabled', 'true');
    await user.click(cancel());
    await user.keyboard('{Escape}');
    await user.click(document.body);
    expect(dialog()).toBeVisible();

    showStatus('archived');
    await end();

    await waitFor(() => expect(dialog()).toBeNull());
    expect(restoreButton()).toBeVisible();
    expect(screen.queryByRole('button', { name: /^Archive$/ })).toBeNull();
    expect(heading()).toHaveFocus();
    expect(screen.queryByText(T().restored)).toBeNull();
    expect(toast.getToasts()).toHaveLength(0);
  });

  it('sends one request for a second confirm click while pending (AC-3)', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const { user } = renderActions();
    await user.click(archiveButton());

    await user.click(confirm());
    await user.click(confirm());

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each(['en', 'uk'] as const)(
    'keeps the dialog open with the %s alert and a usable confirm after a failure that leaves the Project Active (AC-3)',
    async (locale) => {
      fetchMock.mockResolvedValue(bff(500, { code: 'unexpected' }));
      const end = holdRefresh();
      const { user } = renderActions({ locale });
      await user.click(archiveButton(locale));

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

  it('closes the dialog, focuses the title and keeps a destructive toast when the re-read shows Archived after a failure (AC-3, C2)', async () => {
    fetchMock.mockResolvedValue(bff(500, { code: 'unexpected' }));
    const end = holdRefresh();
    const { user, showStatus } = renderActions();
    await user.click(archiveButton());

    await user.click(confirm());
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    showStatus('archived');
    await end();

    await waitFor(() => expect(dialog()).toBeNull());
    expect(heading()).toHaveFocus();
    expect(await screen.findByText(T().error)).toBeInTheDocument();
    expect(screen.queryByText(T().restored)).toBeNull();
  });
});

describe('ProjectStateActions Restore (AC-4)', () => {
  it('runs at once with no dialog, POSTs the restore route and keeps focus on the loading button (AC-4)', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const { user } = renderActions({ status: 'archived' });

    await user.click(restoreButton());

    expect(dialog()).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/projects/p-1/restore');
    expect((fetchMock.mock.calls[0]?.[1] as RequestInit).method).toBe('POST');
    expect(restoreButton()).toHaveAttribute('aria-busy', 'true');
    expect(restoreButton()).toHaveFocus();
    await user.click(restoreButton());
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each(['en', 'uk'] as const)(
    'shows the %s Active actions once the re-read ends, with focus on the title and no toast (AC-4)',
    async (locale) => {
      fetchMock.mockResolvedValue(bff(200, { id: 'p-1' }));
      const end = holdRefresh();
      const { user, showStatus } = renderActions({ status: 'archived', locale });

      await user.click(restoreButton(locale));
      await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
      showStatus('active');
      await end();

      await waitFor(() => expect(archiveButton(locale)).toBeVisible());
      expect(heading()).toHaveFocus();
      expect(screen.queryByText(T(locale).restored)).toBeNull();
      expect(toast.getToasts()).toHaveLength(0);
    },
  );

  it('shows a destructive toast, no success toast and the page state that comes back after a failure (AC-4)', async () => {
    fetchMock.mockResolvedValue(bff(500, { code: 'unexpected' }));
    const end = holdRefresh();
    const { user } = renderActions({ status: 'archived' });

    await user.click(restoreButton());
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    await end();

    expect(await screen.findByText('Something went wrong. Please try again.')).toBeInTheDocument();
    expect(screen.queryByText(T().restored)).toBeNull();
    expect(restoreButton()).not.toHaveAttribute('aria-busy');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('is operable by keyboard (AC-7)', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const { user } = renderActions({ status: 'archived' });
    await user.tab();

    expect(restoreButton()).toHaveFocus();
    await user.keyboard('{Enter}');

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
