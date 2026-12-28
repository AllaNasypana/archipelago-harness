import { act, screen, waitFor, within } from '@testing-library/react';
import { getMessages, type Locale } from '@/features/i18n';
import { answers, failure, networkError } from '@/test/answers-bff';
import {
  bff,
  cancelButton,
  client,
  confirm,
  confirmButton,
  dialog,
  elsewhere,
  finalize,
  finalizedReview,
  invalidated,
  isDisabled,
  openDialog,
  press,
  queryDialog,
  queryRow,
  reread,
  rerender,
  rowButton,
  seedQueries,
  serve,
  setHidden,
  setUpFinalizePage,
  show,
  tick,
  title,
  toastShown,
  user,
} from '@/test/finalize-week-harness';
import { weekReview } from '@/test/fixtures/week-review';
import { goOffline } from '@/test/offline';
import { WEEK } from '@/test/your-reflection-harness';

const replace = vi.fn<(url: string) => void>();
const refresh = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh }),
  redirect: vi.fn(),
  RedirectType: { push: 'push', replace: 'replace' },
}));
vi.mock('@/features/auth', () => ({ redirectIfSessionEnded: vi.fn() }));
vi.mock('@/lib/api/get-week-review', () => ({ getWeekReview: vi.fn() }));

setUpFinalizePage(replace, refresh);

const FINALIZE_URL = `/api/reflections/weeks/${WEEK}/finalize`;
const bodies = () => bff.posts().map((call) => call.body);
const pageField = () =>
  screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'What went well?', hidden: true });
const errorAlert = () => within(dialog()).queryByRole('alert');
/** The status region of the open dialog. */
const dialogStatus = () => within(dialog()).getByRole('status');
const noPlan = { original: null, current: null };

/** The dialog shows one error banner and only Cancel, which has the focus. */
function expectError() {
  expect(errorAlert()).toHaveTextContent('The week could not be finalized');
  expect(errorAlert()).toHaveTextContent(
    'Close this dialog, check the week and your answers, and finalize it again.',
  );
  expect(within(dialog()).getAllByRole('button')).toEqual([cancelButton()]);
  expect(cancelButton()).toHaveFocus();
}

const STATES = {
  en: {
    action: 'Finalize Week',
    ready:
      'Finalizing locks this week for good: its contributions, progress updates, plan versions and your answers. It cannot be undone.',
    loading: 'Finalize Week is available when your answers are loaded.',
    saving: 'Finalize Week is available when your answers are saved.',
    failed: 'Your last change is not saved. Retry the save to finalize the week.',
    conflict: 'Load the latest answers to finalize the week.',
    row: 'Finalization',
  },
  uk: {
    action: 'Фіналізувати тиждень',
    ready:
      'Фіналізація блокує цей тиждень назавжди: його внески, оновлення прогресу, версії плану та ваші відповіді. Її не можна скасувати.',
    loading: 'Фіналізувати тиждень можна, коли відповіді завантажено.',
    saving: 'Фіналізувати тиждень можна, коли відповіді збережено.',
    failed: 'Вашу останню зміну не збережено. Повторіть збереження, щоб фіналізувати тиждень.',
    conflict: 'Завантажте останні відповіді, щоб фіналізувати тиждень.',
    row: 'Фіналізація',
  },
} as const;

describe.each(['en', 'uk'] as const)('Finalize row in %s (AC-1)', (locale: Locale) => {
  const text = STATES[locale];
  const label = getMessages(locale).reflections.week.answers.wentWell;
  const row = () => screen.getByRole('region', { name: text.row });
  const button = () => within(row()).getByRole('button', { name: new RegExp(`^${text.action}`) });
  const type = async (value: string) =>
    user.type(screen.getByRole('textbox', { name: label }), value);

  /** Disabled, described by the line of the state, and a press opens nothing. */
  async function expectDisabledRow(line: string) {
    expect(within(row()).getByText(line)).toBeInTheDocument();
    expect(button()).toHaveAttribute('aria-disabled', 'true');
    expect(button()).toHaveAccessibleDescription(line);
    await press(button());
    expect(queryDialog()).toBeNull();
  }

  it('waits for the answers while they are read, and after a failed read (AC-1)', async () => {
    const release = bff.hold('GET');
    await show(weekReview(), locale);
    await expectDisabledRow(text.loading);

    release(failure(500, 'unexpected'));
    await tick();

    await expectDisabledRow(text.loading);
  });

  it('waits for an answer that is unsaved or being saved (AC-1)', async () => {
    await show(weekReview(), locale);
    bff.hold('PUT');

    await type(' more');
    await expectDisabledRow(text.saving);
    await tick(1000);

    await expectDisabledRow(text.saving);
  });

  it('asks to retry a failed save (AC-1)', async () => {
    await show(weekReview(), locale);
    bff.reply('PUT', failure(500, 'unexpected'));

    await type(' more');
    await tick(1000);

    await expectDisabledRow(text.failed);
  });

  it('asks to load the latest answers in a conflict (AC-1)', async () => {
    await show(weekReview(), locale);
    bff.store(answers('theirs', 5));

    await type(' mine');
    await tick(1000);

    await expectDisabledRow(text.conflict);
  });

  it('offers Finalize Week for loaded answers, also after a failed re-read (AC-1)', async () => {
    await show(weekReview(), locale);
    bff.reply('GET', failure(500, 'unexpected'));
    act(() => void window.dispatchEvent(new Event('focus')));
    await tick();

    expect(within(row()).getByText(text.ready)).toBeInTheDocument();
    expect(button()).not.toHaveAttribute('aria-disabled', 'true');
    expect(button()).toBeEnabled();
    expect(button()).toHaveAccessibleDescription(text.ready);
  });
});

describe('Finalize row without a plan, time or answers (AC-1)', () => {
  it('is enabled and confirms answersVersion 0 (AC-1)', async () => {
    serve(answers('', 0));
    await show(weekReview({ trackedMinutes: 0, ...noPlan, progress: [] }));

    await finalize();

    expect(bodies()).toEqual([{ reviewVersion: 'review-1', answersVersion: 0 }]);
    expect(bff.posts()[0]!.url).toBe(FINALIZE_URL);
  });
});

describe('Finalize row that is not there (AC-1)', () => {
  it('is not on a page whose review was not read (AC-1)', async () => {
    await show(null);
    expect(queryRow()).toBeNull();

    await rerender(weekReview());

    expect(queryRow()).not.toBeNull();
  });

  it('goes with a finalized review, its focus to the title (AC-1)', async () => {
    await show();
    expect(queryRow()).not.toBeNull();
    act(() => rowButton().focus());

    await rerender(finalizedReview());

    expect(queryRow()).toBeNull();
    expect(screen.queryByRole('button', { name: /^Finalize Week/ })).toBeNull();
    expect(title()).toHaveFocus();
  });

  it('goes once a save is refused because the week is finalized (AC-1)', async () => {
    await show();
    expect(queryRow()).not.toBeNull();
    bff.reply('PUT', failure(409, 'week_finalized'));

    await user.type(pageField(), ' more');
    await tick(1000);

    expect(queryRow()).toBeNull();
  });
});

describe('Finalize dialog (AC-2)', () => {
  const TEXTS = {
    en: [
      'The week of Nov 16 – 22, 2026 will be locked for good. A finalized week cannot be reopened.',
      'These can no longer be changed:',
      [
        'The contributions of this week',
        'The progress updates of this week',
        'The weekly plan and its versions',
        'Your reflection answers',
      ],
      'Finalize this week?',
      'Cancel',
    ],
    uk: [
      'Тиждень 16–22 лист. 2026 р. буде заблоковано назавжди. Фіналізований тиждень не можна відкрити знову.',
      'Це більше не можна буде змінити:',
      [
        'Внески цього тижня',
        'Оновлення прогресу цього тижня',
        'Тижневий план і його версії',
        'Ваші відповіді рефлексії',
      ],
      'Фіналізувати цей тиждень?',
      'Скасувати',
    ],
  } as const;

  it.each(['en', 'uk'] as const)(
    'names the week and what it locks in %s (AC-2)',
    async (locale) => {
      const [description, heading, items, name, cancel] = TEXTS[locale];
      await show(weekReview(), locale);
      const action = new RegExp(`^${STATES[locale].action}`);
      expect(screen.queryByRole('button', { name: action })).not.toBeNull();

      await press(screen.getByRole('button', { name: action }));

      const shown = screen.getByRole('dialog', { name });
      expect(shown).toHaveAccessibleDescription(description);
      expect(within(shown).getByText(heading)).toBeInTheDocument();
      expect(
        within(shown)
          .getAllByRole('listitem')
          .map((item) => item.textContent),
      ).toEqual(items);
      expect(within(shown).getByRole('button', { name: cancel })).toHaveFocus();
      expect(within(shown).getByRole('button', { name: action })).toBeInTheDocument();
    },
  );

  it('starts on Cancel, keeps the focus inside and hides the page (AC-2)', async () => {
    await show();
    await openDialog();
    expect(cancelButton()).toHaveFocus();

    await user.tab();
    expect(confirmButton()).toHaveFocus();
    await user.tab();
    expect(cancelButton()).toHaveFocus();
    await user.tab({ shift: true });
    expect(confirmButton()).toHaveFocus();

    expect(elsewhere().closest('[aria-hidden="true"]')).not.toBeNull();
    expect(dialog().closest('[aria-hidden="true"]')).toBeNull();
    act(() => elsewhere().focus());
    await tick();
    await waitFor(() => expect(dialog()).toContainElement(document.activeElement as HTMLElement));
  });

  it.each([
    ['Cancel', () => user.click(cancelButton())],
    ['Esc', () => user.keyboard('{Escape}')],
    ['a click outside', () => user.click(elsewhere())],
  ])('closes on %s, sends nothing and returns the focus (AC-2)', async (_name, close) => {
    await show();
    await openDialog();

    await close();
    await tick();

    expect(queryDialog()).toBeNull();
    expect(rowButton()).toHaveFocus();
    expect(bff.posts()).toEqual([]);
    expect(refresh).not.toHaveBeenCalled();
  });

  it.each([
    ['a finalized review', finalizedReview()],
    ['an unread review', null],
  ])('is closed by %s while idle, and stays closed (AC-2)', async (_name, next) => {
    await show();
    await openDialog();

    await rerender(next);

    expect(queryDialog()).toBeNull();
    expect(title()).toHaveFocus();
    await rerender(weekReview());
    expect(queryDialog()).toBeNull();
    expect(bff.posts()).toEqual([]);
  });
});

describe('Finalizing a week (AC-3)', () => {
  it('sends the versions of the opening, once for two presses (AC-3)', async () => {
    await show();
    await openDialog();
    bff.store(answers('newer', 9));
    act(() => void window.dispatchEvent(new Event('focus')));
    await tick();
    await rerender(weekReview({ reviewVersion: 'review-2' }));
    expect(pageField()).toHaveValue('newer');
    bff.hold('POST');

    await confirm();
    await confirm();

    expect(bodies()).toEqual([{ reviewVersion: 'review-1', answersVersion: 3 }]);
  });

  it('stays busy until the call and the re-read have ended (AC-3)', async () => {
    await show();
    await openDialog();
    expect(dialogStatus()).toBeEmptyDOMElement();
    const post = bff.hold('POST');
    const get = bff.hold('GET');
    const reads = bff.gets().length;

    const expectBusy = async () => {
      expect(dialogStatus()).toHaveTextContent('Finalizing…');
      expect(isDisabled(cancelButton())).toBe(true);
      expect(confirmButton()).toHaveAttribute('aria-busy', 'true');
      await user.keyboard('{Escape}');
      await press(elsewhere());
      await press(cancelButton());
      expect(dialog()).toBeInTheDocument();
      expect(pageField()).toHaveValue('stored');
    };

    await confirm();
    await expectBusy();
    post();
    await tick();
    await expectBusy();
    await reread(finalizedReview());
    await expectBusy();
    get();
    await tick();

    expect(queryDialog()).toBeNull();
    expect(bff.gets()).toHaveLength(reads + 1);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(bff.posts()).toHaveLength(1);
  });

  it('ends on the finalized page with the focus on its title and no toast (AC-3)', async () => {
    await show();
    seedQueries();

    await finalize();
    await reread(finalizedReview());

    expect(queryDialog()).toBeNull();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.getByText('stored')).toBeInTheDocument();
    expect(within(title()).getByText('Finalized')).toBeInTheDocument();
    expect(title()).toHaveFocus();
    expect(toastShown()).toBeNull();
    expect(invalidated()).toEqual([true, true]);
  });

  it('shows the stored answers of a week that was finalized before (AC-3)', async () => {
    await show();
    await openDialog();
    bff.store(answers('the first ones', 8));

    await confirm();
    await reread(finalizedReview());

    expect(screen.getByText('the first ones')).toBeInTheDocument();
    expect(screen.queryByText('stored')).toBeNull();
  });
});

describe('A failed finalization (AC-5)', () => {
  it.each([
    ['a 409', failure(409, 'week_review_changed')],
    ['a 500', failure(500, 'unexpected')],
    ['a network error', networkError],
  ])('after %s reads again, then shows one banner and Cancel (AC-5)', async (_name, reply) => {
    await show();
    seedQueries();
    bff.reply('POST', reply);
    const reads = bff.gets().length;

    await finalize();
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(errorAlert()).toBeNull();
    expect(dialogStatus()).toHaveTextContent('Finalizing…');
    bff.store(answers('later', 4));
    await reread(weekReview({ reviewVersion: 'review-2' }));

    expectError();
    expect(bff.gets()).toHaveLength(reads + 1);
    expect(toastShown()).toBeNull();
    expect(invalidated()).toEqual([true, true]);
    await press(cancelButton());
    expect(rowButton()).toHaveFocus();
    expect(bff.posts()).toHaveLength(1);

    await finalize();

    expect(bodies()[1]).toEqual({ reviewVersion: 'review-2', answersVersion: 4 });
  });

  it('shows the finalized page, and no banner, for a week found finalized (AC-5)', async () => {
    await show();
    bff.reply('POST', failure(500, 'unexpected'));

    await finalize();
    expect(screen.queryByRole('alert')).toBeNull();
    await reread(finalizedReview());

    expect(queryDialog()).toBeNull();
    expect(screen.queryByText('The week could not be finalized')).toBeNull();
    expect(screen.getByText('stored')).toBeInTheDocument();
    expect(title()).toHaveFocus();
  });

  it('keeps the banner over a review that could not be read (AC-5)', async () => {
    await show();
    bff.reply('POST', failure(500, 'unexpected'));

    await finalize();
    await reread(null);

    expectError();
    await press(cancelButton());
    expect(title()).toHaveFocus();
  });

  it('shows the banner and keeps the answers held when only they are not read (AC-5)', async () => {
    await show();
    bff.reply('POST', failure(500, 'unexpected'));
    bff.reply('GET', failure(500, 'unexpected'));

    await finalize();
    await reread(weekReview());

    expectError();
    expect(pageField()).toHaveValue('stored');
  });

  it('shows the banner at once offline and reads nothing again (AC-5)', async () => {
    await show();
    const post = bff.hold('POST');
    const reads = bff.gets().length;
    await finalize();
    goOffline();

    post(networkError);
    await tick();

    expectError();
    expect(refresh).not.toHaveBeenCalled();
    expect(bff.gets()).toHaveLength(reads);
    expect(bff.posts()).toHaveLength(1);
    await press(cancelButton());
    expect(rowButton()).toHaveFocus();
  });
});

describe('Finalizing and an ended session (AC-3, AC-5)', () => {
  it('leaves once when the call finds it, and shows no banner (AC-5)', async () => {
    await show();
    bff.reply('POST', failure(401, 'session_expired'));

    await finalize();

    expect(replace).toHaveBeenCalledExactlyOnceWith(
      expect.stringContaining('/en/session-expired?reason=expired'),
    );
    expect(errorAlert()).toBeNull();
    expect(dialogStatus()).toHaveTextContent('Finalizing…');
    expect(refresh).not.toHaveBeenCalled();
  });

  it('leaves once when the re-read finds it, and shows no banner (AC-5)', async () => {
    await show();
    bff.reply('GET', failure(401, 'session_expired'));

    await finalize();
    await reread(finalizedReview());

    expect(replace).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('/api/session/clear?'));
    expect(errorAlert()).toBeNull();
    expect(dialogStatus()).toHaveTextContent('Finalizing…');
  });
});

describe('Leaving the page while finalizing (AC-3)', () => {
  it('refreshes nothing, moves no focus and comes back closed (AC-3)', async () => {
    await show();
    const post = bff.hold('POST');
    await finalize();
    await setHidden(true);
    seedQueries();
    act(() => elsewhere().focus());

    post();
    await tick();

    expect(refresh).not.toHaveBeenCalled();
    expect(elsewhere()).toHaveFocus();
    expect(toastShown()).toBeNull();
    expect(invalidated()).toEqual([true, true]);
    expect(client.isMutating()).toBe(0);
    await setHidden(false);
    expect(queryDialog()).toBeNull();
  });
});
