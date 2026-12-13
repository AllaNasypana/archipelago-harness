import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { formatPercent, getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { GOAL_LIST_QUERY_KEY } from '@/lib/utils/goal-list-query-key';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';
import type { UpdateProgressGoal } from '../../types';
import { goalProgressEventsQueryKey } from '../../utils/goal-progress-events-query';
import { UpdateProgressDialog } from './update-progress-dialog';
import { UpdateProgressTrigger } from './update-progress-trigger';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh, push: vi.fn(), replace: vi.fn() }),
}));

const fetchMock = vi.fn<typeof fetch>();
const locationReplace = vi.fn();
const originalLocation = window.location;
const TITLE = { en: 'Update Progress', uk: 'Оновити прогрес' } as const;
const goal: UpdateProgressGoal = {
  id: 'g-1',
  name: 'Run a marathon',
  projectName: 'Health Plan',
  progress: 40,
  version: 3,
  canUpdate: true,
};
const bff = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });
const saved = () => bff(200, { id: 'g-1' });

function deferred() {
  let resolve!: (response: Response) => void;
  const promise = new Promise<Response>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

type PageProps = { current: UpdateProgressGoal; hasEmptyHistoryTrigger: boolean };
function Page({ current, hasEmptyHistoryTrigger }: PageProps) {
  return (
    <UpdateProgressDialog goal={current}>
      <main>
        <h1 id="page-title" tabIndex={-1}>
          Goal Details
        </h1>
        <UpdateProgressTrigger />
        {hasEmptyHistoryTrigger ? <UpdateProgressTrigger isEmptyHistory /> : null}
        <a href="#top">Outside link</a>
      </main>
    </UpdateProgressDialog>
  );
}

/** The real owner, triggers, form and leave guard; only `fetch` and the router are faked. */
function renderDialog({
  locale = 'en',
  current = goal,
  hasEmptyHistoryTrigger = false,
}: { locale?: Locale; current?: UpdateProgressGoal; hasEmptyHistoryTrigger?: boolean } = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  const ui = (props: PageProps) => (
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <LeaveGuardProvider>
        <QueryClientProvider client={client}>
          <Page {...props} />
        </QueryClientProvider>
      </LeaveGuardProvider>
    </I18nProvider>
  );
  const view = render(ui({ current, hasEmptyHistoryTrigger }));
  return {
    locale,
    user: userEvent.setup({ pointerEventsCheck: 0 }),
    invalidate,
    reread: (next: UpdateProgressGoal) =>
      view.rerender(ui({ current: next, hasEmptyHistoryTrigger })),
  };
}
type Harness = ReturnType<typeof renderDialog>;

const dialog = (locale: Locale = 'en') => screen.getByRole('dialog', { name: TITLE[locale] });
const inDialog = (locale: Locale = 'en') => within(dialog(locale));
const opener = (locale: Locale = 'en', index = 0) =>
  screen.getAllByRole('button', { name: TITLE[locale] })[index] as HTMLElement;
const slider = (locale: Locale = 'en') =>
  inDialog(locale).getByRole('slider', {
    name: locale === 'en' ? 'New progress' : 'Новий прогрес',
  }) as HTMLInputElement;
const field = (locale: Locale = 'en') =>
  inDialog(locale).getByRole('textbox', {
    name: locale === 'en' ? 'New progress, percent' : 'Новий прогрес, відсотки',
  }) as HTMLInputElement;
const noteField = (locale: Locale = 'en') =>
  inDialog(locale).getByRole('textbox', {
    name: locale === 'en' ? /^Note/ : /^Нотатка/,
  }) as HTMLTextAreaElement;
const save = (locale: Locale = 'en') =>
  inDialog(locale).getByRole('button', {
    name: locale === 'en' ? /Save Progress/ : /Зберегти прогрес/,
  });
const cancel = (locale: Locale = 'en') =>
  inDialog(locale).getByRole('button', { name: locale === 'en' ? 'Cancel' : 'Скасувати' });
const closeControl = () => inDialog().getByRole('button', { name: 'Close' });
const unsaved = () => screen.queryByRole('dialog', { name: 'Unsaved changes' });
const gone = () => waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
const setSlider = (value: string, locale: Locale = 'en') =>
  fireEvent.change(slider(locale), { target: { value } });
const bodyOf = (call = 0) =>
  JSON.parse((fetchMock.mock.calls[call]?.[1] as RequestInit).body as string) as Record<
    string,
    unknown
  >;

async function open({ user }: Pick<Harness, 'user'>, locale: Locale = 'en', index = 0) {
  await user.click(opener(locale, index));
  await waitFor(() => expect(slider(locale)).toHaveFocus());
}
async function replaceText({ user }: Pick<Harness, 'user'>, text: string) {
  await user.clear(field());
  if (text !== '') await user.type(field(), text);
}

beforeEach(async () => {
  // A dialog left open by the previous test reports its close-autofocus in a timeout after cleanup.
  await new Promise((resolve) => setTimeout(resolve));
  fetchMock.mockReset().mockImplementation(async () => saved());
  refresh.mockReset();
  locationReplace.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: { ...originalLocation, href: originalLocation.href, replace: locationReplace },
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  Object.defineProperty(window, 'location', { configurable: true, value: originalLocation });
});

describe('UpdateProgressDialog opening (US-05-02-web AC-2)', () => {
  it.each(['en', 'uk'] as const)(
    'opens from the button without a URL change, titled and wired as a dialog in %s',
    async (locale) => {
      const hrefBefore = window.location.href;
      const harness = renderDialog({ locale });

      await open(harness, locale);

      expect(dialog(locale)).toBeVisible();
      expect(window.location.href).toBe(hrefBefore);
      expect(locationReplace).not.toHaveBeenCalled();
      expect(screen.getByRole('dialog')).toHaveAttribute('aria-modal', 'true');
    },
  );

  it('opens from either of the two buttons', async () => {
    const harness = renderDialog({ hasEmptyHistoryTrigger: true });

    for (const index of [0, 1]) {
      await open(harness, 'en', index);
      expect(dialog()).toBeVisible();
      await harness.user.click(cancel());
      await gone();
    }
  });

  it.each(['en', 'uk'] as const)(
    'shows the Goal with its Project and the current percentage in %s',
    async (locale) => {
      const harness = renderDialog({ locale });
      await open(harness, locale);

      const group = within(
        inDialog(locale).getByRole('group', { name: locale === 'en' ? 'Goal' : 'Ціль' }),
      );
      expect(group.getByText('Run a marathon')).toBeVisible();
      expect(inDialog(locale).getByText('Health Plan')).toBeVisible();
      expect(
        inDialog(locale).getByText(locale === 'en' ? /Current progress:/ : /Поточний прогрес:/),
      ).toHaveTextContent(formatPercent(locale, 40));
    },
  );

  it.each(['en', 'uk'] as const)(
    'shows New progress as a 0 to 100 slider and a numeric field, both at 40, with the Note and its counter in %s',
    async (locale) => {
      const harness = renderDialog({ locale });
      await open(harness, locale);

      expect(slider(locale)).toHaveAttribute('type', 'range');
      expect(slider(locale)).toHaveAttribute('min', '0');
      expect(slider(locale)).toHaveAttribute('max', '100');
      expect(slider(locale)).toHaveAttribute('step', '1');
      expect(slider(locale).value).toBe('40');
      expect(field(locale)).toHaveValue('40');
      expect(field(locale)).toHaveAttribute('inputmode', 'numeric');
      expect(noteField(locale)).toHaveValue('');
      expect(noteField(locale)).toHaveAttribute(
        'placeholder',
        locale === 'en' ? 'What changed?' : 'Що змінилося?',
      );
      expect(inDialog(locale).getByText('0 / 500')).toBeVisible();
      expect(save(locale)).toBeEnabled();
      expect(
        inDialog(locale).getByRole('button', { name: locale === 'en' ? 'Close' : 'Закрити' }),
      ).toBeVisible();
    },
  );

  it('puts the first focus on the slider', async () => {
    const harness = renderDialog();

    await harness.user.click(opener());

    await waitFor(() => expect(slider()).toHaveFocus());
  });

  it('moves the slider for a valid typed value and keeps the last valid value for invalid text', async () => {
    const harness = renderDialog();
    await open(harness);

    await replaceText(harness, '70');
    expect(slider().value).toBe('70');
    await harness.user.type(field(), '5');
    expect(field()).toHaveValue('705');
    expect(slider().value).toBe('70');
    await replaceText(harness, 'abc');
    expect(slider().value).toBe('70');
    await replaceText(harness, '');
    expect(slider().value).toBe('70');
    // Typed one key at a time, "101" is 1, 10 and then 101: the last valid value is 10.
    await replaceText(harness, '101');
    expect(slider().value).toBe('10');
    await replaceText(harness, '0');
    expect(slider().value).toBe('0');
    await replaceText(harness, '100');
    expect(slider().value).toBe('100');
  });

  it('replaces the text when the slider moves', async () => {
    const harness = renderDialog();
    await open(harness);
    await replaceText(harness, 'abc');

    setSlider('25');

    expect(field()).toHaveValue('25');
    expect(slider().value).toBe('25');
  });

  it('counts the Note against 500', async () => {
    const harness = renderDialog();
    await open(harness);

    await harness.user.type(noteField(), 'abc');

    expect(inDialog().getByText('3 / 500')).toBeVisible();
  });

  it('wraps Tab and Shift+Tab around slider, field, Note, Cancel, Save Progress and Close', async () => {
    const harness = renderDialog();
    await open(harness);

    const order = [field(), noteField(), cancel(), save(), closeControl(), slider()];
    for (const control of order) {
      await harness.user.tab();
      expect(control).toHaveFocus();
    }
    await harness.user.tab({ shift: true });
    expect(closeControl()).toHaveFocus();
    await harness.user.tab({ shift: true });
    expect(save()).toHaveFocus();
  });

  it('hides the page behind the dialog and pulls the focus back from an outside control', async () => {
    const harness = renderDialog();
    await open(harness);
    const outside = screen.getByText('Outside link', { selector: 'a', exact: true });

    expect(outside.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(dialog().closest('[aria-hidden="true"]')).toBeNull();
    act(() => outside.focus());
    await waitFor(() => expect(dialog().contains(document.activeElement)).toBe(true));
  });

  it('starts every opening from the Goal as read: the percentage, an empty Note', async () => {
    const harness = renderDialog();
    await open(harness);
    await replaceText(harness, '70');
    await harness.user.type(noteField(), 'x');
    await harness.user.click(cancel());
    await gone();

    await open(harness);

    expect(field()).toHaveValue('40');
    expect(slider().value).toBe('40');
    expect(noteField()).toHaveValue('');
  });
});

describe('UpdateProgressDialog save (US-05-02-web AC-3)', () => {
  it.each([
    ['a higher value', 40, 70],
    ['a lower value', 40, 10],
    ['100 from below', 40, 100],
    ['a lower value from 100', 100, 60],
    ['0', 40, 0],
  ])('saves %s once with no confirmation and closes with no notification', async (_n, from, to) => {
    const harness = renderDialog({ current: { ...goal, progress: from } });
    await open(harness);
    await replaceText(harness, String(to));

    await harness.user.click(save());

    await gone();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect((fetchMock.mock.calls[0] as [string])[0]).toBe('/api/goals/g-1/progress');
    expect((fetchMock.mock.calls[0] as [string, RequestInit])[1].method).toBe('PATCH');
    expect(bodyOf()).toEqual({ progress: to, note: null, version: 3 });
    expect(unsaved()).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('saves a slider move with the Note trimmed, inner spaces and line breaks kept (C1)', async () => {
    const harness = renderDialog();
    await open(harness);
    setSlider('55');
    await harness.user.type(noteField(), '  Long run {Enter}two  ');

    await harness.user.click(save());

    await gone();
    expect(bodyOf()).toEqual({ progress: 55, note: 'Long run \ntwo', version: 3 });
  });

  it('sends nothing for an unchanged value or an invalid text and keeps the dialog open', async () => {
    const harness = renderDialog();
    await open(harness);

    await harness.user.click(save());
    await act(() => new Promise((done) => setTimeout(done, 30)));
    expect(fetchMock).not.toHaveBeenCalled();
    await replaceText(harness, 'abc');
    await harness.user.click(save());
    await act(() => new Promise((done) => setTimeout(done, 30)));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(dialog()).toBeVisible();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('invalidates the history and the Goals List and re-reads the page', async () => {
    const harness = renderDialog();
    await open(harness);
    await replaceText(harness, '70');

    await harness.user.click(save());

    await gone();
    expect(harness.invalidate).toHaveBeenCalledWith({
      queryKey: goalProgressEventsQueryKey('g-1'),
    });
    expect(harness.invalidate).toHaveBeenCalledWith({ queryKey: GOAL_LIST_QUERY_KEY });
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('returns the focus to the Progress section button after the save', async () => {
    const harness = renderDialog({ hasEmptyHistoryTrigger: true });
    await open(harness, 'en', 0);
    await replaceText(harness, '70');

    await harness.user.click(save());

    await gone();
    await waitFor(() => expect(opener('en', 0)).toHaveFocus());
  });

  it('returns the focus to the page title when it was opened from the empty history', async () => {
    const harness = renderDialog({ hasEmptyHistoryTrigger: true });
    await open(harness, 'en', 1);
    await replaceText(harness, '70');

    await harness.user.click(save());

    await gone();
    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1, name: 'Goal Details' })).toHaveFocus(),
    );
  });

  it.each([
    ['Ctrl', '{Control>}{Enter}{/Control}'],
    ['Cmd', '{Meta>}{Enter}{/Meta}'],
  ])('saves with %s+Enter from the field', async (_name, keys) => {
    const harness = renderDialog();
    await open(harness);
    await replaceText(harness, '70');

    await harness.user.keyboard(keys);

    await gone();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(bodyOf()).toEqual({ progress: 70, note: null, version: 3 });
  });

  it('saves with Ctrl+Enter from the slider and from the Note', async () => {
    const harness = renderDialog();
    await open(harness);
    setSlider('70');
    await harness.user.keyboard('{Control>}{Enter}{/Control}');
    await gone();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await open(harness);
    setSlider('55');
    await harness.user.click(noteField());
    await harness.user.keyboard('{Control>}{Enter}{/Control}');
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  });

  it('sends one request for a double press and shows the pending state', async () => {
    const pending = deferred();
    fetchMock.mockImplementation(() => pending.promise);
    const harness = renderDialog();
    await open(harness);
    await replaceText(harness, '70');

    await harness.user.click(save());
    await harness.user.click(save());

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(save()).toHaveAttribute('aria-busy', 'true');
    expect(cancel()).toHaveAttribute('aria-disabled', 'true');
    await act(async () => pending.resolve(saved()));
    await gone();
  });

  it('keeps the dialog open until the invalidation settled', async () => {
    const harness = renderDialog();
    const settle: (() => void)[] = [];
    harness.invalidate.mockImplementation(
      () => new Promise<void>((resolve) => settle.push(resolve)),
    );
    await open(harness);
    await replaceText(harness, '70');

    await harness.user.click(save());

    await waitFor(() => expect(harness.invalidate).toHaveBeenCalled());
    expect(dialog()).toBeVisible();
    act(() => settle.forEach((resolve) => resolve()));
    await gone();
  });
});

describe('UpdateProgressDialog failed save (US-05-02-web AC-4)', () => {
  const failures: [string, () => Response | Promise<Response>][] = [
    ['a 500', () => bff(500, { code: 'unexpected' })],
    ['a network error', () => Promise.reject(new TypeError('network'))],
    ['a timeout', () => Promise.reject(new DOMException('slow', 'TimeoutError'))],
    ['a 400', () => bff(400, { code: 'validation_failed' })],
    ['a 403', () => bff(403, { code: 'forbidden' })],
    ['a 404', () => bff(404, { code: 'goal_not_found' })],
    ['a 422', () => bff(422, { code: 'progress_locked' })],
  ];

  it.each(failures)(
    'keeps the dialog open with values kept, a banner and the focus on Save after %s',
    async (_name, make) => {
      fetchMock.mockImplementation(async () => make());
      const harness = renderDialog();
      await open(harness);
      await replaceText(harness, '70');
      await harness.user.type(noteField(), 'Long run');

      await harness.user.click(save());

      const banner = await screen.findByRole('alert');
      expect(banner).toHaveTextContent("Couldn't save the progress. Try again.");
      expect(dialog().contains(banner)).toBe(true);
      expect(field()).toHaveValue('70');
      expect(slider().value).toBe('70');
      expect(noteField()).toHaveValue('Long run');
      expect(save()).toBeEnabled();
      await waitFor(() => expect(save()).toHaveFocus());
      expect(locationReplace).not.toHaveBeenCalled();
      await act(() => new Promise((done) => setTimeout(done, 50)));
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );

  it('sends the same version again on the next press and closes when it works', async () => {
    fetchMock.mockImplementationOnce(async () => bff(500, { code: 'unexpected' }));
    const harness = renderDialog();
    await open(harness);
    await replaceText(harness, '70');
    await harness.user.click(save());
    await screen.findByRole('alert');

    await harness.user.click(save());

    await gone();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(bodyOf(1)).toEqual(bodyOf(0));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('keeps the opening version, percentage and Goal when the page is re-read behind the dialog', async () => {
    fetchMock.mockImplementationOnce(async () => bff(500, { code: 'unexpected' }));
    const harness = renderDialog();
    await open(harness);
    await replaceText(harness, '70');
    await harness.user.click(save());
    await screen.findByRole('alert');

    act(() => harness.reread({ ...goal, progress: 55, version: 4 }));

    expect(dialog()).toBeVisible();
    expect(field()).toHaveValue('70');
    expect(inDialog().getByText(/Current progress:/)).toHaveTextContent('40%');
    await harness.user.click(save());
    await gone();
    expect(bodyOf(1)).toEqual({ progress: 70, note: null, version: 3 });
  });

  it.each(['session_expired', 'session_invalid'])(
    'takes the session-ended redirect for a %s answer, with no banner',
    async (code) => {
      fetchMock.mockImplementation(async () => bff(401, { code }));
      const harness = renderDialog();
      await open(harness);
      await replaceText(harness, '70');
      await harness.user.click(save());

      await waitFor(() => expect(locationReplace).toHaveBeenCalledTimes(1));
      expect(screen.queryByRole('alert')).toBeNull();
    },
  );
});

describe('UpdateProgressDialog leave guard (US-05-02-web AC-5)', () => {
  const closers = [
    ['Escape', (h: Harness) => h.user.keyboard('{Escape}')],
    ['an outside click', (h: Harness) => h.user.click(document.body)],
    ['the close control', (h: Harness) => h.user.click(closeControl())],
  ] as const;

  it.each(closers)('closes an unchanged dialog by %s with no question', async (_name, close) => {
    const harness = renderDialog();
    await open(harness);

    await close(harness);

    await gone();
    expect(unsaved()).toBeNull();
  });

  it.each(closers)(
    'asks Stay on Page / Discard Changes for a changed number by %s',
    async (_n, close) => {
      const harness = renderDialog();
      await open(harness);
      await replaceText(harness, '70');

      await close(harness);

      const question = await screen.findByRole('dialog', { name: 'Unsaved changes' });
      expect(question).toBeVisible();
      expect(screen.getByRole('button', { name: 'Stay on Page' })).toBeVisible();
      expect(screen.getByRole('button', { name: 'Discard Changes' })).toBeVisible();
    },
  );

  it.each([
    ['a different number', (h: Harness) => replaceText(h, '70')],
    ['a slider move', async () => setSlider('70')],
    ['an invalid text', (h: Harness) => replaceText(h, 'abc')],
    ['an empty text', (h: Harness) => replaceText(h, '')],
    ['a Note', (h: Harness) => h.user.type(noteField(), 'x')],
  ])('counts %s as a change', async (_name, change) => {
    const harness = renderDialog();
    await open(harness);
    await change(harness);

    await harness.user.keyboard('{Escape}');

    expect(await screen.findByRole('dialog', { name: 'Unsaved changes' })).toBeVisible();
  });

  it.each([
    [
      'a value moved away and back',
      async (h: Harness) => {
        await replaceText(h, '70');
        await replaceText(h, '40');
      },
    ],
    ['040 against an opening 40', (h: Harness) => replaceText(h, '040')],
    [
      'a slider moved away and back',
      async () => {
        setSlider('70');
        setSlider('40');
      },
    ],
  ])('counts %s as unchanged', async (_name, change) => {
    const harness = renderDialog();
    await open(harness);
    await change(harness);

    await harness.user.keyboard('{Escape}');

    await gone();
    expect(unsaved()).toBeNull();
  });

  it('Stay returns to the form with the values kept; Discard closes and returns the focus', async () => {
    const harness = renderDialog();
    await open(harness);
    await replaceText(harness, '70');
    await harness.user.type(noteField(), 'Long run');
    await harness.user.keyboard('{Escape}');
    await screen.findByRole('dialog', { name: 'Unsaved changes' });

    await harness.user.click(screen.getByRole('button', { name: 'Stay on Page' }));

    await waitFor(() => expect(unsaved()).toBeNull());
    expect(dialog()).toBeVisible();
    expect(field()).toHaveValue('70');
    expect(noteField()).toHaveValue('Long run');
    expect(dialog().contains(document.activeElement)).toBe(true);

    await harness.user.keyboard('{Escape}');
    await harness.user.click(await screen.findByRole('button', { name: 'Discard Changes' }));

    await gone();
    expect(fetchMock).not.toHaveBeenCalled();
    await waitFor(() => expect(opener()).toHaveFocus());
  });

  it('Cancel closes a changed dialog with no question and no request', async () => {
    const harness = renderDialog();
    await open(harness);
    await replaceText(harness, '70');
    await harness.user.type(noteField(), 'x');

    await harness.user.click(cancel());

    await gone();
    expect(unsaved()).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
    await waitFor(() => expect(opener()).toHaveFocus());
  });

  it('does nothing on Cancel, the close control, Escape or an outside click while saving', async () => {
    const pending = deferred();
    fetchMock.mockImplementation(() => pending.promise);
    const harness = renderDialog();
    await open(harness);
    await replaceText(harness, '70');
    await harness.user.click(save());

    expect(cancel()).toHaveAttribute('aria-disabled', 'true');
    expect(closeControl()).toHaveAttribute('aria-disabled', 'true');
    await harness.user.keyboard('{Escape}');
    await harness.user.click(document.body);

    expect(dialog()).toBeVisible();
    expect(unsaved()).toBeNull();
    await act(async () => pending.resolve(saved()));
    await gone();
  });
});

describe('UpdateProgressDialog Enter key (US-05-02-web AC-5)', () => {
  it('moves from the slider to the field and from the field to the Note and never saves', async () => {
    const harness = renderDialog();
    await open(harness);

    await harness.user.keyboard('{Enter}');
    expect(field()).toHaveFocus();
    await harness.user.keyboard('{Enter}');
    expect(noteField()).toHaveFocus();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(dialog()).toBeVisible();
  });

  it('adds a new line in the Note and does not save', async () => {
    const harness = renderDialog();
    await open(harness);
    await harness.user.click(noteField());

    await harness.user.type(noteField(), 'a{Enter}b');

    expect(noteField()).toHaveValue('a\nb');
    expect(noteField()).toHaveFocus();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('UpdateProgressDialog words (US-05-02-web AC-2 to AC-4, uk)', () => {
  it('shows the failure banner and the buttons in Ukrainian', async () => {
    fetchMock.mockImplementation(async () => bff(500, { code: 'unexpected' }));
    const harness = renderDialog({ locale: 'uk' });
    await open(harness, 'uk');
    setSlider('70', 'uk');

    await harness.user.click(save('uk'));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Не вдалося зберегти прогрес. Спробуйте ще раз.',
    );
    expect(cancel('uk')).toBeVisible();
  });
});

const HINT = 'This is the current progress. Choose another value to save.';
const PROGRESS_TEXT = 'Enter a whole number from 0 to 100.';
const TOO_LONG = 'This value is too long.';
const CONTROL = 'Remove line breaks, tabs and other control characters.';
const isSaveBlocked = (locale: Locale = 'en') =>
  save(locale).getAttribute('aria-disabled') === 'true';
const hintElement = () => inDialog().queryByText(HINT);
const typeNote = (value: string) => fireEvent.change(noteField(), { target: { value } });
const describedBy = (element: HTMLElement) =>
  (element.getAttribute('aria-describedby') ?? '')
    .split(' ')
    .map((id) => document.getElementById(id))
    .filter((node): node is HTMLElement => node !== null);

describe('UpdateProgressDialog percent error (US-05-06-web AC-1)', () => {
  it.each(['105', '-1', '7.5', 'abc', '1e2', ' 5', ''])(
    'shows the error under the field for %j, with aria-invalid and aria-describedby',
    async (text) => {
      const harness = renderDialog();
      await open(harness);

      await replaceText(harness, text);

      const error = inDialog().getByText(PROGRESS_TEXT);
      expect(error).toBeVisible();
      expect(field()).toHaveAttribute('aria-invalid', 'true');
      expect(field().getAttribute('aria-describedby')?.split(' ')).toContain(error.id);
      expect(error.id).not.toBe('');
      expect(screen.queryByRole('alert')).toBeNull();
    },
  );

  it('keeps the slider at the last valid value while the text is invalid', async () => {
    const harness = renderDialog();
    await open(harness);
    await replaceText(harness, '70');

    await replaceText(harness, 'abc');
    expect(slider().value).toBe('70');
    await replaceText(harness, '');
    expect(slider().value).toBe('70');
    await harness.user.type(field(), '5x');

    expect(inDialog().getByText(PROGRESS_TEXT)).toBeVisible();
    expect(slider().value).toBe('5');
  });

  it('clears the error for a valid text, 040 included, and for a slider move', async () => {
    const harness = renderDialog();
    await open(harness);
    await replaceText(harness, 'abc');
    expect(inDialog().getByText(PROGRESS_TEXT)).toBeVisible();

    await replaceText(harness, '040');
    expect(inDialog().queryByText(PROGRESS_TEXT)).toBeNull();
    expect(field()).not.toHaveAttribute('aria-invalid', 'true');

    await replaceText(harness, 'abc');
    setSlider('25');
    expect(inDialog().queryByText(PROGRESS_TEXT)).toBeNull();
    expect(field()).toHaveValue('25');
  });
});

describe('UpdateProgressDialog same value (US-05-06-web AC-2)', () => {
  it('opens with the hint under the field and Save Progress aria-disabled and described by it', async () => {
    const harness = renderDialog();

    await open(harness);

    expect(hintElement()).toBeVisible();
    expect(isSaveBlocked()).toBe(true);
    expect(describedBy(save()).map((node) => node.textContent)).toContain(HINT);
    expect(inDialog().queryByText(PROGRESS_TEXT)).toBeNull();
    expect(field()).not.toHaveAttribute('aria-invalid', 'true');
  });

  it.each([
    ['040', async (h: Harness) => replaceText(h, '040')],
    ['a typed Note', async (h: Harness) => h.user.type(noteField(), 'Long run')],
    [
      'a value moved away and back',
      async (h: Harness) => {
        await replaceText(h, '70');
        await replaceText(h, '40');
      },
    ],
  ])('shows the hint and blocks Save for %s', async (_name, change) => {
    const harness = renderDialog();
    await open(harness);

    await change(harness);

    expect(hintElement()).toBeVisible();
    expect(isSaveBlocked()).toBe(true);
    expect(describedBy(save()).map((node) => node.textContent)).toContain(HINT);
  });

  it('removes the hint and the block for a different valid value', async () => {
    const harness = renderDialog();
    await open(harness);
    expect(hintElement()).toBeVisible();

    await replaceText(harness, '70');

    expect(hintElement()).toBeNull();
    expect(isSaveBlocked()).toBe(false);
    expect(save()).not.toHaveAttribute('aria-describedby');
    expect(field().getAttribute('aria-invalid')).not.toBe('true');
  });

  it('blocks Save for an invalid percent without describing it by the hint', async () => {
    const harness = renderDialog();
    await open(harness);

    await replaceText(harness, 'abc');

    expect(hintElement()).toBeNull();
    expect(isSaveBlocked()).toBe(true);
    expect(save()).not.toHaveAttribute('aria-describedby');
  });
});

describe('UpdateProgressDialog Note errors (US-05-06-web AC-3, C2)', () => {
  it('shows the too long error, a red counter and aria-invalid for 501 units after trim', async () => {
    const harness = renderDialog();
    await open(harness);
    setSlider('70');

    typeNote('x'.repeat(501));

    expect(inDialog().getByText(TOO_LONG)).toBeVisible();
    expect(inDialog().getByText('501 / 500')).toHaveClass('text-destructive');
    expect(noteField()).toHaveAttribute('aria-invalid', 'true');
    expect(describedBy(noteField()).map((node) => node.textContent)).toContain(TOO_LONG);
    expect(isSaveBlocked()).toBe(true);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('accepts 500 units and surrounding spaces, counting after trim', async () => {
    const harness = renderDialog();
    await open(harness);
    setSlider('70');

    typeNote('x'.repeat(501));
    expect(inDialog().getByText(TOO_LONG)).toBeVisible();
    typeNote(`  ${'x'.repeat(500)}  `);

    expect(inDialog().queryByText(TOO_LONG)).toBeNull();
    expect(inDialog().getByText('500 / 500')).not.toHaveClass('text-destructive');
    expect(isSaveBlocked()).toBe(false);
  });

  it('shows the control character error and blocks Save, but accepts a tab and a line break', async () => {
    const harness = renderDialog();
    await open(harness);
    setSlider('70');

    typeNote('a\u007fb');
    expect(inDialog().getByText(CONTROL)).toBeVisible();
    expect(noteField()).toHaveAttribute('aria-invalid', 'true');
    expect(isSaveBlocked()).toBe(true);

    typeNote('a\tb\nc');
    expect(inDialog().queryByText(CONTROL)).toBeNull();
    expect(isSaveBlocked()).toBe(false);
  });

  it('clears the too long error once the Note is corrected', async () => {
    const harness = renderDialog();
    await open(harness);
    setSlider('70');
    typeNote('x'.repeat(501));
    expect(inDialog().getByText(TOO_LONG)).toBeVisible();

    typeNote('x'.repeat(500));

    expect(inDialog().queryByText(TOO_LONG)).toBeNull();
    expect(noteField()).not.toHaveAttribute('aria-invalid', 'true');
    expect(isSaveBlocked()).toBe(false);
  });
});

describe('UpdateProgressDialog blocked Save Progress (US-05-06-web AC-4)', () => {
  const causes: [string, (h: Harness) => Promise<void> | void][] = [
    ['the unchanged value', () => undefined],
    ['an invalid percent', (h) => replaceText(h, 'abc')],
    [
      'a Note over 500',
      () => {
        setSlider('70');
        typeNote('x'.repeat(501));
      },
    ],
    [
      'a control character',
      () => {
        setSlider('70');
        typeNote('a\u007fb');
      },
    ],
  ];

  it.each(causes)('sends nothing on a click of Save for %s, the focus stays', async (_n, cause) => {
    const harness = renderDialog();
    await open(harness);
    await cause(harness);
    act(() => noteField().focus());

    await harness.user.click(save());
    await act(() => new Promise((done) => setTimeout(done, 20)));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(dialog()).toBeVisible();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(dialog().contains(document.activeElement)).toBe(true);
  });

  it.each(causes)('sends nothing on Enter on Save for %s, the focus stays', async (_n, cause) => {
    const harness = renderDialog();
    await open(harness);
    await cause(harness);
    act(() => save().focus());

    await harness.user.keyboard('{Enter}');
    await act(() => new Promise((done) => setTimeout(done, 20)));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(save()).toHaveFocus();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it.each(causes)('sends nothing on Ctrl+Enter in a field for %s', async (_n, cause) => {
    const harness = renderDialog();
    await open(harness);
    await cause(harness);
    act(() => field().focus());

    await harness.user.keyboard('{Control>}{Enter}{/Control}');
    await act(() => new Promise((done) => setTimeout(done, 20)));
    expect(fetchMock).not.toHaveBeenCalled();
    act(() => noteField().focus());
    await harness.user.keyboard('{Meta>}{Enter}{/Meta}');
    await act(() => new Promise((done) => setTimeout(done, 20)));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(dialog()).toBeVisible();
    expect(noteField()).toHaveFocus();
  });
});

describe('UpdateProgressDialog api field errors (US-05-06-web AC-6, C4)', () => {
  const fieldErrors = (errors: Record<string, string[]>) => async () =>
    bff(400, { code: 'validation_failed', fieldErrors: errors });

  it('shows the percent error under the field, keeps the values and shows no banner', async () => {
    fetchMock.mockImplementation(fieldErrors({ progress: ['progress_range'] }));
    const harness = renderDialog();
    await open(harness);
    await replaceText(harness, '70');
    typeNote('Long run');

    await harness.user.click(save());

    const error = await inDialog().findByText(PROGRESS_TEXT);
    expect(field()).toHaveAttribute('aria-invalid', 'true');
    expect(field().getAttribute('aria-describedby')?.split(' ')).toContain(error.id);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(field()).toHaveValue('70');
    expect(slider().value).toBe('70');
    expect(noteField()).toHaveValue('Long run');
    expect(isSaveBlocked()).toBe(false);
    await waitFor(() => expect(field()).toHaveFocus());
    await act(() => new Promise((done) => setTimeout(done, 30)));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('shows the Note error under the Note and focuses it', async () => {
    fetchMock.mockImplementation(fieldErrors({ note: ['max_length'] }));
    const harness = renderDialog();
    await open(harness);
    setSlider('70');

    await harness.user.click(save());

    expect(await inDialog().findByText(TOO_LONG)).toBeVisible();
    expect(noteField()).toHaveAttribute('aria-invalid', 'true');
    expect(inDialog().queryByText(PROGRESS_TEXT)).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    await waitFor(() => expect(noteField()).toHaveFocus());
  });

  it('focuses the numeric field first when both fields fail, and clears each on its own change', async () => {
    fetchMock.mockImplementation(
      fieldErrors({ progress: ['progress_range'], note: ['control_characters'] }),
    );
    const harness = renderDialog();
    await open(harness);
    setSlider('70');
    await harness.user.click(save());
    await inDialog().findByText(PROGRESS_TEXT);
    expect(inDialog().getByText(CONTROL)).toBeVisible();
    await waitFor(() => expect(field()).toHaveFocus());

    await harness.user.type(noteField(), 'x');
    expect(inDialog().queryByText(CONTROL)).toBeNull();
    expect(inDialog().getByText(PROGRESS_TEXT)).toBeVisible();

    await harness.user.type(field(), '{Backspace}');
    expect(inDialog().queryByText(PROGRESS_TEXT)).toBeNull();
  });

  it.each([
    [
      'a 400 naming another field',
      () => bff(400, { code: 'validation_failed', fieldErrors: { version: ['min'] } }),
    ],
    ['the BFF own 400', () => bff(400, { code: 'validation_failed' })],
    ['a 422 goal_progress_unchanged', () => bff(422, { code: 'goal_progress_unchanged' })],
  ])('keeps the banner and no field error for %s', async (_name, make) => {
    fetchMock.mockImplementation(async () => make());
    const harness = renderDialog();
    await open(harness);
    await replaceText(harness, '70');

    await harness.user.click(save());

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Couldn't save the progress. Try again.",
    );
    expect(inDialog().queryByText(PROGRESS_TEXT)).toBeNull();
    expect(inDialog().queryByText(TOO_LONG)).toBeNull();
    await waitFor(() => expect(save()).toHaveFocus());
  });
});

describe('UpdateProgressDialog words (US-05-06-web AC-1 to AC-3, uk)', () => {
  const ukField = () => field('uk');
  const ukNote = () => noteField('uk');

  it('shows the hint at opening and the percent error in Ukrainian', async () => {
    const harness = renderDialog({ locale: 'uk' });
    await open(harness, 'uk');

    expect(
      inDialog('uk').getByText('Це поточний прогрес. Оберіть інше значення, щоб зберегти.'),
    ).toBeVisible();
    expect(isSaveBlocked('uk')).toBe(true);

    fireEvent.change(ukField(), { target: { value: 'abc' } });

    expect(inDialog('uk').getByText('Введіть ціле число від 0 до 100.')).toBeVisible();
    expect(ukField()).toHaveAttribute('aria-invalid', 'true');
  });

  it('shows the too long Note error in Ukrainian', async () => {
    const harness = renderDialog({ locale: 'uk' });
    await open(harness, 'uk');
    setSlider('70', 'uk');

    fireEvent.change(ukNote(), { target: { value: 'x'.repeat(501) } });

    expect(inDialog('uk').getByText('Значення задовге.')).toBeVisible();
    expect(isSaveBlocked('uk')).toBe(true);
  });
});

describe('UpdateProgressDialog slider look (US-05-09-web AC-1, AC-2)', () => {
  it('draws the slider with range-slider, not the browser accent color (AC-1, AC-2)', async () => {
    const harness = renderDialog();

    await open(harness);

    expect(slider()).toHaveClass('range-slider');
    expect(slider()).not.toHaveClass('accent-primary');
  });

  describe('fill under the slider (US-05-09-web AC-2, AC-3, AC-4)', () => {
    const bar = () => inDialog().getByRole('progressbar', { hidden: true });

    it('draws a decorative progress bar in the slider fieldset, dimmed with it (AC-2, AC-3)', async () => {
      const harness = renderDialog();

      await open(harness);

      expect(bar()).toHaveClass('progress-bar');
      expect(bar()).toHaveAttribute('aria-hidden', 'true');
      expect(bar().parentElement).toHaveClass('in-disabled:opacity-60');
      expect(bar().closest('fieldset')).not.toBeNull();
      expect(bar().closest('fieldset')).toBe(slider().closest('fieldset'));
    });

    it('shows 40 at open and follows a slider change (AC-2, AC-4)', async () => {
      const harness = renderDialog();

      await open(harness);
      expect(bar()).toHaveAttribute('value', '40');

      setSlider('25');
      expect(bar()).toHaveAttribute('value', '25');
    });

    it('follows a valid typed value and keeps the last valid one for invalid text (AC-2, AC-4)', async () => {
      const harness = renderDialog();

      await open(harness);
      fireEvent.change(field(), { target: { value: '70' } });
      expect(bar()).toHaveAttribute('value', '70');

      fireEvent.change(field(), { target: { value: 'abc' } });
      expect(bar()).toHaveAttribute('value', '70');

      fireEvent.change(field(), { target: { value: '101' } });
      expect(bar()).toHaveAttribute('value', '70');
    });

    it('adds no Tab stop and no name (AC-4)', async () => {
      const harness = renderDialog();

      await open(harness);

      expect(bar()).not.toHaveAttribute('tabindex');
      expect(bar()).not.toHaveAccessibleName();
    });
  });
});

describe('UpdateProgressDialog enabled presses (US-05-11-web AC-3)', () => {
  it('does not prevent a press on the enabled slider or field', async () => {
    const harness = renderDialog();
    await open(harness);

    expect(fireEvent.mouseDown(slider())).toBe(true);
    expect(fireEvent.mouseDown(field())).toBe(true);
  });

  it('focuses the enabled field on a click', async () => {
    const harness = renderDialog();
    await open(harness);

    await harness.user.click(field());

    expect(field()).toHaveFocus();
  });
});
