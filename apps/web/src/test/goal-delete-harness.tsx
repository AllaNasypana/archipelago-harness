import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PAGE_TITLE_ID } from '@/components/ui/page-header';
import { DeleteContribution } from '@/features/contributions/components/delete-contribution';
import { EditContributionContext } from '@/features/contributions/components/edit-contribution-context';
import { GoalContributionsView } from '@/features/contributions/components/goal-contributions/goal-contributions-view';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';
import { bff, GOAL_RUN, PROJECT_HEALTH, TODAY, type BffReply } from './contribution-form-harness';
import type { EditRow } from './edit-contribution-harness';

export { bff } from './contribution-form-harness';
export { editRow, type EditRow } from './edit-contribution-harness';

type Fetch = ReturnType<typeof vi.fn<typeof fetch>>;

/**
 * What the fake api answers the section with: the newest rows (`rows`), the total (`total`), a
 * pending re-read (`hold`) and a failing one (`readFails`).
 */
export type GoalSource = {
  rows: EditRow[];
  total: { totalMinutes: number; count: number };
  hold?: Promise<void>;
  readFails?: boolean;
};

/** The Goal Details page title; the section heading is another heading, named "Contributions". */
export const GOAL_PAGE_TITLE = 'Goal details page';

function Page() {
  return (
    <main>
      <h1 id={PAGE_TITLE_ID} tabIndex={-1}>
        {GOAL_PAGE_TITLE}
      </h1>
      <EditContributionContext value={{ open: null }}>
        <DeleteContribution latest={{ goalId: GOAL_RUN, to: TODAY }}>
          <GoalContributionsView goalId={GOAL_RUN} projectId={PROJECT_HEALTH} today={TODAY} />
        </DeleteContribution>
      </EditContributionContext>
      <a href="#top">Outside link</a>
    </main>
  );
}

/** The real owner, section, hook and dialog over real queries; a spec fakes `fetch` and routing. */
export function renderGoalDelete({ locale = 'en' }: { locale?: Locale } = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  render(
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <LeaveGuardProvider>
        <QueryClientProvider client={client}>
          <Page />
        </QueryClientProvider>
      </LeaveGuardProvider>
    </I18nProvider>,
  );
  return { user: userEvent.setup({ pointerEventsCheck: 0 }), invalidate, client };
}
export type GoalDeleteHarness = ReturnType<typeof renderGoalDelete>;

/**
 * Answers `fetch`: `DELETE /api/contributions/<id>` by `del` (a list replies in order, the last
 * one repeating), the total and the five newest rows with what `source` holds at the time.
 */
export function routeGoalDelete(
  fetchMock: Fetch,
  source: GoalSource,
  { del = () => bff(204) }: { del?: BffReply | BffReply[] } = {},
) {
  const queue = [del].flat();
  const take = () => (queue.length > 1 ? queue.shift() : queue[0]) as BffReply;
  fetchMock.mockImplementation(async (input, init) => {
    if (init?.method === 'DELETE') return take()();
    const { pathname } = new URL(String(input), 'http://localhost');
    await source.hold;
    if (pathname === '/api/contributions/total') return bff(200, source.total);
    if (source.readFails) return bff(500, { code: 'unexpected' });
    return bff(200, { items: source.rows.slice(0, 5) });
  });
}
/** Every Delete request. */
export const goalDeleteCalls = (fetchMock: Fetch) =>
  fetchMock.mock.calls.filter(([, init]) => init?.method === 'DELETE');
/** Every read of the newest rows. */
export const latestCalls = (fetchMock: Fetch) =>
  fetchMock.mock.calls.filter(
    ([input]) =>
      new URL(String(input), 'http://localhost').pathname === '/api/contributions/latest',
  );
