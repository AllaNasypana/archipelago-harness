import { act, screen, within } from '@testing-library/react';
import { PAGE_TITLE_ID } from '@/components/ui/page-header';
import { getMessages, type Locale } from '@/features/i18n';
import { answers, failure, networkError } from '@/test/answers-bff';
import {
  bff,
  confirm,
  finalize,
  finalizedReview,
  openDialog,
  press,
  queryDialog,
  queryRow,
  reread,
  rerender,
  serve,
  setHidden,
  setUpFinalizePage,
  show,
  tick,
  title,
  user,
} from '@/test/finalize-week-harness';
import { weekGoalDays, weekReview } from '@/test/fixtures/week-review';
import { goOffline, goOnline } from '@/test/offline';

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

const QUESTIONS = [
  'What went well?',
  "What didn't go as planned?",
  'What will I change next week?',
];
const reflection = () => screen.getByRole('region', { name: 'Your Reflection' });
const inReflection = () => within(reflection());
const banner = (text: string) => screen.queryByText(text)?.closest('[role="status"]') ?? null;
const BANNER = {
  en: 'Finalized on Nov 28, 2026, 12:30 PM. Its contributions, progress updates, plan versions and answers are read-only.',
  uk: 'Фіналізовано 28 лист. 2026 р., 12:30. Його внески, оновлення прогресу, версії плану та відповіді доступні лише для перегляду.',
} as const;
/** Half a day ahead of UTC: neither the browser's zone nor its date. */
const review = () => finalizedReview({ timeZone: 'Pacific/Auckland' });
const loadError = () => inReflection().queryByText("Couldn't load your answers");
const retryButton = () => inReflection().getByRole('button', { name: /Try again/ });
const focusWindow = async () => {
  act(() => void window.dispatchEvent(new Event('focus')));
  await tick();
};
const expectNoFinalizeError = () => {
  expect(queryDialog()).toBeNull();
  expect(screen.queryByText('The week could not be finalized')).toBeNull();
};

/** The finalized week as AC-4 describes it. */
function expectFinalizedPage() {
  expect(banner(BANNER.en)).not.toBeNull();
  expect(inReflection().getByText('stored')).toBeInTheDocument();
  expect(screen.queryByRole('textbox')).toBeNull();
  expect(queryRow()).toBeNull();
}

describe('Finalized banner (AC-4)', () => {
  it.each(['en', 'uk'] as const)(
    'gives in %s the time of finalization in the zone of the week (AC-4)',
    async (locale: Locale) => {
      await show(weekReview(), locale);
      expect(screen.queryByText(BANNER[locale])).toBeNull();

      await rerender(review());

      expect(banner(BANNER[locale])).toHaveTextContent(
        getMessages(locale).focus.page.finalizedBanner.title,
      );
    },
  );
});

describe('A finalized week (AC-4)', () => {
  it('shows the review as the api gives it (AC-4)', async () => {
    await show(
      finalizedReview({ timeZone: 'Pacific/Auckland', weeklyAttention: [weekGoalDays()] }),
    );
    const part = (name: string) => within(screen.getByRole('region', { name }));
    const cellsOf = (name: string) =>
      within(
        part(name)
          .getByRole('rowheader', { name: /Read books/ })
          .closest('tr')!,
      )
        .getAllByRole('cell')
        .map((cell) => cell.textContent);

    expect(within(title()).getByText('Finalized')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Summary' })).toHaveTextContent('1 h 40 min');
    const [planned, actual, delta] = cellsOf('Attention Comparison');
    expect(planned).toContain('50%');
    expect(actual).toContain('40.0%');
    expect(delta).toContain('−10.0 pp');
    expect(
      part('Weekly Attention').getByRole('button', { name: /^Monday: 1 h\./ }),
    ).toBeInTheDocument();
    await press(part('Weekly Attention').getByRole('button', { name: 'Goal progress' }));
    const row = part('Weekly Attention')
      .getByRole('rowheader', { name: 'Read books' })
      .closest('tr')!;
    const [progress, change] = within(row).getAllByRole('cell');
    expect(progress).toHaveAccessibleName('Start 20%, End 35%');
    expect(change).toHaveTextContent('+15 pp');
    expect(banner(BANNER.en)).not.toBeNull();
  });

  it('shows each answer as text with its line breaks, and nothing to edit (AC-4)', async () => {
    serve(answers('one\ntwo', 3, { didNotGoAsPlanned: 'late', willChangeNextWeek: 'sleep' }));

    await show(review());

    expect(
      inReflection()
        .getAllByRole('heading', { level: 3 })
        .map((each) => each.textContent),
    ).toEqual(QUESTIONS);
    const [first] = inReflection().getAllByText(
      (_text, element) => element?.textContent === 'one\ntwo' && element.childElementCount === 0,
    );
    expect(first).toBeInTheDocument();
    expect(inReflection().getByText('late')).toBeInTheDocument();
    expect(inReflection().getByText('sleep')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(inReflection().queryByText(/Every answer is optional|^Saved$|\/ 2,000/)).toBeNull();
    expect(screen.queryByRole('button', { name: /Finalize Week|Reopen|Retry/ })).toBeNull();
  });

  it.each([
    ['empty', ''],
    ['spaces only', '   '],
    ['line breaks only', '\n\n'],
  ])('reads "No answer." for an answer that is %s (AC-4)', async (_name, value) => {
    serve(answers(value, 3, { didNotGoAsPlanned: value, willChangeNextWeek: 'sleep' }));

    await show(review());

    expect(inReflection().getAllByText('No answer.')).toHaveLength(2);
  });

  it('shows the skeletons while the answers are read, then the text (AC-4)', async () => {
    const release = bff.hold('GET');
    await show(review());
    expect(inReflection().getByText('Loading…').closest('[role="status"]')).not.toBeNull();

    release();
    await tick();

    expect(inReflection().getByText('stored')).toBeInTheDocument();
  });

  it('offers Try again after a failed read, then shows the text (AC-4)', async () => {
    bff.reply('GET', failure(500, 'unexpected'));
    await show(review());
    expect(loadError()).not.toBeNull();

    await press(retryButton());

    expect(inReflection().getByText('stored')).toBeInTheDocument();
  });

  it('keeps the text when a later re-read fails (AC-4)', async () => {
    await show(review());
    bff.reply('GET', failure(500, 'unexpected'));
    const reads = bff.gets().length;

    await focusWindow();

    expect(bff.gets()).toHaveLength(reads + 1);
    expect(inReflection().getByText('stored')).toBeInTheDocument();
    expect(loadError()).toBeNull();
  });

  it('takes the place of the fields, the focus of one going to the title (AC-4)', async () => {
    await show();
    act(() => screen.getByRole('textbox', { name: QUESTIONS[0] }).focus());

    await rerender(review());

    expect(screen.queryByRole('textbox')).toBeNull();
    expect(inReflection().getByText('stored')).toBeInTheDocument();
    expect(document.getElementById(PAGE_TITLE_ID)).toHaveFocus();
  });
});

describe('A finalized week that cannot be read again (AC-6)', () => {
  it('closes the dialog onto the load error of the page (AC-6)', async () => {
    await show();

    await finalize();
    await reread(null);

    expectNoFinalizeError();
    expect(screen.getByRole('heading', { name: "Couldn't load the week" })).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(queryRow()).toBeNull();
    expect(title()).toHaveFocus();
  });

  it('offline reads nothing until the connection returns (AC-6)', async () => {
    await show();
    const post = bff.hold('POST');
    const reads = bff.gets().length;
    await finalize();
    goOffline();

    post();
    await tick();

    expectNoFinalizeError();
    expect(refresh).not.toHaveBeenCalled();
    expect(bff.gets()).toHaveLength(reads);
    expect(queryRow()).toBeNull();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(loadError()).not.toBeNull();
    expect(screen.queryByText('stored')).toBeNull();
    expect(title()).toHaveFocus();

    goOnline();
    act(() => void window.dispatchEvent(new Event('online')));
    await tick();
    expect(refresh).toHaveBeenCalledTimes(1);
    await reread(review());

    expectFinalizedPage();
  });

  it.each([
    ['a 204', undefined],
    ['a failed call that finds it finalized', failure(500, 'unexpected')],
  ])('after %s never shows answers not read again as final (AC-6)', async (_name, reply) => {
    await show();
    await openDialog();
    if (reply) bff.reply('POST', reply);
    bff.reply('GET', failure(500, 'unexpected'));

    await confirm();
    await reread(review());

    expectNoFinalizeError();
    expect(loadError()).not.toBeNull();
    expect(screen.queryByText('stored')).toBeNull();
    expect(screen.queryByRole('textbox')).toBeNull();
    await press(retryButton());
    expect(inReflection().getByText('stored')).toBeInTheDocument();
  });
});

describe('Text kept after a finalization elsewhere (AC-7)', () => {
  it('says once on the page that the week is finalized (AC-7)', async () => {
    const heading = getMessages('en').focus.page.finalizedBanner.title;
    await show();
    bff.reply('PUT', failure(409, 'week_finalized'));
    await user.type(screen.getByRole('textbox', { name: QUESTIONS[0] }), ' lost');
    await tick(1000);

    await reread(review());

    expect(screen.getAllByText(heading)).toHaveLength(1);
    expect(inReflection().getByText('Your last change was not saved')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: QUESTIONS[0] })).toHaveValue('stored lost');

    await setHidden(true);
    await setHidden(false);

    expectFinalizedPage();
  });

  it('keeps the field and Retry of a failed save under a finalized review (AC-7)', async () => {
    await show();
    bff.reply('PUT', networkError);
    await user.type(screen.getByRole('textbox', { name: QUESTIONS[0] }), ' kept');
    await tick(1000);

    await rerender(review());

    expect(banner(BANNER.en)).not.toBeNull();
    expect(screen.getByRole('textbox', { name: QUESTIONS[0] })).toHaveValue('stored kept');
    expect(inReflection().getByRole('button', { name: /^Retry/ })).toBeInTheDocument();
    expect(queryRow()).toBeNull();
  });
});
