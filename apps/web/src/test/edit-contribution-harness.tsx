import { QueryClient, QueryClientProvider, useInfiniteQuery } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AddContribution } from '@/features/contributions/components/add-contribution';
import { AddContributionDialog } from '@/features/contributions/components/contribution-form-gate/add-contribution-dialog';
import { AddContributionTrigger } from '@/features/contributions/components/add-contribution-trigger';
import { ContributionEditAction } from '@/features/contributions/components/contribution-list/contribution-edit-action';
import { EditContribution } from '@/features/contributions/components/contribution-edit-gate/edit-contribution';
import { contributionListQueryOptions } from '@/features/contributions/utils/contribution-list-query';
import type { EditableContribution } from '@/features/contributions/types';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';
import { bff, FORM, GOAL_RUN, L, TODAY, type BffReply } from './contribution-form-harness';

export { bff, fails, reply, TODAY } from './contribution-form-harness';

export type EditRow = EditableContribution & { weekFinalized: boolean };

/** A stored entry of 2 h 30 min on 3 December: Goal Run of Health Plan, both open. */
export const editRow = (n = 1, extra: Partial<EditRow> = {}): EditRow => ({
  id: `c-${n}`,
  version: 4,
  date: '2026-12-03',
  durationMinutes: 150,
  note: 'Morning run',
  goal: { id: GOAL_RUN, name: 'Run', archived: false, completed: false },
  project: { id: 'p-1', name: 'Health Plan', archived: false },
  weekFinalized: false,
  ...extra,
});

type PageProps = { rows: EditRow[]; today: string | null; emptyAdd: boolean; locale: Locale };

/** The page as the layout builds it: Add owns the page, Edit owns the rows and renders its dialog after them. */
function Page({ rows, today, emptyAdd, locale }: PageProps) {
  return (
    <AddContribution dialog={<AddContributionDialog form={FORM} />}>
      <main>
        <h1 tabIndex={-1}>Contributions</h1>
        <AddContributionTrigger />
        <EditContribution today={today}>
          <ul>
            {rows.map((row) => (
              <li key={row.id}>
                <ContributionEditAction row={row} locale={locale} />
              </li>
            ))}
          </ul>
          {emptyAdd ? <AddContributionTrigger variant="outline" /> : null}
        </EditContribution>
        <a href="#top">Outside link</a>
      </main>
    </AddContribution>
  );
}

/** The real owners, actions, dialogs and leave guard; the spec fakes `fetch` and the router only. */
export function renderEdit({
  locale = 'en',
  rows = [editRow(1)],
  today = TODAY,
  emptyAdd = false,
}: { locale?: Locale; rows?: EditRow[]; today?: string | null; emptyAdd?: boolean } = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  const ui = (props: PageProps) => (
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <LeaveGuardProvider>
        <QueryClientProvider client={client}>
          <Page {...props} />
        </QueryClientProvider>
      </LeaveGuardProvider>
    </I18nProvider>
  );
  const view = render(ui({ rows, today, emptyAdd, locale }));
  return {
    user: userEvent.setup({ pointerEventsCheck: 0 }),
    invalidate,
    /** The list re-read: other rows (the opened one may be gone) and, optionally, another today. */
    reread: (nextRows: EditRow[], nextToday: string | null = today) =>
      view.rerender(ui({ rows: nextRows, today: nextToday, emptyAdd, locale })),
  };
}
export type EditHarness = ReturnType<typeof renderEdit>;

export const EDIT_TITLE = { en: 'Edit Contribution', uk: 'Редагувати внесок' } as const;
export const SAVE = { en: 'Save Changes', uk: 'Зберегти зміни' } as const;
const ACTION = { en: /^Edit:/, uk: /^Редагувати:/ } as const;

export const editButtons = (locale: Locale = 'en') =>
  screen.queryAllByRole('button', { name: ACTION[locale] });
export const editButton = (index = 0, locale: Locale = 'en') =>
  screen.getAllByRole('button', { name: ACTION[locale] })[index] as HTMLElement;
export const editDialog = (locale: Locale = 'en') =>
  screen.getByRole('dialog', { name: EDIT_TITLE[locale] });
export const inEdit = (locale: Locale = 'en') => within(editDialog(locale));
export const addDialog = () => screen.queryByRole('dialog', { name: 'Add Contribution' });

export async function openEdit({ user }: EditHarness, index = 0, locale: Locale = 'en') {
  await user.click(editButton(index, locale));
  return editDialog(locale);
}

export const editDate = (locale: Locale = 'en') =>
  inEdit(locale).getByRole('button', { name: L[locale].date });
export const editHours = (locale: Locale = 'en') =>
  inEdit(locale).getByRole('textbox', { name: L[locale].hours });
export const editMinutes = (locale: Locale = 'en') =>
  inEdit(locale).getByRole('textbox', { name: L[locale].minutes });
export const editNote = (locale: Locale = 'en') =>
  inEdit(locale).getByRole('textbox', { name: L[locale].note });
/** Anchored: while saving the name gains the sr-only "Loading…". */
export const saveButton = (locale: Locale = 'en') =>
  inEdit(locale).getByRole('button', { name: new RegExp(`^${SAVE[locale]}`) });
/** The day-total warning's status: the first of the two the view always mounts, before the cross-week line. */
export const editDayTotal = (locale: Locale = 'en') =>
  inEdit(locale).getAllByRole('status')[0] as HTMLElement;
/** The fixed Goal: a labelled group with the Goal name, not a form control. */
export const fixedGoal = (locale: Locale = 'en') =>
  inEdit(locale).getByRole('group', { name: L[locale].goal });
/** The Contribution's Project: its own read-only group above the Goal group (US-04-24-web). */
export const fixedProject = (locale: Locale = 'en') =>
  inEdit(locale).getByRole('group', { name: L[locale].project });

export async function save({ user }: Pick<EditHarness, 'user'>, locale: Locale = 'en') {
  await user.click(saveButton(locale));
}

type Fetch = ReturnType<typeof vi.fn<typeof fetch>>;
const TOTAL_URL = '/api/contributions/total';
/** Answers one read of the day's total from its URL (`from`, `to`, `excludeId`). */
export type TotalReply = (url: URL) => Response | Promise<Response>;
const noTotal: TotalReply = () => bff(200, { totalMinutes: 0, count: 0 });

/**
 * Answers `fetch` by method: the save (`PATCH /api/contributions/<id>`) and, if anything asks,
 * the week of a date and the day's total. A list replies in order, the last one repeating.
 */
export function routeUpdate(
  fetchMock: Fetch,
  {
    patch = () => bff(200, { id: 'c-1' }),
    total = noTotal,
  }: { patch?: BffReply | BffReply[]; total?: TotalReply } = {},
) {
  const queue = [patch].flat();
  const take = () => (queue.length > 1 ? queue.shift() : queue[0]) as BffReply;
  fetchMock.mockImplementation(async (input) => {
    const url = new URL(String(input), 'http://localhost');
    if (url.pathname === '/api/weeks/of')
      return bff(200, weekOfDate(url.searchParams.get('date') ?? ''));
    return String(input).startsWith(TOTAL_URL) ? total(url) : take()();
  });
}
export const patchCalls = (fetchMock: Fetch) =>
  fetchMock.mock.calls.filter(([, init]) => init?.method === 'PATCH');
/** The body of the n-th save. */
export const patchBody = (fetchMock: Fetch, call = 0) =>
  JSON.parse((patchCalls(fetchMock)[call]?.[1] as RequestInit).body as string) as Record<
    string,
    unknown
  >;
/** Every read of the day's total (US-04-18-web: Edit reads it with `excludeId`). */
export const totalCalls = (fetchMock: Fetch) =>
  fetchMock.mock.calls.filter(([input]) => String(input).startsWith(TOTAL_URL));

/** The rows the live list answers with; a spec changes `rows` to change what the next list read sees, and sets `hold` to keep a read pending. */
export type LiveSource = { rows: EditRow[]; hold?: Promise<void> };

/** A Monday-start week of a date: the fake api's answer, the browser computes none. */
export function weekOfDate(date: string): { weekStart: string; weekEnd: string } {
  const day = new Date(`${date}T00:00:00Z`);
  const start = new Date(day.getTime() - ((day.getUTCDay() + 6) % 7) * 86_400_000);
  const end = new Date(start.getTime() + 6 * 86_400_000);
  const iso = (value: Date) => value.toISOString().slice(0, 10);
  return { weekStart: iso(start), weekEnd: iso(end) };
}

/** The rows the page shows, read by the real list query (the key of the URL without filters). */
function LiveRows({ locale }: { locale: Locale }) {
  const { data } = useInfiniteQuery(contributionListQueryOptions({}, () => false));
  const items = data?.pages.flatMap((page) => page.items) ?? [];
  return (
    <ul>
      {items.map((row) => (
        <li key={row.id}>
          <ContributionEditAction row={row} locale={locale} />
        </li>
      ))}
    </ul>
  );
}

function LivePage({ locale }: { locale: Locale }) {
  return (
    <AddContribution dialog={<AddContributionDialog form={FORM} />}>
      <main>
        <h1 tabIndex={-1}>Contributions</h1>
        <AddContributionTrigger />
        <EditContribution today={TODAY}>
          <LiveRows locale={locale} />
        </EditContribution>
        <a href="#top">Outside link</a>
      </main>
    </AddContribution>
  );
}

/**
 * Like `renderEdit`, but the rows come from a real list query behind the faked `fetch`
 * (`routeLive`), so a re-read after a save sees what `source.rows` holds then.
 */
export function renderLiveEdit({
  locale = 'en',
  source = { rows: [editRow(1)] },
}: { locale?: Locale; source?: LiveSource } = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  render(
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <LeaveGuardProvider>
        <QueryClientProvider client={client}>
          <LivePage locale={locale} />
        </QueryClientProvider>
      </LeaveGuardProvider>
    </I18nProvider>,
  );
  return { user: userEvent.setup({ pointerEventsCheck: 0 }), invalidate, client, source };
}
export type LiveHarness = ReturnType<typeof renderLiveEdit>;

/** Waits for the list to load, then opens the n-th row's Edit. */
export async function openLive({ user }: LiveHarness, index = 0, locale: Locale = 'en') {
  await screen.findAllByRole('button', { name: ACTION[locale] });
  await user.click(editButton(index, locale));
  return editDialog(locale);
}

/**
 * Answers `fetch` for a live page: the list (`GET /api/contributions`) with `source.rows`, the week
 * of a date (`GET /api/weeks/of`), the day's total, and the save by method. `patch` replies in
 * order, the last one repeating.
 */
export function routeLive(
  fetchMock: Fetch,
  source: LiveSource,
  {
    patch = () => bff(200, { id: 'c-1' }),
    weeks = (date) => bff(200, weekOfDate(date)),
    total = noTotal,
  }: {
    patch?: BffReply | BffReply[];
    weeks?: (date: string) => Response | Promise<Response>;
    total?: TotalReply;
  } = {},
) {
  const queue = [patch].flat();
  const take = () => (queue.length > 1 ? queue.shift() : queue[0]) as BffReply;
  fetchMock.mockImplementation(async (input, init) => {
    const url = new URL(String(input), 'http://localhost');
    if (url.pathname === '/api/weeks/of') return weeks(url.searchParams.get('date') ?? '');
    if (url.pathname === TOTAL_URL) return total(url);
    if (init?.method === 'PATCH') return take()();
    await source.hold;
    return bff(200, { items: source.rows, nextCursor: null });
  });
}
/** Every read of the list. */
export const listCalls = (fetchMock: Fetch) =>
  fetchMock.mock.calls.filter(
    ([input, init]) =>
      new URL(String(input), 'http://localhost').pathname === '/api/contributions' &&
      init?.method !== 'PATCH',
  );
/** Every read of a week. */
export const weekCalls = (fetchMock: Fetch) =>
  fetchMock.mock.calls.filter(([input]) => String(input).startsWith('/api/weeks/of'));
