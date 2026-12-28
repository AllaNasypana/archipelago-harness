import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Activity, type ReactElement } from 'react';
import type { Mock } from 'vitest';
import { toast } from 'sonner';
import { PageRereadListener } from '@/components/layout/page-reread-listener';
import { Toaster } from '@/components/ui/toaster';
import { CONTRIBUTIONS_QUERY_KEY } from '@/lib/utils/contributions-query-key';
import { PAST_WEEKS_QUERY_KEY } from '@/features/reflections/constants';
import { WeekReviewGate } from '@/features/reflections/components/reflection-view/week-review-gate';
import type { Locale } from '@/features/i18n';
import { getWeekReview } from '@/lib/api/get-week-review';
import { QUERY_DEFAULTS } from '@/providers/query-provider';
import { answers, answersBff, type Answers } from './answers-bff';
import { weekReview, type ReviewFixture } from './fixtures/week-review';
import { resetOnline } from './offline';
import { TestProviders } from './render-with-i18n';
import { tick as advance, useManualClock, WEEK } from './your-reflection-harness';

/**
 * Advances the clock twice: what React commits at the end of the first advance, as a closing
 * dialog, sets timers that the second one runs.
 */
export async function tick(milliseconds = 0) {
  await advance(milliseconds);
  await advance();
}

/** The BFF, the user and the query cache of the running test. */
export let bff: ReturnType<typeof answersBff>;
export let user: ReturnType<typeof useManualClock>;
export let client: QueryClient;

/** The refreshes of the page that have not ended yet. */
let refreshes: (() => void)[] = [];
let page: {
  draw: (gate: ReactElement, isHidden: boolean) => void;
  gate: ReactElement;
  isHidden: boolean;
  locale: Locale;
};

export function serve(initial: Answers = answers('stored')) {
  bff = answersBff(initial);
  vi.stubGlobal('fetch', bff.fetch);
}

/** What the gate renders for one read; `null` is a failed read. */
function output(review: ReviewFixture | null, locale: Locale) {
  vi.mocked(getWeekReview).mockResolvedValue(
    review ? { ok: true, data: review } : { ok: false, status: 500, error: { code: 'unexpected' } },
  );
  return WeekReviewGate({ locale, week: WEEK });
}

/** The week page as the server renders it, with a control outside of it and the listener. */
export async function show(review: ReviewFixture | null = weekReview(), locale: Locale = 'en') {
  const tree = (gate: ReactElement, isHidden: boolean) => (
    <TestProviders locale={locale}>
      <QueryClientProvider client={client}>
        <PageRereadListener />
        <button type="button">Elsewhere</button>
        <Activity mode={isHidden ? 'hidden' : 'visible'}>{gate}</Activity>
        <Toaster />
      </QueryClientProvider>
    </TestProviders>
  );
  const gate = await output(review, locale);
  const view = render(tree(gate, false));
  page = {
    draw: (next, isHidden) => view.rerender(tree(next, isHidden)),
    gate,
    isHidden: false,
    locale,
  };
  await tick();
}

/** The next server output of the same page, without the end of a refresh. */
export async function rerender(review: ReviewFixture | null) {
  page.gate = await output(review, page.locale);
  page.draw(page.gate, page.isHidden);
  await tick();
}

/** The refresh under way brings `review` and ends. */
export async function reread(review: ReviewFixture | null) {
  await rerender(review);
  const ended = refreshes;
  refreshes = [];
  await act(async () => ended.forEach((end) => end()));
  await tick();
}

export async function setHidden(isHidden: boolean) {
  page.isHidden = isHidden;
  page.draw(page.gate, isHidden);
  await tick();
}

export const finalizedReview = (overrides: Partial<ReviewFixture> = {}) =>
  weekReview({ status: 'finalized', finalizedAt: '2026-11-27T23:30:00.000Z', ...overrides });

export const title = () => screen.getByRole('heading', { level: 1, hidden: true });
/** By text: under an open dialog the button itself is `aria-hidden`, and then it has no name. */
export const elsewhere = () => screen.getByText('Elsewhere');
export const queryRow = () => screen.queryByRole('region', { name: 'Finalization', hidden: true });
export const rowButton = () => screen.getByRole('button', { name: /^Finalize Week/ });
export const queryDialog = () => screen.queryByRole('dialog');
export const dialog = () => screen.getByRole('dialog', { name: 'Finalize this week?' });
export const cancelButton = () => within(dialog()).getByRole('button', { name: 'Cancel' });
export const confirmButton = () => within(dialog()).getByRole('button', { name: /^Finalize Week/ });
export const toastShown = () => document.querySelector('[data-sonner-toast]');
export const isDisabled = (button: HTMLElement) =>
  button.hasAttribute('disabled') || button.getAttribute('aria-disabled') === 'true';

export async function press(element: HTMLElement) {
  await user.click(element);
  await tick();
}

export async function openDialog() {
  expect(queryRow()).not.toBeNull();
  await press(rowButton());
  return dialog();
}

export async function confirm() {
  await press(confirmButton());
}

export async function finalize() {
  await openDialog();
  await confirm();
}

/** Both lists that show the status of a week. */
const QUERY_KEYS = [PAST_WEEKS_QUERY_KEY, CONTRIBUTIONS_QUERY_KEY];
export const seedQueries = () => QUERY_KEYS.forEach((key) => client.setQueryData(key, {}));
export const invalidated = () => QUERY_KEYS.map((key) => client.getQueryState(key)?.isInvalidated);

/** For a spec of the week page: the spec mocks `next/navigation` and `getWeekReview` itself. */
export function setUpFinalizePage(replace: Mock<(url: string) => void>, refresh: Mock) {
  const original = window.location;

  beforeEach(() => {
    useManualClock();
    // An outside click lands on an element without pointer events.
    user = userEvent.setup({
      advanceTimers: (time) => vi.advanceTimersByTime(time),
      pointerEventsCheck: 0,
    });
    client = new QueryClient({ defaultOptions: QUERY_DEFAULTS });
    replace.mockReset();
    refresh.mockReset().mockImplementation(() => {
      const pending = Promise.withResolvers<void>();
      refreshes.push(() => pending.resolve());
      return pending.promise;
    });
    vi.mocked(getWeekReview).mockReset();
    serve();
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: {
        pathname: '/en/reflection',
        search: `?week=${WEEK}`,
        origin: original.origin,
        href: original.href,
        replace,
      },
    });
  });
  afterEach(async () => {
    bff.releaseAll();
    // The released calls start their refresh first: one never ended keeps every later transition
    // of React pending.
    await tick();
    await act(async () => refreshes.forEach((end) => end()));
    refreshes = [];
    await tick();
    act(() => {
      toast.dismiss();
    });
    await tick(10_000);
    vi.useRealTimers();
    vi.unstubAllGlobals();
    resetOnline();
    Object.defineProperty(window, 'location', { configurable: true, value: original });
  });
}
