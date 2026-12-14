import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PAGE_TITLE_ID } from '@/components/ui/page-header';
import { DeleteContribution } from '@/features/contributions/components/delete-contribution';
import { EditContribution } from '@/features/contributions/components/edit-contribution';
import { GoalContributionsView } from '@/features/contributions/components/goal-contributions/goal-contributions-view';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';
import { bff, GOAL_RUN, PROJECT_HEALTH, TODAY, type BffReply } from './contribution-form-harness';
import { weekOfDate, type EditRow } from './edit-contribution-harness';

export { bff } from './contribution-form-harness';
export { editRow, type EditRow } from './edit-contribution-harness';

type Fetch = ReturnType<typeof vi.fn<typeof fetch>>;

/**
 * What the fake api answers the section with: the newest rows (`rows`), the section total
 * (`total`), a pending re-read (`hold`) and a failing read of the rows (`readFails`).
 */
export type GoalEditSource = {
  rows: EditRow[];
  total: { totalMinutes: number; count: number };
  hold?: Promise<void>;
  readFails?: boolean;
};

/** The Goal Details page title; the section heading is another heading, named "Contributions". */
export const GOAL_EDIT_PAGE_TITLE = 'Goal details page';

function Page() {
  return (
    <main>
      <h1 id={PAGE_TITLE_ID} tabIndex={-1}>
        {GOAL_EDIT_PAGE_TITLE}
      </h1>
      <EditContribution today={TODAY} latest={{ goalId: GOAL_RUN, to: TODAY }}>
        <DeleteContribution latest={{ goalId: GOAL_RUN, to: TODAY }}>
          <GoalContributionsView goalId={GOAL_RUN} projectId={PROJECT_HEALTH} today={TODAY} />
        </DeleteContribution>
      </EditContribution>
      <a href="#top">Outside link</a>
    </main>
  );
}

/**
 * Both real owners, the section, its hook and the Edit dialog over real queries; a spec fakes
 * `fetch` and routing.
 */
export function renderGoalEdit({ locale = 'en' }: { locale?: Locale } = {}) {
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
export type GoalEditHarness = ReturnType<typeof renderGoalEdit>;

const TOTAL = '/api/contributions/total';
const LATEST = '/api/contributions/latest';

/**
 * Answers `fetch`: `PATCH /api/contributions/<id>` by `patch` (a list replies in order, the last
 * one repeating), the week of a date, the day's total (it carries `excludeId`: nothing else that
 * day) and the section's total and five newest rows with what `source` holds at the time.
 */
export function routeGoalEdit(
  fetchMock: Fetch,
  source: GoalEditSource,
  { patch = () => bff(200, { id: 'c-1' }) }: { patch?: BffReply | BffReply[] } = {},
) {
  const queue = [patch].flat();
  const take = () => (queue.length > 1 ? queue.shift() : queue[0]) as BffReply;
  fetchMock.mockImplementation(async (input, init) => {
    if (init?.method === 'PATCH') return take()();
    const url = new URL(String(input), 'http://localhost');
    if (url.pathname === '/api/weeks/of')
      return bff(200, weekOfDate(url.searchParams.get('date') ?? ''));
    if (url.pathname === TOTAL && url.searchParams.has('excludeId'))
      return bff(200, { totalMinutes: 0, count: 0 });
    await source.hold;
    if (url.pathname === TOTAL) return bff(200, source.total);
    if (source.readFails) return bff(500, { code: 'unexpected' });
    return bff(200, { items: source.rows.slice(0, 5) });
  });
}
const pathOf = (input: unknown) => new URL(String(input), 'http://localhost').pathname;
/** Every save. */
export const saveCalls = (fetchMock: Fetch) =>
  fetchMock.mock.calls.filter(([, init]) => init?.method === 'PATCH');
/** The body of the n-th save. */
export const saveBody = (fetchMock: Fetch, call = 0) =>
  JSON.parse((saveCalls(fetchMock)[call]?.[1] as RequestInit).body as string) as Record<
    string,
    unknown
  >;
/** Every read of the five newest rows. */
export const rowReads = (fetchMock: Fetch) =>
  fetchMock.mock.calls.filter(([input]) => pathOf(input) === LATEST);
/** Every read of the section's total (not the day's). */
export const sectionTotalReads = (fetchMock: Fetch) =>
  fetchMock.mock.calls.filter(
    ([input]) =>
      pathOf(input) === TOTAL &&
      !new URL(String(input), 'http://localhost').searchParams.has('excludeId'),
  );
