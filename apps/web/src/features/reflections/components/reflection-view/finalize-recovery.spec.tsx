import { act, screen, within } from '@testing-library/react';
import { PAGE_TITLE_ID } from '@/components/ui/page-header';
import { answers, failure, networkError } from '@/test/answers-bff';
import {
  actionButton,
  answerOffline,
  bff,
  client,
  elsewhere,
  expectBanner,
  failed,
  finalize,
  finalizedReview,
  finalizeIn,
  invalidated,
  isDisabled,
  OUTCOME_TEXT,
  pageAlerts,
  press,
  queryDialog,
  queryRetry,
  queryRow,
  reconnect,
  refused,
  reread,
  retry,
  rowButton,
  seedQueries,
  setHidden,
  setUpFinalizePage,
  show,
  startFailed,
  tick,
  title,
  user,
} from '@/test/finalize-week-harness';
import { weekReview } from '@/test/fixtures/week-review';
import { focusWindow } from '@/test/your-reflection-harness';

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

const textbox = (name = 'What went well?') =>
  screen.getByRole<HTMLTextAreaElement>('textbox', { name });
const reflection = () => within(screen.getByRole('region', { name: 'Your Reflection' }));
const loadError = () => screen.queryByText("Couldn't load your answers");
const pageLoadError = () => screen.queryByRole('heading', { name: "Couldn't load the week" });
const tryAgain = () => press(screen.getByRole('button', { name: /Try again/ }));
/** No field and no text that was read before the review turned finalized. */
const expectNothingHeld = () => {
  expect(screen.queryByRole('textbox')).toBeNull();
  for (const text of ['stored', 'earlier']) expect(screen.queryByText(text)).toBeNull();
};

/** A call whose answer waits for the next review that is read. */
async function startWaiting(reply: () => Response, how: 'offline' | 'unread') {
  await show();
  if (how === 'offline') return answerOffline(reply, finalize);
  bff.reply('POST', reply);
  await finalize();
  await reread(null);
}

const CALLS = [
  ['failed', failed],
  ['refused', refused],
] as const;

describe('A waiting finalization meets a finalized week (US-08-10-web AC-4)', () => {
  it.each(CALLS)('by reconnect, after a %s call (AC-4)', async (_name, reply) => {
    await startWaiting(reply, 'offline');
    const early = bff.hold('GET');
    const judged = bff.hold('GET');
    await reconnect();
    bff.store(answers('earlier', 6));
    early();
    await tick();

    await reread(finalizedReview());

    expectNothingHeld();
    expect(reflection().getByText('Loading…')).toBeInTheDocument();
    expect(pageAlerts()).toEqual([]);
    bff.store(answers('theirs', 7));
    judged();
    await tick();
    expect(reflection().getByText('theirs')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(pageAlerts()).toEqual([]);
  });

  it.each(CALLS)('by Try again, after a %s call (AC-4)', async (_name, reply) => {
    await startWaiting(reply, 'unread');
    expect(pageLoadError()).not.toBeNull();
    bff.store(answers('theirs', 7));
    const judged = bff.hold('GET');

    await tryAgain();
    await reread(finalizedReview());

    expectNothingHeld();
    expect(reflection().getByText('Loading…')).toBeInTheDocument();
    judged();
    await tick();
    expect(reflection().getByText('theirs')).toBeInTheDocument();
    expect(pageAlerts()).toEqual([]);
  });

  it('shows the load error, then the stored answers, when that read fails (AC-4)', async () => {
    await startWaiting(failed, 'offline');
    bff.reply('GET', failed);
    bff.reply('GET', failed);
    await reconnect();

    await reread(finalizedReview());

    expectNothingHeld();
    expect(loadError()).not.toBeNull();
    expect(pageAlerts()).toEqual([]);
    bff.store(answers('theirs', 7));
    await tryAgain();
    expect(reflection().getByText('theirs')).toBeInTheDocument();
  });
});

describe('Offline after a failed call (US-08-10-web AC-5)', () => {
  it.each([
    ['en', 'the dialog'],
    ['en', 'Retry'],
    ['uk', 'the dialog'],
    ['uk', 'Retry'],
  ] as const)('says in %s that it could not check, from %s (AC-5)', async (locale, from) => {
    const text = OUTCOME_TEXT[locale];
    await show(weekReview(), locale);
    if (from === 'Retry') {
      bff.reply('POST', failed);
      await finalizeIn(locale);
      await reread(weekReview());
      expectBanner('failed', locale);
    }
    const refreshed = refresh.mock.calls.length;
    const reads = bff.gets().length;
    const send =
      from === 'Retry'
        ? () => press(screen.getByRole('button', { name: new RegExp(`^${text.retry}`) }))
        : () => finalizeIn(locale);

    await answerOffline(networkError, send);

    expectBanner('notChecked', locale);
    expect(title()).toHaveFocus();
    expect(isDisabled(actionButton(locale))).toBe(true);
    expect(actionButton(locale)).toHaveAccessibleDescription(text.unchecked);
    expect(refresh).toHaveBeenCalledTimes(refreshed);
    expect(bff.gets()).toHaveLength(reads);
  });

  it.each(['en', 'uk'] as const)(
    'says in %s after a refusal that the data changed (AC-5)',
    async (locale) => {
      await show(weekReview(), locale);

      await answerOffline(refused, () => finalizeIn(locale));

      expectBanner('changedOffline', locale);
      expect(isDisabled(actionButton(locale))).toBe(true);
      expect(actionButton(locale)).toHaveAccessibleDescription(OUTCOME_TEXT[locale].unchecked);

      await reconnect();
      await reread(weekReview());

      expectBanner('changed', locale);
      expect(isDisabled(actionButton(locale))).toBe(false);
    },
  );

  it.each([
    ['a finalized week', finalizedReview(), null],
    ['a pending week', weekReview(), 'failed'],
    ['a changed week', weekReview({ reviewVersion: 'review-2' }), 'changed'],
    ['a review not read', null, null],
  ] as const)(
    'keeps the banner until the re-read after the return brings %s (AC-5)',
    async (_name, next, banner) => {
      await show();
      await answerOffline(networkError, finalize);
      act(() => elsewhere().focus());
      await reconnect();
      expectBanner('notChecked');
      const judged = next?.status === 'pending' ? bff.hold('GET') : null;

      await reread(next);
      if (judged) {
        expectBanner('notChecked');
        judged();
        await tick();
      }

      if (banner) expectBanner(banner);
      else expect(pageAlerts()).toEqual([]);
      expect(queryRetry() !== null).toBe(banner === 'failed');
      expect(queryRow() === null).toBe(!banner);
      expect(pageLoadError() !== null).toBe(next === null);
      expect(elsewhere()).toHaveFocus();
      expect(bff.posts()).toHaveLength(1);
    },
  );

  it('keeps the banner at an edit, the row with the line of the save (AC-6)', async () => {
    await startWaiting(networkError, 'offline');
    expectBanner('notChecked');

    await user.type(textbox(), '!');

    expectBanner('notChecked');
    expect(rowButton()).toHaveAccessibleDescription(
      'Finalize Week is available when your answers are saved.',
    );
  });

  it('offers Finalize Week, with no banner, once an edit is saved and read (AC-6)', async () => {
    await startWaiting(networkError, 'offline');
    expectBanner('notChecked');
    await user.type(textbox(), '!');
    await tick(1000);

    await reconnect();
    await reread(weekReview());

    expect(pageAlerts()).toEqual([]);
    expect(queryRetry()).toBeNull();
    expect(isDisabled(rowButton())).toBe(false);
  });
});

describe('A review not read after the call (US-08-10-web AC-5)', () => {
  it.each([
    ['failed', failed, weekReview(), 'failed'],
    ['failed', failed, weekReview({ reviewVersion: 'review-2' }), 'changed'],
    ['failed', failed, finalizedReview(), null],
    ['refused', refused, weekReview(), 'changed'],
    ['refused', refused, finalizedReview(), null],
  ] as const)(
    'says nothing after a %s call until Try again reads it (%#) (AC-5)',
    async (_name, reply, next, banner) => {
      await startWaiting(reply, 'unread');

      expect(pageLoadError()).not.toBeNull();
      expect(pageAlerts()).toEqual([]);
      expect(queryRow()).toBeNull();
      expect(title()).toHaveFocus();

      await tryAgain();
      await reread(null);
      expect(pageLoadError()).not.toBeNull();
      expect(pageAlerts()).toEqual([]);

      await tryAgain();
      await reread(next);

      if (banner) expectBanner(banner);
      else expect(pageAlerts()).toEqual([]);
      expect(queryRetry() !== null).toBe(banner === 'failed');
      expect(queryRow() === null).toBe(!banner);
    },
  );

  it.each([
    ['failed', failed, 'failed'],
    ['refused', refused, 'changed'],
  ] as const)(
    'does not bring the offline banner back after a load error, %s call (AC-5)',
    async (_name, reply, banner) => {
      await startWaiting(reply, 'offline');
      expect(pageAlerts()).toHaveLength(1);
      await reconnect();
      await reread(null);
      expect(pageLoadError()).not.toBeNull();
      expect(pageAlerts()).toEqual([]);
      await tryAgain();
      const judged = bff.hold('GET');

      await reread(weekReview());

      expect(pageAlerts()).toEqual([]);
      expect(isDisabled(rowButton())).toBe(true);
      expect(rowButton()).toHaveAccessibleDescription(OUTCOME_TEXT.en.unchecked);
      judged();
      await tick();
      expectBanner(banner);
    },
  );
});

describe('A pending week whose answers are not read (US-08-10-web AC-7)', () => {
  it('has the conflict banner and no answer held after a refusal (AC-7)', async () => {
    await show();
    bff.reply('POST', refused);
    bff.reply('GET', failed);

    await finalize();
    await reread(weekReview());

    expectBanner('changed');
    expect(loadError()).not.toBeNull();
    expectNothingHeld();
    expect(isDisabled(rowButton())).toBe(true);
    expect(rowButton()).toHaveAccessibleDescription(
      'Finalize Week is available when your answers are loaded.',
    );
    await tryAgain();
    expect(textbox()).toHaveValue('stored');
    expect(isDisabled(rowButton())).toBe(false);
  });

  it('keeps unsaved text and its save state (AC-7)', async () => {
    await startWaiting(refused, 'unread');
    expect(queryDialog()).toBeNull();
    bff.reply('PUT', failed);
    await user.type(textbox(), ' typed');
    await tick(1000);
    bff.reply('GET', failed);

    await tryAgain();
    await reread(weekReview());

    expectBanner('changed');
    expect(textbox()).toHaveValue('stored typed');
    expect(reflection().getByText('Save Failed')).toBeInTheDocument();
    expect(rowButton()).toHaveAccessibleDescription(
      'Your last change is not saved. Retry the save to finalize the week.',
    );
  });

  it('keeps the answers held and offers a retry after a failure (AC-7)', async () => {
    await show();
    bff.reply('POST', failed);
    bff.reply('GET', failed);

    await finalize();
    await reread(weekReview());

    expectBanner('failed');
    expect(textbox()).toHaveValue('stored');
    expect(queryRetry()).not.toBeNull();
  });

  it('treats a failure with a changed review as a refusal, also once finalized (AC-7)', async () => {
    await show();
    bff.reply('POST', failed);
    bff.reply('GET', failed);
    await finalize();
    await reread(weekReview({ reviewVersion: 'review-2' }));
    expectBanner('changed');
    expect(loadError()).not.toBeNull();
    expectNothingHeld();
    bff.reply('GET', failed);

    await focusWindow();
    await reread(finalizedReview());

    expect(pageAlerts()).toEqual([]);
    expect(loadError()).not.toBeNull();
    expectNothingHeld();
  });
});

describe('A page that changes under a banner (US-08-10-web AC-2, AC-4)', () => {
  const BANNERS = [
    ['changed', refused],
    ['failed', failed],
  ] as const;

  async function startWith(banner: 'changed' | 'failed', reply: () => Response) {
    await show();
    bff.reply('POST', reply);
    await finalize();
    await reread(weekReview());
    expectBanner(banner);
  }

  it.each(BANNERS)(
    'hides the %s banner with an unread review and brings it back (AC-5)',
    async (banner, reply) => {
      await startWith(banner, reply);

      await focusWindow();
      await reread(null);
      expect(pageLoadError()).not.toBeNull();
      expect(pageAlerts()).toEqual([]);
      await focusWindow();
      await reread(weekReview());

      expectBanner(banner);
    },
  );

  it.each(BANNERS)(
    'drops the %s banner when the week is finalized elsewhere (AC-4)',
    async (banner, reply) => {
      await startWith(banner, reply);

      await focusWindow();
      await reread(finalizedReview());

      expect(pageAlerts()).toEqual([]);
      expect(queryRow()).toBeNull();
      expect(screen.queryByRole('textbox')).toBeNull();
    },
  );

  it.each(['the call', 'the re-read'])(
    'leaves once, with no banner, when %s of a retry finds the session ended (AC-4)',
    async (where) => {
      await startFailed();
      const ended = failure(401, 'session_expired');
      bff.reply(where === 'the call' ? 'POST' : 'GET', ended);

      await retry();
      if (where === 'the re-read') await reread(weekReview());

      expect(replace).toHaveBeenCalledTimes(1);
      expect(pageAlerts()).toEqual([]);
    },
  );

  it('forgets the outcome when the page is left (AC-4)', async () => {
    await startFailed();

    await setHidden(true);
    await setHidden(false);

    expect(pageAlerts()).toEqual([]);
    expect(queryRetry()).toBeNull();
    expect(rowButton()).toBeInTheDocument();
  });

  it('neither refreshes nor moves the focus when left during a retry (AC-4)', async () => {
    await startFailed();
    const post = bff.hold('POST');
    await retry();
    await setHidden(true);
    seedQueries();
    act(() => elsewhere().focus());
    const refreshed = refresh.mock.calls.length;

    post(failed);
    await tick();

    expect(refresh).toHaveBeenCalledTimes(refreshed);
    expect(elsewhere()).toHaveFocus();
    expect(document.getElementById(PAGE_TITLE_ID)).not.toHaveFocus();
    expect(invalidated()).toEqual([true, true]);
    expect(client.isMutating()).toBe(0);
    await setHidden(false);
    expect(pageAlerts()).toEqual([]);
    expect(queryRetry()).toBeNull();
    expect(rowButton()).toBeInTheDocument();
  });
});
