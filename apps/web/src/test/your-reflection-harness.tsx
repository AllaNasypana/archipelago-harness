import { notifyManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Activity } from 'react';
import { PageRereadListener } from '@/components/layout/page-reread-listener';
import { PAGE_TITLE_ID } from '@/components/ui/page-header';
import { Toaster } from '@/components/ui/toaster';
import { YourReflection } from '@/features/reflections/components/reflection-view/your-reflection';
import type { Locale } from '@/features/i18n';
import { QUERY_DEFAULTS } from '@/providers/query-provider';
import { TestProviders } from './render-with-i18n';

export const WEEK = '2026-11-16';

export type PageProps = {
  status?: 'pending' | 'finalized' | null;
  isHidden?: boolean;
  isMounted?: boolean;
  locale?: Locale;
};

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
          {isMounted && <YourReflection week={WEEK} status={status} />}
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
