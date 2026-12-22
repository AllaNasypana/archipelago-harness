import { QueryClient, QueryClientProvider, type DefaultOptions } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AddContribution } from '@/features/contributions/components/add-contribution';
import { AddContributionDialog } from '@/features/contributions/components/contribution-form-gate/add-contribution-dialog';
import { AddContributionTrigger } from '@/features/contributions/components/add-contribution-trigger';
import type { ContributionFormData } from '@/features/contributions/types';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';

export const GOAL_RUN = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f';
export const GOAL_READ = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e60';
export const GOAL_SWIM = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e61';
export const PROJECT_HEALTH = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e70';
export const PROJECT_CAREER = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e71';
export const TODAY = '2026-12-10';
/** The Projects read lists Career before Health Plan; the Goals list Run (Health Plan) first. */
export const FORM: ContributionFormData = {
  today: TODAY,
  goals: [
    { id: GOAL_RUN, label: 'Run', projectId: PROJECT_HEALTH },
    { id: GOAL_READ, label: 'Read', projectId: PROJECT_CAREER },
  ],
  projects: [
    { id: PROJECT_CAREER, name: 'Career' },
    { id: PROJECT_HEALTH, name: 'Health Plan' },
  ],
};
/** Health Plan has two Goals (Run, Swim), so narrowing by Project shows a list of more than one. */
export const FORM_SHARED: ContributionFormData = {
  today: TODAY,
  goals: [
    { id: GOAL_RUN, label: 'Run', projectId: PROJECT_HEALTH },
    { id: GOAL_READ, label: 'Read', projectId: PROJECT_CAREER },
    { id: GOAL_SWIM, label: 'Swim', projectId: PROJECT_HEALTH },
  ],
  projects: FORM.projects,
};
/** Two Goals of one name in two Projects: the server labels each "{goal} — {project}" (O2) and the label stays when a Project is chosen. */
export const FORM_SAME_NAME: ContributionFormData = {
  today: TODAY,
  goals: [
    { id: GOAL_RUN, label: 'Run — Health Plan', projectId: PROJECT_HEALTH },
    { id: GOAL_READ, label: 'Run — Career', projectId: PROJECT_CAREER },
  ],
  projects: FORM.projects,
};

export const bff = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });

/** A reply is made per call: a `Response` body can be read once. */
export type BffReply = () => Response | Promise<Response>;
export const reply =
  (status: number, body?: unknown): BffReply =>
  () =>
    bff(status, body);
export const fails =
  (error: unknown): BffReply =>
  () =>
    Promise.reject(error);
const TOTAL_URL = '/api/contributions/total';

/**
 * Answers `fetch` by URL: the save (`POST /api/contributions`) and the day's total (`GET
 * /api/contributions/total`). A list replies in order, the last one repeating. The call history
 * is kept, so a spec can change the replies mid-way.
 */
export function routeBff(
  fetchMock: ReturnType<typeof vi.fn<typeof fetch>>,
  {
    post = reply(201, { id: 'c-1' }),
    total = reply(200, { totalMinutes: 0, count: 0 }),
  }: { post?: BffReply | BffReply[]; total?: BffReply | BffReply[] } = {},
) {
  const queues = { post: [post].flat(), total: [total].flat() };
  const take = (queue: BffReply[]) => (queue.length > 1 ? queue.shift() : queue[0]) as BffReply;
  fetchMock.mockImplementation(async (input) =>
    String(input).startsWith(TOTAL_URL) ? take(queues.total)() : take(queues.post)(),
  );
}
/** The saves only: the dialog also reads the day's total when it opens. */
export const postCalls = (fetchMock: ReturnType<typeof vi.fn<typeof fetch>>) =>
  fetchMock.mock.calls.filter(([, init]) => init?.method === 'POST');
/** The body of the n-th save. */
export const sentBody = (fetchMock: ReturnType<typeof vi.fn<typeof fetch>>, call = 0) =>
  JSON.parse((postCalls(fetchMock)[call]?.[1] as RequestInit).body as string) as Record<
    string,
    unknown
  >;

type PageProps = { form: ContributionFormData | null; triggers: number };

function Page({ form, triggers }: PageProps) {
  return (
    <AddContribution dialog={<AddContributionDialog form={form} />}>
      <main>
        <h1 tabIndex={-1}>Contributions</h1>
        {Array.from({ length: triggers }, (_, index) => (
          <AddContributionTrigger key={index} />
        ))}
        <a href="#top">Outside link</a>
      </main>
    </AddContribution>
  );
}

/** The real owner, trigger, dialog and leave guard; only the network (`fetch`) and the router are faked by the spec. */
export function renderAddContribution({
  locale = 'en',
  form = FORM,
  triggers = 1,
  defaultOptions = { queries: { retry: false } },
}: {
  locale?: Locale;
  form?: ContributionFormData | null;
  triggers?: number;
  defaultOptions?: DefaultOptions;
} = {}) {
  const client = new QueryClient({ defaultOptions });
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
  const view = render(ui({ form, triggers }));
  return {
    user: userEvent.setup({ pointerEventsCheck: 0 }),
    invalidate,
    /** The server re-read: new form data and, optionally, a page whose trigger is gone. */
    reread: (next: ContributionFormData | null, nextTriggers = triggers) =>
      view.rerender(ui({ form: next, triggers: nextTriggers })),
  };
}
export type Harness = ReturnType<typeof renderAddContribution>;

export const ADD = { en: 'Add Contribution', uk: 'Додати внесок' } as const;
export const dialog = (locale: Locale = 'en') => screen.getByRole('dialog', { name: ADD[locale] });
export const inDialog = (locale: Locale = 'en') => within(dialog(locale));
export const opener = (locale: Locale = 'en', index = 0) =>
  screen.getAllByRole('button', { name: ADD[locale] })[index] as HTMLElement;
export const L = {
  en: {
    project: /^Project/,
    goal: /^Goal/,
    date: /^Date/,
    hours: /^Hours/,
    minutes: /^Minutes/,
    note: /^Note/,
  },
  uk: {
    project: /^Проєкт/,
    goal: /^Ціль/,
    date: /^Дата/,
    hours: /^Години/,
    minutes: /^Хвилини/,
    note: /^Нотатка/,
  },
} as const;

export async function openDialog({ user }: Harness, locale: Locale = 'en', index = 0) {
  await user.click(opener(locale, index));
  return dialog(locale);
}
export const projectField = (locale: Locale = 'en') =>
  inDialog(locale).getByRole('combobox', { name: L[locale].project });
export const goalField = (locale: Locale = 'en') =>
  inDialog(locale).getByRole('combobox', { name: L[locale].goal });
export const dateField = (locale: Locale = 'en') =>
  inDialog(locale).getByRole('button', { name: L[locale].date });
export const hoursField = (locale: Locale = 'en') =>
  inDialog(locale).getByRole('textbox', { name: L[locale].hours });
export const minutesField = (locale: Locale = 'en') =>
  inDialog(locale).getByRole('textbox', { name: L[locale].minutes });
export const noteField = (locale: Locale = 'en') =>
  inDialog(locale).getByRole('textbox', { name: L[locale].note });
/** Anchored: while saving the name gains the sr-only "Loading…". */
export const submitButton = (locale: Locale = 'en') =>
  inDialog(locale).getByRole('button', { name: new RegExp(`^${ADD[locale]}`) });

export async function chooseGoal({ user }: Harness, label: string, locale: Locale = 'en') {
  await user.click(goalField(locale));
  const listbox = await screen.findByRole('listbox');
  await user.click(within(listbox).getByRole('option', { name: label }));
}

export async function chooseProject({ user }: Harness, name: string, locale: Locale = 'en') {
  await user.click(projectField(locale));
  const listbox = await screen.findByRole('listbox');
  await user.click(within(listbox).getByRole('option', { name }));
}
/** The labels the open list offers, in order; the list is closed again with Escape. */
export async function listedOptions({ user }: Harness, field: HTMLElement) {
  await user.click(field);
  const listbox = await screen.findByRole('listbox');
  const labels = within(listbox)
    .queryAllByRole('option')
    .map((option) => option.textContent);
  await user.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
  return labels;
}

/** A valid entry: Goal Run, 1 h 30 min, Date left at today. */
export async function fillValid(harness: Harness, { note = '' }: { note?: string } = {}) {
  const { user } = harness;
  await chooseGoal(harness, 'Run');
  await user.type(hoursField(), '1');
  await user.type(minutesField(), '30');
  if (note) await user.type(noteField(), note);
}
export async function submit({ user }: Harness, locale: Locale = 'en') {
  await user.click(submitButton(locale));
}
