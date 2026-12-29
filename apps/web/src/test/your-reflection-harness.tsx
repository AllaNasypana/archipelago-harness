import { notifyManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Activity } from 'react';
import type { Mock } from 'vitest';
import { toast } from 'sonner';
import { PageRereadListener } from '@/components/layout/page-reread-listener';
import { PAGE_TITLE_ID } from '@/components/ui/page-header';
import { Toaster } from '@/components/ui/toaster';
import { YourReflection } from '@/features/reflections/components/reflection-view/your-reflection';
import type { Locale } from '@/features/i18n';
import { QUERY_DEFAULTS } from '@/providers/query-provider';
import { answers, answersBff, type Answers } from './answers-bff';
import { resetOnline } from './offline';
import { TestProviders } from './render-with-i18n';

export const WEEK = '2026-11-16';

export type PageProps = {
  /** The status of the review the page passes on; `null` is a failed read. */
  status?: 'pending' | 'finalized' | null;
  isHidden?: boolean;
  isMounted?: boolean;
  locale?: Locale;
};

export const reviewOf = (status: 'pending' | 'finalized' | null) =>
  status && { weekStart: WEEK, weekEnd: '2026-11-22', status, reviewVersion: 'review-1' };

/** Your Reflection on a page with a title, the re-read listener and the toasts. */
export function renderReflection(first: PageProps = {}) {
  const client = new QueryClient({ defaultOptions: QUERY_DEFAULTS });
  const page = ({ status = 'pending', isHidden, isMounted = true, locale = 'en' }: PageProps) => (
    <TestProviders locale={locale}>
      <QueryClientProvider client={client}>
        <PageRereadListener />
        <h1 id={PAGE_TITLE_ID} tabIndex={-1}>
          Week
        </h1>
        <button type="button">Elsewhere</button>
        <Activity mode={isHidden ? 'hidden' : 'visible'}>
          {isMounted && <YourReflection week={WEEK} review={reviewOf(status)} />}
        </Activity>
        <Toaster />
      </QueryClientProvider>
    </TestProviders>
  );
  const view = render(page(first));
  return { ...view, update: (next: PageProps) => view.rerender(page(next)) };
}

/** Advances the fake clock and lets what it started render. */
export const tick = (milliseconds = 0) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(milliseconds);
  });

/** The window gets the focus back, which re-reads the page. */
export const focusWindow = async () => {
  act(() => void window.dispatchEvent(new Event('focus')));
  await tick();
};

/**
 * Fake timers that Testing Library and user-event can wait with: both look for a `jest` global.
 * `vi.unstubAllGlobals` removes it. TanStack Query tells React in a microtask: its 0 ms timer, set
 * while the clock advances, would fire only after the next advance.
 */
export function useManualClock() {
  vi.useFakeTimers();
  notifyManager.setScheduler(queueMicrotask);
  vi.stubGlobal('jest', { advanceTimersByTime: (time: number) => vi.advanceTimersByTime(time) });
  return userEvent.setup({ advanceTimers: (time) => vi.advanceTimersByTime(time) });
}

export const section = () => screen.getByRole('region', { name: 'Your Reflection' });
export const querySection = () => screen.queryByRole('region', { name: 'Your Reflection' });
export const heading = () => screen.getByRole('heading', { name: 'Your Reflection' });
export const field = (name = 'What went well?') =>
  screen.getByRole<HTMLTextAreaElement>('textbox', { name });
export const retryButton = () => screen.getByRole('button', { name: /^Retry/ });
export const queryRetry = () => screen.queryByRole('button', { name: /^Retry/ });

/** The save state shown, each of them inside a status region. */
export function saveStatus(): string | null {
  for (const text of ['Saving…', 'Saved', 'Save Failed']) {
    const found = within(section()).queryByText(text, { exact: true });
    if (found) {
      expect(found.closest('[role="status"]')).not.toBeNull();
      return text;
    }
  }
  return null;
}

/** The BFF and the user of the running test, set by `setUpReflectionPage` and `serve`. */
export let bff: ReturnType<typeof answersBff>;
export let user: ReturnType<typeof useManualClock>;

export function serve(initial?: Answers) {
  bff = answersBff(initial);
  vi.stubGlobal('fetch', bff.fetch);
  return bff;
}

export async function open(props: PageProps = {}) {
  const page = renderReflection(props);
  await tick();
  return page;
}

/** Types, lets the second end and leaves the save answered by `reply`. */
export async function typeAndSave(text: string) {
  await user.type(field(), text);
  await tick(1000);
}

/**
 * For a spec of the week page: a manual clock, a served week and a `window.location` whose
 * `replace` is the spec's. The spec mocks `next/navigation` itself.
 */
export function setUpReflectionPage(replace: Mock<(url: string) => void>, refresh: Mock) {
  const original = window.location;

  beforeEach(() => {
    user = useManualClock();
    replace.mockReset();
    refresh.mockReset();
    serve(answers());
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
    await tick();
    act(() => {
      toast.dismiss();
    });
    await tick(10_000);
    vi.useRealTimers();
    vi.unstubAllGlobals();
    resetOnline();
    Reflect.deleteProperty(document, 'visibilityState');
    Object.defineProperty(window, 'location', { configurable: true, value: original });
  });
}
