import { QueryClient, QueryClientProvider, useInfiniteQuery } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PAGE_TITLE_ID } from '@/components/ui/page-header';
import { ContributionDeleteAction } from '@/features/contributions/components/contribution-list/contribution-delete-action';
import { DeleteContribution } from '@/features/contributions/components/delete-contribution';
import { contributionListQueryOptions } from '@/features/contributions/utils/contribution-list-query';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';
import { bff, type BffReply } from './contribution-form-harness';
import { editRow, type LiveSource } from './edit-contribution-harness';

export { bff, reply } from './contribution-form-harness';
export { editRow, type EditRow, type LiveSource } from './edit-contribution-harness';

type Fetch = ReturnType<typeof vi.fn<typeof fetch>>;

export const DELETE_TITLE = {
  en: 'Delete this contribution?',
  uk: 'Видалити цей внесок?',
} as const;
const ACTION = { en: /^Delete:/, uk: /^Видалити:/ } as const;
const CONFIRM = { en: /^Delete(?!:)/, uk: /^Видалити(?!:)/ } as const;
const CANCEL = { en: 'Cancel', uk: 'Скасувати' } as const;

/** The rows the live list reads (`source.rows`), each with its Delete action, under one owner. */
function LiveRows({ locale }: { locale: Locale }) {
  const { data } = useInfiniteQuery(contributionListQueryOptions({}, () => false));
  const items = data?.pages.flatMap((page) => page.items) ?? [];
  return (
    <ul>
      {items.map((row) => (
        <li key={row.id}>
          <ContributionDeleteAction row={row} locale={locale} />
        </li>
      ))}
    </ul>
  );
}

function Page({ locale }: { locale: Locale }) {
  return (
    <main>
      <h1 id={PAGE_TITLE_ID} tabIndex={-1}>
        Contributions
      </h1>
      <DeleteContribution>
        <LiveRows locale={locale} />
      </DeleteContribution>
      <a href="#top">Outside link</a>
    </main>
  );
}

/** The real owner, action and dialog over a real list query; the spec fakes `fetch` and the router only. */
export function renderLiveDelete({
  locale = 'en',
  source = { rows: [editRow(1)] },
}: { locale?: Locale; source?: LiveSource } = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  render(
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <LeaveGuardProvider>
        <QueryClientProvider client={client}>
          <Page locale={locale} />
        </QueryClientProvider>
      </LeaveGuardProvider>
    </I18nProvider>,
  );
  return { user: userEvent.setup({ pointerEventsCheck: 0 }), invalidate, client, source };
}
export type DeleteHarness = ReturnType<typeof renderLiveDelete>;

/** `hidden`: an open dialog puts the page behind it out of the accessibility tree. */
export const deleteButtons = (locale: Locale = 'en') =>
  screen.queryAllByRole('button', { name: ACTION[locale], hidden: true });
export const deleteButton = (index = 0, locale: Locale = 'en') =>
  screen.getAllByRole('button', { name: ACTION[locale], hidden: true })[index] as HTMLElement;
export const deleteDialog = (locale: Locale = 'en') =>
  screen.getByRole('dialog', { name: DELETE_TITLE[locale] });
export const inDelete = (locale: Locale = 'en') => within(deleteDialog(locale));
export const confirmButton = (locale: Locale = 'en') =>
  inDelete(locale).getByRole('button', { name: CONFIRM[locale] });
export const queryConfirm = (locale: Locale = 'en') =>
  inDelete(locale).queryByRole('button', { name: CONFIRM[locale] });
export const cancelButton = (locale: Locale = 'en') =>
  inDelete(locale).getByRole('button', { name: CANCEL[locale] });
export const pageTitle = () => screen.getByRole('heading', { name: 'Contributions', hidden: true });

/** Waits for the list to load, then opens the n-th row's Delete. */
export async function openDelete({ user }: DeleteHarness, index = 0, locale: Locale = 'en') {
  await screen.findAllByRole('button', { name: ACTION[locale], hidden: true });
  await user.click(deleteButton(index, locale));
  return deleteDialog(locale);
}

/**
 * Answers `fetch` for a live page: `DELETE /api/contributions/<id>` by `del` (a list replies in
 * order, the last one repeating), the range total, and the list (`GET /api/contributions`) with
 * what `source.rows` holds at the time of the read; `source.hold` keeps a list read pending.
 */
export function routeDelete(
  fetchMock: Fetch,
  source: LiveSource,
  { del = () => bff(204) }: { del?: BffReply | BffReply[] } = {},
) {
  const queue = [del].flat();
  const take = () => (queue.length > 1 ? queue.shift() : queue[0]) as BffReply;
  fetchMock.mockImplementation(async (input, init) => {
    if (init?.method === 'DELETE') return take()();
    const url = new URL(String(input), 'http://localhost');
    if (url.pathname === '/api/contributions/total') return bff(200, { totalMinutes: 0, count: 0 });
    await source.hold;
    return bff(200, { items: source.rows, nextCursor: null });
  });
}
/** Every Delete request. */
export const deleteCalls = (fetchMock: Fetch) =>
  fetchMock.mock.calls.filter(([, init]) => init?.method === 'DELETE');
/** Every read of the list. */
export const readCalls = (fetchMock: Fetch) =>
  fetchMock.mock.calls.filter(
    ([input, init]) =>
      new URL(String(input), 'http://localhost').pathname === '/api/contributions' &&
      init?.method !== 'DELETE',
  );
