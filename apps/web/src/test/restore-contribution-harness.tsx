import { QueryClient, QueryClientProvider, useInfiniteQuery } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PAGE_TITLE_ID } from '@/components/ui/page-header';
import { ContributionTable } from '@/features/contributions/components/contribution-list/contribution-table';
import { DeleteContributionContext } from '@/features/contributions/components/delete-contribution-context';
import { EditContributionContext } from '@/features/contributions/components/edit-contribution-context';
import { RestoreContribution } from '@/features/contributions/components/restore-contribution';
import type { ContributionListItem } from '@/features/contributions/types';
import { contributionListQueryOptions } from '@/features/contributions/utils/contribution-list-query';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';
import { bff } from './contribution-form-harness';

export { bff } from './contribution-form-harness';

type Fetch = ReturnType<typeof vi.fn<typeof fetch>>;
export type LiveRows = { rows: ContributionListItem[] };

/** An entry of 2 h 30 min of Goal `g-<goal>` of Project `p-<project>`, its week open, both archived by default. */
export const restoreRow = (
  n: number,
  {
    goal = n,
    project = 1,
    goalArchived = true,
    projectArchived = true,
    weekFinalized = false,
    goalCompleted = false,
  } = {},
): ContributionListItem => ({
  id: `c-${n}`,
  version: 1,
  date: '2026-12-03',
  durationMinutes: 150,
  note: null,
  goal: { id: `g-${goal}`, name: `Goal ${goal}`, archived: goalArchived, completed: goalCompleted },
  project: { id: `p-${project}`, name: `Project ${project}`, archived: projectArchived },
  weekFinalized,
});

function LiveRowsTable({ locale }: { locale: Locale }) {
  const { data } = useInfiniteQuery(contributionListQueryOptions({}, () => false));
  const items = data?.pages.flatMap((page) => page.items) ?? [];
  return <ContributionTable locale={locale} contributions={items} />;
}

/** The real owner, rows and actions over a real list query; the spec fakes `fetch` and the router only. */
export function renderLiveRestore({ locale = 'en' }: { locale?: Locale } = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  render(
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <LeaveGuardProvider>
        <QueryClientProvider client={client}>
          <main>
            <h1 id={PAGE_TITLE_ID} tabIndex={-1}>
              Contributions
            </h1>
            <EditContributionContext value={{ open: vi.fn() }}>
              <DeleteContributionContext value={{ open: vi.fn() }}>
                <RestoreContribution>
                  <LiveRowsTable locale={locale} />
                </RestoreContribution>
              </DeleteContributionContext>
            </EditContributionContext>
          </main>
        </QueryClientProvider>
      </LeaveGuardProvider>
    </I18nProvider>,
  );
  return { user: userEvent.setup({ pointerEventsCheck: 0 }), invalidate, client };
}
export type RestoreHarness = ReturnType<typeof renderLiveRestore>;

/**
 * Answers `fetch`: `POST /api/goals/<id>/restore` and `/api/projects/<id>/restore` by `goal` /
 * `project` (a 200 un-archives that entity in `live.rows`), the list with what `live.rows`
 * holds at the time of the read, and the range total.
 */
export function routeRestore(
  fetchMock: Fetch,
  live: LiveRows,
  {
    goal,
    project,
  }: {
    goal?: () => Response | Promise<Response>;
    project?: () => Response | Promise<Response>;
  } = {},
) {
  fetchMock.mockImplementation(async (input, init) => {
    const url = new URL(String(input), 'http://localhost');
    const restoring = /^\/api\/(goals|projects)\/([^/]+)\/restore$/.exec(url.pathname);
    if (init?.method === 'POST' && restoring) {
      const [, kind, id] = restoring as unknown as [string, 'goals' | 'projects', string];
      const answer = (kind === 'goals' ? goal : project) ?? (() => bff(200, { id }));
      const response = await answer();
      if (response.status === 200) {
        live.rows = live.rows.map((row) =>
          kind === 'goals' && row.goal.id === id
            ? { ...row, goal: { ...row.goal, archived: false } }
            : kind === 'projects' && row.project.id === id
              ? { ...row, project: { ...row.project, archived: false } }
              : row,
        );
      }
      return response;
    }
    if (url.pathname === '/api/contributions/total') return bff(200, { totalMinutes: 0, count: 0 });
    return bff(200, { items: live.rows, nextCursor: null });
  });
}
export const restoreCalls = (fetchMock: Fetch) =>
  fetchMock.mock.calls.filter(([, init]) => init?.method === 'POST');

export const restoreButton = (name: string | RegExp) =>
  screen.getByRole('button', { name }) as HTMLElement;
/** The row of Goal `n`, once the list has loaded. */
export const rowOf = async (n: number) =>
  (await screen.findByRole('link', { name: `Goal ${n}` })).closest('tr') as HTMLElement;
