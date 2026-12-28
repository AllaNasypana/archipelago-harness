import { act, screen, within } from '@testing-library/react';
import { getMessages } from '@/features/i18n';
import { answers, networkError } from '@/test/answers-bff';
import {
  actionButton,
  bff,
  cancelButton,
  elsewhere,
  expectBanner,
  failed,
  finalize,
  finalizedReview,
  finalizeIn,
  isDisabled,
  openDialog,
  OUTCOME_TEXT,
  pageAlerts,
  press,
  queryDialog,
  queryRetry,
  queryRow,
  refused,
  reread,
  retry,
  rowButton,
  setUpFinalizePage,
  show,
  startFailed,
  answerOffline,
  tick,
  title,
  toastShown,
  user,
} from '@/test/finalize-week-harness';
import { weekGoalDays, weekReview } from '@/test/fixtures/week-review';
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
const bodies = () => bff.posts().map((call) => call.body);
const statusTexts = () => screen.queryAllByRole('status').map((status) => status.textContent);
const isBefore = (first: Element, second: Element) =>
  Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING);

describe('A refused finalization (US-08-10-web AC-1)', () => {
  it.each([
    ['en', '2 h 10 min'],
    ['uk', '2 год 10 хв'],
  ] as const)(
    'closes the dialog onto the new review under the conflict banner in %s (AC-1)',
    async (locale, tracked) => {
      await show(weekReview(), locale);
      bff.reply('POST', refused);

      await finalizeIn(locale);
      expect(pageAlerts()).toEqual([]);
      expect(queryDialog()).not.toBeNull();
      const get = bff.hold('GET');
      await reread(weekReview({ reviewVersion: 'review-2', trackedMinutes: 130 }));
      expect(queryDialog()).not.toBeNull();
      expect(pageAlerts().filter((alert) => !screen.getByRole('dialog').contains(alert))).toEqual(
        [],
      );
      get();
      await tick();

      expect(queryDialog()).toBeNull();
      const banner = expectBanner('changed', locale);
      expect(banner).toBe(screen.getByRole('alert'));
      const summary = screen.getByRole('region', {
        name: getMessages(locale).dashboard.summary.label,
      });
      expect(summary).toHaveTextContent(tracked);
      expect(isBefore(title(), banner)).toBe(true);
      expect(isBefore(banner, summary)).toBe(true);
      expect(title()).toHaveFocus();
      expect(isDisabled(actionButton(locale))).toBe(false);
      expect(bff.posts()).toHaveLength(1);
      expect(toastShown()).toBeNull();
    },
  );

  it('shows the conflict also when no version has changed (AC-1)', async () => {
    await show();
    bff.reply('POST', refused);

    await finalize();
    await reread(weekReview());

    expectBanner('changed');
    expect(queryRetry()).toBeNull();
  });

  it('keeps the banner until a new confirmation, which sends the new versions (AC-1)', async () => {
    await show();
    bff.reply('POST', refused);
    await finalize();
    bff.store(answers('later', 4));
    await reread(weekReview({ reviewVersion: 'review-2' }));
    expectBanner('changed');

    await openDialog();
    await press(cancelButton());
    expectBanner('changed');
    expect(rowButton()).toHaveFocus();

    bff.hold('POST');
    await finalize();

    expect(pageAlerts()).toEqual([]);
    expect(bodies()[1]).toEqual({ reviewVersion: 'review-2', answersVersion: 4 });
  });

  it('keeps the view, the filter and the plan version of the review (AC-1)', async () => {
    const review = weekReview({ weeklyAttention: [weekGoalDays()] });
    const button = (name: string | RegExp) => screen.getByRole('button', { name });
    const chip = () =>
      within(screen.getByRole('group', { name: 'Goals shown' })).getByRole('button', {
        name: /Read books/,
      });
    await show(review);
    await press(button('Original Plan v1'));
    await press(chip());
    await press(button('By goal'));
    bff.reply('POST', refused);

    await finalize();
    await reread({ ...review, reviewVersion: 'review-2' });

    expectBanner('changed');
    expect(button('Original Plan v1')).toHaveAttribute('aria-pressed', 'true');
    expect(button('By goal')).toHaveAttribute('aria-pressed', 'true');
    expect(chip()).toHaveAttribute('aria-pressed', 'false');
  });
});

describe('A failed finalization of a pending week (US-08-10-web AC-2)', () => {
  it.each([
    ['en', 'a 500', failed],
    ['en', 'a network error', networkError],
    ['uk', 'a 500', failed],
    ['uk', 'a network error', networkError],
  ] as const)('offers Retry Finalization in %s after %s (AC-2)', async (locale, _name, reply) => {
    await show(weekReview(), locale);
    bff.reply('POST', reply);

    await finalizeIn(locale);
    expect(pageAlerts()).toEqual([]);
    const get = bff.hold('GET');
    await reread(weekReview());
    expect(queryDialog()).not.toBeNull();
    expect(pageAlerts()).toEqual([]);
    get();
    await tick();

    expect(queryDialog()).toBeNull();
    expectBanner('failed', locale);
    expect(title()).toHaveFocus();
    const text = OUTCOME_TEXT[locale];
    const button = screen.getByRole('button', { name: new RegExp(`^${text.retry}`) });
    expect(isDisabled(button)).toBe(false);
    expect(screen.queryByRole('button', { name: new RegExp(`^${text.action}`) })).toBeNull();
    expect(bff.posts()).toHaveLength(1);
    expect(toastShown()).toBeNull();
  });
});

describe('Retry Finalization (US-08-10-web AC-3)', () => {
  it('sends the first request once more, without a dialog, for two presses (AC-3)', async () => {
    await startFailed();
    bff.hold('POST');

    await retry();
    await retry();

    expect(queryDialog()).toBeNull();
    expect(pageAlerts()).toEqual([]);
    expect(bff.posts()).toHaveLength(2);
    expect(bodies()[1]).toEqual(bodies()[0]);
  });

  it.each([
    ['a 204', undefined, finalizedReview()],
    ['a failure', failed, weekReview()],
  ])(
    'stays busy with read-only answers until the re-read after %s ends (AC-3)',
    async (_name, reply, next) => {
      await startFailed();
      const post = bff.hold('POST');
      const expectBusy = () => {
        const button = queryRetry();
        expect(button).toHaveAttribute('aria-busy', 'true');
        expect(statusTexts()).toContain('Finalizing…');
        expect(textbox()).toHaveAttribute('readonly');
        expect(pageAlerts()).toEqual([]);
      };

      await retry();
      expectBusy();
      post(reply);
      await tick();
      expectBusy();
      const get = bff.hold('GET');
      await reread(next);
      expectBusy();
      get();
      await tick();

      expect(statusTexts()).not.toContain('Finalizing…');
      if (reply) expect(textbox()).not.toHaveAttribute('readonly');
      else expect(screen.queryByRole('textbox')).toBeNull();
      expect(title()).toHaveFocus();
    },
  );

  it('ends on the finalized page after a success (AC-3)', async () => {
    await startFailed();
    act(() => elsewhere().focus());

    await retry();
    await reread(finalizedReview());

    expect(pageAlerts()).toEqual([]);
    expect(queryRow()).toBeNull();
    expect(screen.getByText('stored')).toBeInTheDocument();
    expect(title()).toHaveFocus();
  });

  it('ends on the conflict after a refusal (AC-3)', async () => {
    await startFailed();
    bff.reply('POST', refused);

    await retry();
    await reread(weekReview());

    expectBanner('changed');
    expect(queryRetry()).toBeNull();
    expect(isDisabled(rowButton())).toBe(false);
    expect(title()).toHaveFocus();
  });

  it('shows a new banner and Retry again after another failure (AC-3)', async () => {
    await startFailed();
    const first = expectBanner('failed');
    bff.reply('POST', failed);

    await retry();
    await reread(weekReview());

    expect(expectBanner('failed')).not.toBe(first);
    expect(queryRetry()).not.toBeNull();
    expect(title()).toHaveFocus();
  });

  it.each(['offline', 'with the review not read'])(
    'shows no banner and no row after a 204 %s (AC-3)',
    async (how) => {
      await startFailed();

      if (how === 'offline') {
        await answerOffline(() => new Response(null, { status: 204 }), retry);
      } else {
        await retry();
        await reread(null);
      }

      expect(pageAlerts()).toEqual([]);
      expect(queryRow()).toBeNull();
      expect(title()).toHaveFocus();
    },
  );
});

describe('A week found finalized by a retry (US-08-10-web AC-4)', () => {
  it.each([
    ['a failed', failed],
    ['a refused', refused],
  ])('is shown as finalized after %s call, without a banner (AC-4)', async (_name, reply) => {
    await startFailed();
    bff.reply('POST', reply);

    await retry();
    expect(pageAlerts()).toEqual([]);
    await reread(finalizedReview());

    expect(pageAlerts()).toEqual([]);
    expect(queryRow()).toBeNull();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(title()).toHaveFocus();
    expect(toastShown()).toBeNull();
    expect(bff.posts()).toHaveLength(2);
  });
});

describe('A retry on offer (US-08-10-web AC-6)', () => {
  it('ends at an edit, and Finalize Week sends the saved version (AC-6)', async () => {
    await startFailed();

    await user.type(textbox(), '!');

    expect(pageAlerts()).toEqual([]);
    expect(queryRetry()).toBeNull();
    expect(isDisabled(rowButton())).toBe(true);
    expect(rowButton()).toHaveAccessibleDescription(
      'Finalize Week is available when your answers are saved.',
    );
    await tick(1000);
    await focusWindow();
    await reread(weekReview());
    expect(pageAlerts()).toEqual([]);
    expect(isDisabled(rowButton())).toBe(false);

    await finalize();

    expect(bodies()[1]).toEqual({ reviewVersion: 'review-1', answersVersion: 4 });
  });

  it.each([
    ['a new review', answers('stored'), 'review-2'],
    ['new answers only', answers('theirs', 4), 'review-1'],
  ])(
    'turns into the conflict at a re-read with %s, the focus kept (AC-6)',
    async (_name, stored, reviewVersion) => {
      await startFailed();
      act(() => elsewhere().focus());
      bff.store(stored);

      await focusWindow();
      await reread(weekReview({ reviewVersion }));

      expectBanner('changed');
      expect(queryRetry()).toBeNull();
      expect(isDisabled(rowButton())).toBe(false);
      expect(elsewhere()).toHaveFocus();
    },
  );
});
