import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { formatPercent, getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';
import type { UpdateProgressGoal } from '../../types';
import { UpdateProgressDialog } from './update-progress-dialog';
import { UpdateProgressTrigger } from './update-progress-trigger';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh, push: vi.fn(), replace: vi.fn() }),
}));

const fetchMock = vi.fn<typeof fetch>();
const goal: UpdateProgressGoal = {
  id: 'g-1',
  name: 'Run a marathon',
  projectName: 'Health Plan',
  progress: 40,
  version: 3,
  canUpdate: true,
};
const newer = (over: Partial<UpdateProgressGoal> = {}): UpdateProgressGoal => ({
  ...goal,
  progress: 55,
  version: 4,
  ...over,
});
const bff = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });
const answer = (status: number, code: string) =>
  fetchMock.mockImplementation(async () => bff(status, { code }));

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

type PageProps = { current: UpdateProgressGoal };
function Page({ current }: PageProps) {
  return (
    <UpdateProgressDialog goal={current}>
      <main>
        <h1 id="page-title" tabIndex={-1}>
          Goal Details
        </h1>
        <UpdateProgressTrigger />
      </main>
    </UpdateProgressDialog>
  );
}

/** The real owner, form and leave guard; only `fetch` and the router are faked. */
function renderDialog(locale: Locale = 'en') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const ui = (current: UpdateProgressGoal) => (
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <LeaveGuardProvider>
        <QueryClientProvider client={client}>
          <Page current={current} />
        </QueryClientProvider>
      </LeaveGuardProvider>
    </I18nProvider>
  );
  const view = render(ui(goal));
  return {
    locale,
    user: userEvent.setup({ pointerEventsCheck: 0 }),
    rerender: (next: UpdateProgressGoal) => view.rerender(ui(next)),
  };
}
type Harness = ReturnType<typeof renderDialog>;

/**
 * A page re-read the test holds: `router.refresh()` returns a promise, as `useStaleEdit` specs
 * do. When it settles, Next has replaced the history entry (the Back marker is gone) and the
 * Goal prop is the fresh one.
 */
const held: { resolve: () => void }[] = [];
function holdReread(harness: Harness) {
  const reread = deferred();
  held.push(reread);
  refresh.mockImplementationOnce(() => reread.promise);
  return {
    finish: (next?: UpdateProgressGoal) =>
      act(async () => {
        window.history.replaceState({ __NA: true }, '');
        if (next) harness.rerender(next);
        reread.resolve();
      }),
  };
}

const TEXT = {
  en: {
    title: 'Update Progress',
    slider: 'New progress',
    field: 'New progress, percent',
    note: /^Note/,
    save: /Save Progress/,
    reload: /Reload Current Progress/,
    staleTitle: 'Progress was changed somewhere else',
    outdated: 'Outdated',
    lockedTitle: "This goal's progress can no longer be updated",
    lockedText:
      'The goal was completed or archived, or its project was archived. Your change was not saved.',
    saveFailed: "Couldn't save the progress. Try again.",
    close: 'Close',
    cancel: 'Cancel',
  },
  uk: {
    title: 'Оновити прогрес',
    slider: 'Новий прогрес',
    field: 'Новий прогрес, відсотки',
    note: /^Нотатка/,
    save: /Зберегти прогрес/,
    reload: /Завантажити поточний прогрес/,
    staleTitle: 'Прогрес змінили в іншому місці',
    outdated: 'Застаріле',
    lockedTitle: 'Прогрес цієї цілі більше не можна оновити',
    lockedText: 'Ціль виконано чи архівовано або її проєкт архівовано. Вашу зміну не збережено.',
    saveFailed: 'Не вдалося зберегти прогрес. Спробуйте ще раз.',
    close: 'Закрити',
    cancel: 'Скасувати',
  },
} as const;
const t = (locale: Locale) => TEXT[locale];

const dialog = (locale: Locale = 'en') => screen.getByRole('dialog', { name: t(locale).title });
const inDialog = (locale: Locale = 'en') => within(dialog(locale));
const slider = (locale: Locale = 'en') =>
  inDialog(locale).getByRole('slider', { name: t(locale).slider }) as HTMLInputElement;
const field = (locale: Locale = 'en') =>
  inDialog(locale).getByRole('textbox', { name: t(locale).field }) as HTMLInputElement;
const noteField = (locale: Locale = 'en') =>
  inDialog(locale).getByRole('textbox', { name: t(locale).note }) as HTMLTextAreaElement;
const save = (locale: Locale = 'en') =>
  inDialog(locale).getByRole('button', { name: t(locale).save });
const cancel = () => inDialog().getByRole('button', { name: 'Cancel' });
const reloadButton = (locale: Locale = 'en') =>
  inDialog(locale).getByRole('button', { name: t(locale).reload });
const closeButtons = (locale: Locale = 'en') =>
  inDialog(locale).getAllByRole('button', { name: t(locale).close });
const wrapper = (el: HTMLElement) => {
  const parent = el.parentElement;
  if (!parent) throw new Error('The control has no wrapper');
  return parent;
};
const unsaved = () => screen.queryByRole('dialog', { name: 'Unsaved changes' });
const gone = () => waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
const pageTitle = () => screen.getByRole('heading', { name: 'Goal Details' });
const percent = (locale: Locale, value: number) => formatPercent(locale, value);
const lastAlert = () => screen.getByRole('alert');
const bodyOf = (call = 0) =>
  JSON.parse((fetchMock.mock.calls[call]?.[1] as RequestInit).body as string) as Record<
    string,
    unknown
  >;
const browserBack = () =>
  act(async () => {
    window.history.replaceState({}, '');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });

async function open({ user, locale }: Harness) {
  await user.click(screen.getByRole('button', { name: t(locale).title }));
  await waitFor(() => expect(slider(locale)).toHaveFocus());
}
async function typeValue({ user, locale }: Harness, text: string) {
  await user.clear(field(locale));
  await user.type(field(locale), text);
}

/** Opens, types 70 and a Note, presses Save; the 409 answer and the held re-read follow. */
async function pressSave(
  harness: Harness,
  { note = 'Long run', code = 'stale_write' }: { note?: string; code?: string } = {},
) {
  answer(409, code);
  const reread = holdReread(harness);
  await open(harness);
  await typeValue(harness, '70');
  if (note) await harness.user.type(noteField(harness.locale), note);
  await harness.user.click(save(harness.locale));
  return reread;
}
async function reachStale(harness: Harness, options?: { note?: string }) {
  const reread = await pressSave(harness, options);
  await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
  await reread.finish(newer());
  await screen.findByRole('button', { name: t(harness.locale).reload });
}
async function reload(
  harness: Harness,
  next: UpdateProgressGoal = newer({ progress: 60, version: 5 }),
) {
  const reread = holdReread(harness);
  await harness.user.click(reloadButton(harness.locale));
  await reread.finish(next);
  return reread;
}

let backSpy: ReturnType<typeof vi.spyOn>;
beforeEach(async () => {
  // A dialog left open by the previous test reports its close-autofocus in a timeout after cleanup.
  await new Promise((resolve) => setTimeout(resolve));
  fetchMock.mockReset().mockImplementation(async () => bff(200, { id: 'g-1' }));
  refresh.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  window.history.replaceState({}, '');
  backSpy = vi.spyOn(window.history, 'back');
});
afterEach(async () => {
  // A re-read the test left pending would keep every later transition of the file pending too.
  await act(async () => held.splice(0).forEach((reread) => reread.resolve()));
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Update Progress stale answer (US-05-03-web AC-1, AC-4)', () => {
  it('stays open and busy while the page is re-read, with no banner yet and every close blocked', async () => {
    const harness = renderDialog();
    const reread = await pressSave(harness);
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));

    expect(save()).toHaveAttribute('aria-busy', 'true');
    expect(cancel()).toHaveAttribute('aria-disabled', 'true');
    expect(closeButtons()[0]).toHaveAttribute('aria-disabled', 'true');
    expect(screen.queryByRole('alert')).toBeNull();
    await harness.user.keyboard('{Escape}');
    await harness.user.click(document.body);
    expect(dialog()).toBeVisible();
    expect(unsaved()).toBeNull();
    await reread.finish(newer());
  });

  it('shows the warning with the re-read percentage, the outdated value and disabled controls', async () => {
    const harness = renderDialog();
    await reachStale(harness);

    const banner = lastAlert();
    expect(dialog().contains(banner)).toBe(true);
    expect(banner).toHaveTextContent(t('en').staleTitle);
    expect(banner).toHaveTextContent('The current progress is now 55%. Reload it to choose');
    expect(within(banner).getByRole('button', { name: t('en').reload })).toBeVisible();
    expect(inDialog().getByText(t('en').outdated)).toBeVisible();
    expect(inDialog().getByText('40%')).toHaveClass('line-through');
    expect(slider()).toBeDisabled();
    expect(field()).toBeDisabled();
    expect(slider().value).toBe('70');
    expect(field()).toHaveValue('70');
    expect(noteField()).toBeEnabled();
    expect(noteField()).not.toHaveAttribute('readonly');
    expect(noteField()).toHaveValue('Long run');
    expect(save()).toHaveAttribute('aria-disabled', 'true');
    expect(inDialog().queryByText(/This is the current progress/)).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('keeps the focus on Reload when the pointer presses the disabled slider or field (US-05-11-web AC-1, AC-2)', async () => {
    const harness = renderDialog();
    await reachStale(harness);
    await waitFor(() => expect(reloadButton()).toHaveFocus());

    // user-event skips mousedown inside a disabled fieldset; fireEvent reaches the handler.
    expect(fireEvent.mouseDown(wrapper(slider()))).toBe(false);
    expect(reloadButton()).toHaveFocus();
    expect(fireEvent.mouseDown(wrapper(field()))).toBe(false);
    expect(reloadButton()).toHaveFocus();
    expect(slider().parentElement).toHaveClass('in-disabled:cursor-not-allowed');
    expect(field().parentElement).toHaveClass('in-disabled:cursor-not-allowed');
    expect(field()).toHaveClass('disabled:pointer-events-none');
    expect(slider()).toHaveClass('range-slider');
    expect(slider()).toBeDisabled();
    expect(field()).toBeDisabled();
    expect(slider().previousElementSibling).toHaveClass('in-disabled:opacity-60');
  });

  it('puts the focus on Reload Current Progress', async () => {
    const harness = renderDialog();
    await reachStale(harness);

    await waitFor(() => expect(reloadButton()).toHaveFocus());
  });

  it('sends nothing for Ctrl+Enter or Enter while stale, and the Note stays editable', async () => {
    const harness = renderDialog();
    await reachStale(harness);

    await harness.user.click(noteField());
    await harness.user.type(noteField(), ' more');
    await harness.user.keyboard('{Control>}{Enter}{/Control}');
    await harness.user.click(save());

    expect(noteField()).toHaveValue('Long run more');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('shows the stale state when the page was already re-read before the stale answer', async () => {
    const harness = renderDialog();
    fetchMock.mockImplementationOnce(async () => bff(500, { code: 'unexpected' }));
    await open(harness);
    await typeValue(harness, '70');
    await harness.user.click(save());
    await screen.findByRole('alert');
    act(() => harness.rerender(newer()));
    answer(409, 'stale_write');
    const reread = holdReread(harness);

    await harness.user.click(save());
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(2));
    await reread.finish();

    expect(await screen.findByRole('button', { name: t('en').reload })).toBeVisible();
    expect(lastAlert()).toHaveTextContent('now 55%');
    expect(bodyOf(1).version).toBe(3);
  });

  it('shows the stale words in Ukrainian', async () => {
    const harness = renderDialog('uk');
    await reachStale(harness);

    expect(lastAlert()).toHaveTextContent(t('uk').staleTitle);
    expect(lastAlert()).toHaveTextContent(`Поточний прогрес тепер ${percent('uk', 55)}.`);
    expect(inDialog('uk').getByText(t('uk').outdated)).toBeVisible();
    expect(reloadButton('uk')).toBeVisible();
  });
});

describe('Update Progress unchanged re-read (US-05-03-web AC-6)', () => {
  it('shows the unexpected banner, keeps the input and enables Save again', async () => {
    const harness = renderDialog();
    const reread = await pressSave(harness);
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));

    await reread.finish({ ...goal });

    const banner = await screen.findByRole('alert');
    expect(banner).toHaveTextContent('Something went wrong. Please try again.');
    expect(dialog().contains(banner)).toBe(true);
    expect(screen.queryByRole('button', { name: t('en').reload })).toBeNull();
    expect(inDialog().queryByText(t('en').outdated)).toBeNull();
    expect(field()).toBeEnabled();
    expect(field()).toHaveValue('70');
    expect(noteField()).toHaveValue('Long run');
    expect(save()).not.toHaveAttribute('aria-disabled', 'true');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('Update Progress Reload Current Progress (US-05-03-web AC-2, AC-4)', () => {
  it('shows Reloading with the label kept while only Reload is pending', async () => {
    const harness = renderDialog();
    await reachStale(harness);
    const reread = holdReread(harness);

    await harness.user.click(reloadButton());

    expect(reloadButton()).toHaveAttribute('aria-busy', 'true');
    expect(reloadButton()).toHaveTextContent('Reload Current Progress');
    expect(cancel()).not.toHaveAttribute('aria-disabled', 'true');
    expect(refresh).toHaveBeenCalledTimes(2);
    await reread.finish(newer({ progress: 60, version: 5 }));
  });

  it('while Reloading, Cancel closes the dialog', async () => {
    const harness = renderDialog();
    await reachStale(harness);
    holdReread(harness);
    await harness.user.click(reloadButton());

    await harness.user.click(cancel());

    await gone();
    expect(unsaved()).toBeNull();
  });

  it('takes the current value, keeps the Note, clears the warning and announces the reload', async () => {
    const harness = renderDialog();
    await reachStale(harness);

    await reload(harness);

    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    expect(inDialog().queryByText(t('en').outdated)).toBeNull();
    expect(inDialog().getByText(/Current progress:/)).toHaveTextContent('60%');
    expect(slider().value).toBe('60');
    expect(slider()).toBeEnabled();
    expect(field()).toHaveValue('60');
    expect(field()).toBeEnabled();
    expect(noteField()).toHaveValue('Long run');
    expect(inDialog().getByRole('status')).toHaveTextContent('Current progress reloaded: 60%.');
    expect(save()).toHaveAttribute('aria-disabled', 'true');
    expect(inDialog().getByText(/This is the current progress/)).toBeVisible();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('puts the focus on the slider after the reload', async () => {
    const harness = renderDialog();
    await reachStale(harness);

    await reload(harness);

    await waitFor(() => expect(slider()).toHaveFocus());
  });

  it('saves a new value with the reloaded version and the kept Note', async () => {
    const harness = renderDialog();
    await reachStale(harness);
    await reload(harness);
    fetchMock.mockImplementation(async () => bff(200, { id: 'g-1' }));

    await typeValue(harness, '61');
    await harness.user.click(save());

    await gone();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(bodyOf(1)).toEqual({ progress: 61, note: 'Long run', version: 5 });
  });

  it('shows the reloaded words in Ukrainian', async () => {
    const harness = renderDialog('uk');
    await reachStale(harness);

    await reload(harness);

    await waitFor(() =>
      expect(inDialog('uk').getByRole('status')).toHaveTextContent(
        `Поточний прогрес завантажено: ${percent('uk', 60)}.`,
      ),
    );
  });

  it('stays stale on a second conflict, against the reloaded version', async () => {
    const harness = renderDialog();
    await reachStale(harness);
    await reload(harness);
    await typeValue(harness, '61');
    answer(409, 'stale_write');
    const reread = holdReread(harness);

    await harness.user.click(save());
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(3));
    await reread.finish(newer({ progress: 80, version: 6 }));

    expect(await screen.findByRole('button', { name: t('en').reload })).toBeVisible();
    expect(lastAlert()).toHaveTextContent('now 80%');
    expect(bodyOf(1).version).toBe(5);
  });
});

describe('Update Progress locked (US-05-03-web AC-3, AC-4)', () => {
  const codes = ['goal_completed', 'goal_archived', 'project_archived'];

  async function reachLocked(harness: Harness, code = 'goal_archived') {
    const reread = await pressSave(harness, { code });
    await screen.findByText(t(harness.locale).lockedTitle);
    return reread;
  }

  it.each(codes)(
    'shows one warning, disabled fields, a read-only Note and Close only for %s',
    async (code) => {
      const harness = renderDialog();
      await reachLocked(harness, code);

      const banner = lastAlert();
      expect(banner).toHaveTextContent(t('en').lockedTitle);
      expect(banner).toHaveTextContent(t('en').lockedText);
      expect(screen.getAllByRole('alert')).toHaveLength(1);
      expect(slider()).toBeDisabled();
      expect(field()).toBeDisabled();
      expect(field()).toHaveValue('70');
      expect(noteField()).toHaveAttribute('readonly');
      expect(noteField()).toHaveValue('Long run');
      expect(inDialog().queryByRole('button', { name: t('en').save })).toBeNull();
      expect(inDialog().queryByRole('button', { name: 'Cancel' })).toBeNull();
      expect(inDialog().queryByRole('button', { name: t('en').reload })).toBeNull();
      expect(closeButtons()).toHaveLength(2);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );

  it('puts the focus on the Close action', async () => {
    const harness = renderDialog();
    await reachLocked(harness);

    await waitFor(() =>
      expect(closeButtons().some((b) => b === document.activeElement)).toBe(true),
    );
    expect(document.activeElement?.closest('form')).not.toBeNull();
  });

  it('keeps the focus on Close when the pointer presses the disabled slider or field (US-05-11-web AC-1)', async () => {
    const harness = renderDialog();
    await reachLocked(harness);
    await waitFor(() =>
      expect(closeButtons().some((b) => b === document.activeElement)).toBe(true),
    );
    const focused = document.activeElement;

    expect(fireEvent.mouseDown(wrapper(slider()))).toBe(false);
    expect(document.activeElement).toBe(focused);
    expect(fireEvent.mouseDown(wrapper(field()))).toBe(false);
    expect(document.activeElement).toBe(focused);
    expect(slider().parentElement).toHaveClass('in-disabled:cursor-not-allowed');
    expect(field().parentElement).toHaveClass('in-disabled:cursor-not-allowed');
  });

  it('keeps the locked Note read-only, focusable and unchanged by typing', async () => {
    const harness = renderDialog();
    await reachLocked(harness);

    await harness.user.click(noteField());
    await harness.user.keyboard('typed');

    expect(noteField()).toHaveFocus();
    expect(noteField()).toHaveValue('Long run');
  });

  it('Ctrl+Enter from the locked Note sends nothing', async () => {
    const harness = renderDialog();
    await reachLocked(harness);
    await harness.user.click(noteField());

    await harness.user.keyboard('{Control>}{Enter}{/Control}');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(dialog()).toBeVisible();
  });

  it.each([
    ['the version the dialog sent', 3],
    ['a newer version', 4],
  ])(
    'locks when the re-read after a stale answer finds the Goal not updatable (%s)',
    async (_n, version) => {
      const harness = renderDialog();
      const reread = await pressSave(harness);
      await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));

      await reread.finish(newer({ version, canUpdate: false }));

      expect(await screen.findByText(t('en').lockedTitle)).toBeVisible();
      expect(screen.queryByRole('button', { name: t('en').reload })).toBeNull();
    },
  );

  it('locks when the Reload finds the Goal not updatable', async () => {
    const harness = renderDialog();
    await reachStale(harness);

    await reload(harness, newer({ progress: 60, version: 5, canUpdate: false }));

    expect(await screen.findByText(t('en').lockedTitle)).toBeVisible();
    expect(screen.queryByRole('button', { name: t('en').reload })).toBeNull();
    expect(noteField()).toHaveAttribute('readonly');
  });

  it('closes with Close, re-reads the page and puts the focus on the page title', async () => {
    const harness = renderDialog();
    await reachLocked(harness);
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));

    await harness.user.click(document.activeElement as HTMLElement);

    await gone();
    await waitFor(() => expect(pageTitle()).toHaveFocus());
    expect(unsaved()).toBeNull();
  });

  it('after a lifecycle 409, Close before the page re-read ends puts the focus on the page title', async () => {
    const harness = renderDialog();
    const reread = await reachLocked(harness);
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));

    await harness.user.click(document.activeElement as HTMLElement);

    await gone();
    await waitFor(() => expect(pageTitle()).toHaveFocus());
    expect(refresh).toHaveBeenCalledTimes(1);
    await reread.finish(newer({ canUpdate: false }));
    expect(pageTitle()).toHaveFocus();
  });

  it.each([
    ['Escape', (h: Harness) => h.user.keyboard('{Escape}')],
    ['an outside click', (h: Harness) => h.user.click(document.body)],
    ['the close control', (h: Harness) => h.user.click(closeButtons()[0] as HTMLElement)],
  ] as const)('closes by %s with no question, the changes being lost', async (_name, close) => {
    const harness = renderDialog();
    await reachLocked(harness);

    await close(harness);

    await gone();
    expect(unsaved()).toBeNull();
    await waitFor(() => expect(pageTitle()).toHaveFocus());
  });

  it('shows the locked words in Ukrainian', async () => {
    const harness = renderDialog('uk');
    await reachLocked(harness);

    expect(lastAlert()).toHaveTextContent(t('uk').lockedTitle);
    expect(lastAlert()).toHaveTextContent(t('uk').lockedText);
    expect(closeButtons('uk')).toHaveLength(2);
  });
});

describe('Update Progress closing a conflict (US-05-03-web AC-5, FR-050)', () => {
  const closers = [
    ['Escape', (h: Harness) => h.user.keyboard('{Escape}')],
    ['an outside click', (h: Harness) => h.user.click(document.body)],
    ['the close control', (h: Harness) => h.user.click(closeButtons()[0] as HTMLElement)],
  ] as const;

  it.each(closers)('asks Stay on Page / Discard Changes while stale, by %s', async (_n, close) => {
    const harness = renderDialog();
    await reachStale(harness);

    await close(harness);

    expect(await screen.findByRole('dialog', { name: 'Unsaved changes' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Stay on Page' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Discard Changes' })).toBeVisible();
  });

  it('Cancel never asks while stale', async () => {
    const harness = renderDialog();
    await reachStale(harness);

    await harness.user.click(cancel());

    await gone();
    expect(unsaved()).toBeNull();
  });

  it.each(closers)(
    'closes without a question after a Reload with no Note, by %s',
    async (_n, close) => {
      const harness = renderDialog();
      await reachStale(harness, { note: '' });
      await reload(harness);
      await waitFor(() => expect(slider()).toHaveFocus());

      await close(harness);

      await gone();
      expect(unsaved()).toBeNull();
    },
  );

  it.each(closers)('asks after a Reload with a kept Note, by %s', async (_n, close) => {
    const harness = renderDialog();
    await reachStale(harness);
    await reload(harness);
    await waitFor(() => expect(slider()).toHaveFocus());

    await close(harness);

    expect(await screen.findByRole('dialog', { name: 'Unsaved changes' })).toBeVisible();
  });

  it('asks after a Reload when a value other than the reloaded one is typed', async () => {
    const harness = renderDialog();
    await reachStale(harness, { note: '' });
    await reload(harness);
    await typeValue(harness, '61');

    await harness.user.keyboard('{Escape}');

    expect(await screen.findByRole('dialog', { name: 'Unsaved changes' })).toBeVisible();
  });

  it('Discard closes a stale dialog and sends nothing more', async () => {
    const harness = renderDialog();
    await reachStale(harness);
    await harness.user.keyboard('{Escape}');

    await harness.user.click(await screen.findByRole('button', { name: 'Discard Changes' }));

    await gone();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('Update Progress Back during a re-read (US-05-03-web AC-5, owner 2)', () => {
  const question = () => screen.findByRole('dialog', { name: 'Unsaved changes' });

  it('browser Back asks while the stale answer is re-read', async () => {
    const harness = renderDialog();
    const reread = await pressSave(harness);
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));

    await browserBack();

    expect(await question()).toBeVisible();
    await reread.finish(newer());
  });

  it('browser Back asks while Reloading', async () => {
    const harness = renderDialog();
    await reachStale(harness);
    const reread = holdReread(harness);
    await harness.user.click(reloadButton());

    await browserBack();

    expect(await question()).toBeVisible();
    await reread.finish(newer({ progress: 60, version: 5 }));
  });

  it('Stay after a Back during the re-read reads the page again', async () => {
    const harness = renderDialog();
    const first = await pressSave(harness);
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    await browserBack();
    await harness.user.click(await screen.findByRole('button', { name: 'Stay on Page' }));
    const second = holdReread(harness);

    await first.finish(newer());

    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole('button', { name: t('en').reload })).toBeNull();
    await second.finish(newer());
    expect(await screen.findByRole('button', { name: t('en').reload })).toBeVisible();
    expect(lastAlert()).toHaveTextContent('now 55%');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('browser Back asks while stale and after a Reload with a kept Note', async () => {
    const harness = renderDialog();
    await reachStale(harness);

    await browserBack();
    await harness.user.click(await screen.findByRole('button', { name: 'Stay on Page' }));
    await waitFor(() => expect(unsaved()).toBeNull());
    await reload(harness);
    await waitFor(() => expect(slider()).toHaveFocus());
    await browserBack();

    expect(await question()).toBeVisible();
  });

  it('after the re-read ended, Cancel takes exactly one history entry off', async () => {
    const harness = renderDialog();
    fetchMock.mockImplementation(async () => bff(500, { code: 'unexpected' }));
    const reread = holdReread(harness);
    await open(harness);
    await typeValue(harness, '70');
    await harness.user.click(save());
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    await reread.finish(newer());
    await screen.findByRole('alert');

    await harness.user.click(cancel());

    await gone();
    expect(backSpy).toHaveBeenCalledTimes(1);
  });

  it('after a locked re-read, Close takes exactly one history entry off', async () => {
    const harness = renderDialog();
    const reread = await pressSave(harness);
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    await reread.finish(newer({ canUpdate: false }));
    await screen.findByText(t('en').lockedTitle);

    await harness.user.click(document.activeElement as HTMLElement);

    await gone();
    expect(backSpy).toHaveBeenCalledTimes(1);
  });
});

describe('Update Progress refused for another reason (US-05-03-web AC-7)', () => {
  it.each([
    ['a 409 week_finalized', () => bff(409, { code: 'week_finalized' })],
    ['a 409 with an unknown code', () => bff(409, { code: 'something_else' })],
    ['a 500', () => bff(500, { code: 'unexpected' })],
    ['a network error', () => Promise.reject(new TypeError('network'))],
    ['a timeout', () => Promise.reject(new DOMException('slow', 'TimeoutError'))],
  ])(
    'shows the save failure with the input kept, no stale or locked state, after %s',
    async (_name, make) => {
      fetchMock.mockImplementation(async () => make());
      const harness = renderDialog();
      await open(harness);
      await typeValue(harness, '70');
      await harness.user.type(noteField(), 'Long run');

      await harness.user.click(save());

      expect(await screen.findByRole('alert')).toHaveTextContent(t('en').saveFailed);
      expect(screen.queryByRole('button', { name: t('en').reload })).toBeNull();
      expect(screen.queryByText(t('en').lockedTitle)).toBeNull();
      expect(inDialog().queryByText(t('en').outdated)).toBeNull();
      expect(field()).toBeEnabled();
      expect(field()).toHaveValue('70');
      expect(noteField()).toHaveValue('Long run');
      expect(save()).toBeEnabled();
      await act(() => new Promise((done) => setTimeout(done, 50)));
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );
});
