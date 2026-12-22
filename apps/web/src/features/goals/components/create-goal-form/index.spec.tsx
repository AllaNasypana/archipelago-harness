import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Activity } from 'react';
import { hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/toaster';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { BrandLink } from '@/components/layout/brand-link';
import { SidebarNav } from '@/components/layout/sidebar-nav';
import { ShellProfileMenu } from '@/features/auth/components/shell-profile-menu';
import { LocaleToggle } from '@/features/i18n/components/locale-toggle';
import { TestProviders } from '@/test/render-with-i18n';
import { PageHeader } from '@/components/ui/page-header';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';
import { CreateGoalForm } from './index';

const replace = vi.fn();
const push = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace, push }),
  usePathname: () => '/en/goals/create',
}));
vi.mock('@/features/i18n/actions/set-locale-cookie', () => ({ setLocaleCookie: vi.fn() }));

const PROJECT_ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f';
const OTHER_ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e60';
const PROJECTS = [
  { id: PROJECT_ID, name: 'Health Plan' },
  { id: OTHER_ID, name: 'Career' },
];
const NAME_OF: Record<string, string> = { [PROJECT_ID]: 'Health Plan', [OTHER_ID]: 'Career' };
const TODAY = '2026-06-10';
const fetchMock = vi.fn<typeof fetch>();
type User = ReturnType<typeof userEvent.setup>;
type Created = { id: string; projectId: string; name: string };

function renderForm(
  locale: Locale = 'en',
  onCreated?: (goal: Created) => void,
  projects = PROJECTS,
  origin: { initialProjectId?: string; returnHref?: string } = {},
) {
  const client = new QueryClient();
  return render(
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <LeaveGuardProvider>
        <QueryClientProvider client={client}>
          <CreateGoalForm projects={projects} onCreated={onCreated} today={TODAY} {...origin} />
        </QueryClientProvider>
        <Toaster />
      </LeaveGuardProvider>
    </I18nProvider>,
  );
}

const bff = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });
const createdBody = { id: 'g-1', projectId: PROJECT_ID, name: 'Run fast' };

const L = {
  en: {
    name: /^Goal name/,
    project: /^Project/,
    description: /^Description \(optional\)/,
    deadline: /^Deadline \(optional\)/,
    submit: 'Create Goal',
  },
  uk: {
    name: /^Назва цілі/,
    project: /^Проєкт/,
    description: /^Опис \(необов'язково\)/,
    deadline: /^Дедлайн \(необов'язково\)/,
    submit: 'Створити ціль',
  },
} as const;

const nameInput = (locale: Locale = 'en') => screen.getByRole('textbox', { name: L[locale].name });
const project = (locale: Locale = 'en') =>
  screen.getByRole('combobox', { name: L[locale].project, hidden: true });
const description = (locale: Locale = 'en') =>
  screen.getByRole('textbox', { name: L[locale].description });
// The Deadline is the shared DatePicker: a button that opens a calendar (hidden while it is open).
const deadline = (locale: Locale = 'en') =>
  screen.getByRole('button', { name: L[locale].deadline, hidden: true });
const DAY = {
  en: (day: number) => new RegExp(`June ${day}, 2026`),
  uk: (day: number) => new RegExp(`(^|\\D)${day} червня 2026`),
} as const;
/**
 * Opens the calendar (on the month of today, 2026-06) and chooses a day of June 2026 by its
 * name.
 */
async function pickDeadline(user: User, day: number, locale: Locale = 'en') {
  await user.click(deadline(locale));
  await user.click(await screen.findByRole('button', { name: DAY[locale](day) }));
}
/** The Project select is a Radix listbox: open it, click the option by its name. */
async function choose(user: User, id: string, locale: Locale = 'en') {
  await user.click(project(locale));
  expect(await screen.findByRole('listbox')).toBeInTheDocument();
  await user.click(await screen.findByRole('option', { name: NAME_OF[id] }));
}
/** The names the open list offers, read and closed again with Escape. */
async function listedProjects(user: User, locale: Locale = 'en') {
  await user.click(project(locale));
  expect(await screen.findByRole('listbox')).toBeInTheDocument();
  const names = screen.queryAllByRole('option').map((option) => option.textContent);
  await user.keyboard('{Escape}');
  return names;
}
const lockedProject = (locale: Locale = 'en') =>
  screen.getByRole('group', { name: locale === 'en' ? 'Project' : 'Проєкт' });
const radio = (name: RegExp) => screen.getByRole('radio', { name });
const submitButton = (locale: Locale = 'en') =>
  screen.getByRole('button', { name: new RegExp(`^${L[locale].submit}`) });
const cancelLink = () => screen.getByRole('link', { name: 'Cancel' });
const focusOn = (element: HTMLElement) =>
  act(() => {
    element.focus();
  });
const sentBody = (call = 0) =>
  JSON.parse((fetchMock.mock.calls[call]?.[1] as RequestInit).body as string);

async function fill(user: User, { priority = /^P1/ }: { priority?: RegExp } = {}) {
  await user.type(nameInput(), 'Run fast');
  await choose(user, PROJECT_ID);
  await user.click(radio(priority));
  await user.type(description(), 'Notes');
}

beforeEach(() => {
  fetchMock.mockReset();
  replace.mockReset();
  push.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(async () => {
  vi.unstubAllGlobals();
  act(() => {
    toast.dismiss();
  });
  await waitFor(() => expect(toast.getToasts()).toHaveLength(0));
});

describe('CreateGoalForm start state (AC-1)', () => {
  it.each(['en', 'uk'] as const)(
    'shows empty %s fields, the Project placeholder, three radios none chosen, a zero counter and Progress 0% (AC-1)',
    (locale) => {
      renderForm(locale);

      expect(nameInput(locale)).toHaveValue('');
      expect(project(locale)).toHaveAttribute('data-placeholder');
      const radios = screen.getAllByRole('radio');
      expect(radios).toHaveLength(3);
      radios.forEach((item) => expect(item).not.toBeChecked());
      expect(description(locale)).toHaveValue('');
      expect(deadline(locale)).toHaveTextContent(
        locale === 'en' ? 'Select a date' : 'Оберіть дату',
      );
      expect(screen.getByText('0 / 1000')).toBeInTheDocument();
      expect(screen.getAllByText('0%').length).toBeGreaterThan(0);
      expect(submitButton(locale)).toBeEnabled();
    },
  );

  it('lists the Projects in the given order by their stored names, the placeholder is no option (AC-1, AC-6, ADR-018)', async () => {
    renderForm('en', undefined, [
      { id: OTHER_ID, name: 'Zeta' },
      { id: PROJECT_ID, name: "O'Brien  Plan" },
    ]);

    expect(project()).toHaveTextContent('Select a project');
    expect(await listedProjects(userEvent.setup({ pointerEventsCheck: 0 }))).toEqual([
      'Zeta',
      "O'Brien  Plan",
    ]);
  });

  it.each([
    ['en', 'Cancel', '/en/goals'],
    ['uk', 'Скасувати', '/uk/goals'],
  ] as const)('links %s Cancel to the Goals list (AC-1)', (locale, label, href) => {
    renderForm(locale);

    expect(screen.getByRole('link', { name: label })).toHaveAttribute('href', href);
  });

  it('owns no card surface: the page wraps it (AC-1, AC-5)', () => {
    const { container } = renderForm();

    expect(container.querySelector('.card')).toBeNull();
    expect(container.querySelector('form')).not.toHaveClass('card');
  });

  it('updates the counter with the trimmed length while typing (AC-1)', async () => {
    renderForm();

    await userEvent.setup({ pointerEventsCheck: 0 }).type(description(), '  abc  ');

    expect(screen.getByText('3 / 1000')).toBeInTheDocument();
  });

  it('tabs Name, Project, Priority, Description, Deadline, Cancel, Submit (AC-1)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    focusOn(nameInput());

    await user.tab();
    expect(project()).toHaveFocus();
    await user.tab();
    expect(screen.getAllByRole('radio')[0]).toHaveFocus();
    await user.tab();
    expect(description()).toHaveFocus();
    await user.tab();
    expect(deadline()).toHaveFocus();
    await user.tab();
    expect(cancelLink()).toHaveFocus();
    await user.tab();
    expect(submitButton()).toHaveFocus();
  });

  it('uses the shared form-actions row with Cancel before Submit (AC-1)', () => {
    renderForm();

    expect(cancelLink().parentElement).toHaveClass('form-actions');
    expect(
      cancelLink().compareDocumentPosition(submitButton()) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});

describe('CreateGoalForm validation (AC-2)', () => {
  it('shows the Name, Project and Priority errors for an empty submit, sends nothing, focuses Name (AC-2)', async () => {
    renderForm();

    await userEvent.setup({ pointerEventsCheck: 0 }).click(submitButton());

    expect(await screen.findByText('This value is too short.')).toBeInTheDocument();
    expect(screen.getByText('Choose a project.')).toBeInTheDocument();
    expect(screen.getByText('Choose a priority.')).toBeInTheDocument();
    expect(nameInput()).toHaveAttribute('aria-invalid', 'true');
    expect(project()).toHaveAttribute('aria-invalid', 'true');
    expect(description()).not.toHaveAttribute('aria-invalid');
    expect(deadline()).not.toHaveAttribute('aria-invalid');
    await waitFor(() => expect(nameInput()).toHaveFocus());
    expect(fetchMock).not.toHaveBeenCalled();
    expect(submitButton()).toBeEnabled();
  });

  it('keeps every typed value when the submit is refused (AC-2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await choose(user, OTHER_ID);
    await user.type(description(), 'Notes');

    await user.click(submitButton());

    await screen.findByText('This value is too short.');
    expect(project()).toHaveTextContent('Career');
    expect(description()).toHaveValue('Notes');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('focuses Project when Name is valid and Project fails (AC-2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await user.type(nameInput(), 'Run fast');
    await user.click(radio(/^P1/));

    await user.click(submitButton());

    expect(await screen.findByText('Choose a project.')).toBeInTheDocument();
    await waitFor(() => expect(project()).toHaveFocus());
  });

  it('focuses Priority, not Description, when both fail after a valid Name and Project (AC-2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await user.type(nameInput(), 'Run fast');
    await choose(user, PROJECT_ID);
    await user.click(description());
    await user.paste('a'.repeat(1001));

    await user.click(submitButton());

    expect(await screen.findByText('Choose a priority.')).toBeInTheDocument();
    expect(screen.getByText('This value is too long.')).toBeInTheDocument();
    expect(screen.getByText('1001 / 1000')).toHaveClass('text-destructive');
    await waitFor(() => expect(screen.getAllByRole('radio')[0]).toHaveFocus());
  });

  it('focuses Description when only it fails (AC-2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await fill(user);
    await user.click(description());
    await user.paste('a'.repeat(1001));

    await user.click(submitButton());

    expect(await screen.findByText('This value is too long.')).toBeInTheDocument();
    await waitFor(() => expect(description()).toHaveFocus());
  });

  it.each([
    ['en', 'Choose a valid date.'],
    ['uk', 'Оберіть коректну дату.'],
  ] as const)(
    'shows the api calendar_date error under the Deadline in %s and focuses it (AC-6, D-03-50)',
    async (locale, text) => {
      fetchMock.mockResolvedValue(
        bff(400, { code: 'validation_failed', fieldErrors: { deadline: ['calendar_date'] } }),
      );
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      renderForm(locale);
      await user.type(nameInput(locale), 'Run fast');
      await choose(user, PROJECT_ID, locale);
      await user.click(radio(/^P1|^П1/));
      await pickDeadline(user, 15, locale);

      await user.click(submitButton(locale));

      expect(await screen.findByText(text)).toBeInTheDocument();
      expect(deadline(locale)).toHaveAttribute('aria-invalid', 'true');
      await waitFor(() => expect(deadline(locale)).toHaveFocus());
    },
  );

  it('clears the Deadline error as soon as a day is chosen or cleared (AC-6)', async () => {
    fetchMock.mockResolvedValue(
      bff(400, { code: 'validation_failed', fieldErrors: { deadline: ['calendar_date'] } }),
    );
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await fill(user);
    await user.click(submitButton());
    await screen.findByText('Choose a valid date.');

    await pickDeadline(user, 16);

    expect(screen.queryByText('Choose a valid date.')).not.toBeInTheDocument();
    expect(deadline()).not.toHaveAttribute('aria-invalid');
  });

  it('has no native date input and no typed-date error any more (AC-6, D-03-50)', () => {
    const { container } = renderForm();

    expect(container.querySelector('input[type="date"]')).toBeNull();
    expect(screen.queryByText('Enter a complete date.')).toBeNull();
  });

  it('sends an empty Deadline as no Deadline (AC-2)', async () => {
    fetchMock.mockResolvedValue(bff(201, createdBody));
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await fill(user);

    await user.click(submitButton());

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(sentBody()).toMatchObject({ deadline: null });
  });

  it('clears an error as soon as its field is edited (AC-2)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await user.click(submitButton());
    await screen.findByText('This value is too short.');

    await user.type(nameInput(), 'R');
    expect(screen.queryByText('This value is too short.')).not.toBeInTheDocument();
    expect(screen.getByText('Choose a project.')).toBeInTheDocument();

    await choose(user, PROJECT_ID);
    expect(screen.queryByText('Choose a project.')).not.toBeInTheDocument();
    expect(screen.getByText('Choose a priority.')).toBeInTheDocument();

    await user.click(radio(/^P2/));
    expect(screen.queryByText('Choose a priority.')).not.toBeInTheDocument();
  });
});

describe('CreateGoalForm submit (AC-3)', () => {
  it('sends the typed values in one request and opens the Goal page without a toast (AC-3)', async () => {
    fetchMock.mockResolvedValue(bff(201, createdBody));
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await fill(user, { priority: /^P3/ });
    await pickDeadline(user, 15);

    await user.click(submitButton());

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/en/goals/g-1'));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(sentBody()).toEqual({
      name: 'Run fast',
      projectId: PROJECT_ID,
      priority: 'P3',
      description: 'Notes',
      deadline: '2026-06-15',
    });
    expect(toast.getToasts()).toHaveLength(0);
  });

  it('opens the Ukrainian Goal page (AC-3)', async () => {
    fetchMock.mockResolvedValue(bff(201, createdBody));
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm('uk');
    await user.type(nameInput('uk'), 'Пробігти півмарафон');
    await choose(user, PROJECT_ID, 'uk');
    await user.click(radio(/^P2/));

    await user.click(submitButton('uk'));

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/uk/goals/g-1'));
  });

  it('shows "Creating…" and sends nothing more on a second click while pending (AC-4)', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await fill(user);

    await user.click(submitButton());
    await screen.findByRole('button', { name: /^Creating…/ });
    await user.click(screen.getByRole('button', { name: /^Creating…/ }));

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: /^Creating…/ })).toHaveAttribute('aria-busy', 'true');
  });

  it.each([
    ['en', 'A goal with this name already exists in this project. Archived goals count too.'],
    ['uk', 'Ціль із такою назвою вже існує в цьому проєкті. Архівні цілі теж враховуються.'],
  ] as const)(
    'shows the %s duplicate text under Name, focused, with every value kept and no toast (AC-3)',
    async (locale, text) => {
      fetchMock.mockResolvedValue(
        bff(409, { code: 'goal_name_taken', fieldErrors: { name: ['goal_name_taken'] } }),
      );
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      renderForm(locale);
      await user.type(nameInput(locale), 'Run fast');
      await choose(user, OTHER_ID, locale);
      await user.click(radio(/^P2/));
      await user.type(description(locale), 'Notes');

      await user.click(submitButton(locale));

      expect(await screen.findByText(text)).toBeInTheDocument();
      expect(nameInput(locale)).toHaveAttribute('aria-invalid', 'true');
      await waitFor(() => expect(nameInput(locale)).toHaveFocus());
      expect(nameInput(locale)).toHaveValue('Run fast');
      expect(project(locale)).toHaveTextContent('Career');
      expect(radio(/^P2/)).toBeChecked();
      expect(description(locale)).toHaveValue('Notes');
      expect(replace).not.toHaveBeenCalled();
      expect(toast.getToasts()).toHaveLength(0);
      expect(submitButton(locale)).toBeEnabled();
    },
  );

  it.each([
    ['a 500', () => bff(500, { code: 'unexpected' }), 'Something went wrong. Please try again.'],
    ['a 403', () => bff(403, { code: 'forbidden' }), 'Something went wrong. Please try again.'],
    [
      'a 404',
      () => bff(404, { code: 'project_not_found' }),
      'Something went wrong. Please try again.',
    ],
  ])(
    'on %s focuses Name, shows one destructive toast, keeps values, stays usable (AC-3)',
    async (_name, answer, title) => {
      fetchMock.mockResolvedValue(answer());
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      renderForm();
      await fill(user);

      await user.click(submitButton());

      const region = screen.getByRole('region', { name: 'Notifications' });
      expect(await within(region).findByText(title)).toBeInTheDocument();
      expect(toast.getToasts()).toHaveLength(1);
      await waitFor(() => expect(nameInput()).toHaveFocus());
      expect(nameInput()).toHaveValue('Run fast');
      expect(project()).toHaveTextContent('Health Plan');
      expect(radio(/^P1/)).toBeChecked();
      expect(description()).toHaveValue('Notes');
      expect(submitButton()).toBeEnabled();
      expect(replace).not.toHaveBeenCalled();
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );
});

describe('CreateGoalForm preselected Project (AC-1, AC-2, AC-6)', () => {
  const ORIGIN = { initialProjectId: PROJECT_ID, returnHref: `/en/projects/${PROJECT_ID}` };

  it.each([
    ['en', "A goal's project can't be changed."],
    ['uk', 'Проєкт цілі змінити не можна.'],
  ] as const)(
    'shows the Project as %s text with its hint, no select, Progress 0% and no focusable element in it (AC-1, GOAL-AC-10, D-03-36)',
    (locale, hint) => {
      const { container } = renderForm(locale, undefined, PROJECTS, ORIGIN);

      expect(lockedProject(locale)).toHaveTextContent('Health Plan');
      expect(lockedProject(locale)).toHaveAccessibleDescription(hint);
      expect(screen.queryByRole('combobox')).toBeNull();
      expect(container.querySelector('select, [name="projectId"]')).toBeNull();
      expect(
        lockedProject(locale).querySelectorAll(
          'a, button, input, select, textarea, [tabindex]:not([tabindex="-1"])',
        ),
      ).toHaveLength(0);
      expect(screen.getByText(locale === 'en' ? 'Progress' : 'Прогрес')).toBeInTheDocument();
      expect(screen.getAllByText('0%').length).toBeGreaterThan(0);
    },
  );

  it('renders a Project name as text, never as markup, and wraps a long one (AC-1, AC-5, BR-032)', () => {
    const name = `<b>Plan</b> ${'x'.repeat(120)}`;
    const { container } = renderForm('en', undefined, [{ id: PROJECT_ID, name }], ORIGIN);

    expect(lockedProject()).toHaveTextContent(name);
    expect(container.querySelector('b')).toBeNull();
    expect(screen.getByText(name)).toHaveClass('wrap-anywhere');
  });

  it('opens with the placeholder when nothing is preselected (AC-2)', () => {
    renderForm('en', undefined, PROJECTS, { returnHref: '/en/goals' });

    expect(project()).toHaveAttribute('data-placeholder');
  });

  // The second Project, so the browser's own pick (the first enabled option) cannot pass for it.
  it.each([
    ['the locked Project as text', OTHER_ID, 'locked'],
    ['the placeholder', undefined, ''],
  ] as const)(
    'shows %s in the server HTML and keeps it after hydration (AC-1, AC-2)',
    async (_case, initialProjectId, expected) => {
      const tree = (
        <TestProviders>
          <QueryClientProvider client={new QueryClient()}>
            <CreateGoalForm projects={PROJECTS} initialProjectId={initialProjectId} today={TODAY} />
          </QueryClientProvider>
        </TestProviders>
      );
      const container = document.createElement('div');
      container.innerHTML = renderToString(tree);
      document.body.append(container);
      const shown = () =>
        expected === 'locked'
          ? expect(within(container).getByRole('group', { name: 'Project' })).toHaveTextContent(
              'Career',
            )
          : expect(within(container).getByRole('combobox', { name: L.en.project })).toHaveAttribute(
              'data-placeholder',
            );
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
      let root: Root | undefined;
      try {
        shown();
        await act(async () => {
          root = hydrateRoot(container, tree);
        });

        shown();
        expect(within(container).queryAllByRole('combobox')).toHaveLength(
          expected === 'locked' ? 0 : 1,
        );
        expect(consoleError).not.toHaveBeenCalled();
      } finally {
        consoleError.mockRestore();
        act(() => root?.unmount());
        container.remove();
      }
    },
  );

  it.each([
    ['en', 'Cancel', `/en/projects/${PROJECT_ID}`],
    ['uk', 'Скасувати', `/uk/projects/${PROJECT_ID}`],
  ] as const)('links %s Cancel to the given return target (AC-1)', (locale, label, href) => {
    renderForm(locale, undefined, PROJECTS, { ...ORIGIN, returnHref: href });

    expect(screen.getByRole('link', { name: label })).toHaveAttribute('href', href);
  });

  it.each([
    ['the button', async (user: User) => user.click(submitButton())],
    ['Ctrl+Enter', async (user: User) => user.keyboard('{Control>}{Enter}{/Control}')],
    ['Cmd+Enter', async (user: User) => user.keyboard('{Meta>}{Enter}{/Meta}')],
  ])(
    'sends the locked Project id with the other typed values in one request by %s and opens the Goal without a toast (AC-2)',
    async (_how, submit) => {
      fetchMock.mockResolvedValue(bff(201, createdBody));
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      renderForm('en', undefined, PROJECTS, ORIGIN);
      expect(screen.queryByRole('combobox')).toBeNull();
      await user.type(nameInput(), 'Run fast');
      await user.click(radio(/^P1/));
      await user.type(description(), 'Notes');

      await submit(user);

      await waitFor(() => expect(replace).toHaveBeenCalledWith('/en/goals/g-1'));
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(sentBody()).toEqual({
        name: 'Run fast',
        projectId: PROJECT_ID,
        priority: 'P1',
        description: 'Notes',
        deadline: null,
      });
      expect(toast.getToasts()).toHaveLength(0);
    },
  );

  it('Cancel goes to the return target with no dialog, also after a change (AC-1, AC-6)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm('en', undefined, PROJECTS, ORIGIN);
    await user.type(nameInput(), 'A');

    await user.click(cancelLink());

    await waitFor(() => expect(push).toHaveBeenCalledExactlyOnceWith(ORIGIN.returnHref));
    expect(screen.queryByRole('dialog', { name: 'Unsaved changes' })).toBeNull();
  });
});

describe('CreateGoalForm Project archived meanwhile (AC-4)', () => {
  const TEXT = {
    en: 'This project was archived. Choose another project.',
    uk: 'Цей проєкт заархівували. Оберіть інший проєкт.',
  } as const;

  it.each(['en', 'uk'] as const)(
    'shows the %s error under Project with focus, drops that Project, keeps the other values and shows no toast (AC-4)',
    async (locale) => {
      fetchMock.mockResolvedValue(bff(409, { code: 'project_archived' }));
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      renderForm(locale);
      await user.type(nameInput(locale), 'Run fast');
      await choose(user, PROJECT_ID, locale);
      await user.click(radio(/^P1|^П1/));
      await user.type(description(locale), 'Notes');
      await pickDeadline(user, 15, locale);

      await user.click(submitButton(locale));

      expect(await screen.findByText(TEXT[locale])).toBeInTheDocument();
      expect(project(locale)).toHaveAttribute('aria-invalid', 'true');
      expect(project(locale)).toHaveAccessibleDescription(TEXT[locale]);
      await waitFor(() => expect(project(locale)).toHaveFocus());
      expect(project(locale)).toHaveAttribute('data-placeholder');
      expect(nameInput(locale)).toHaveValue('Run fast');
      expect(radio(/^P1|^П1/)).toBeChecked();
      expect(description(locale)).toHaveValue('Notes');
      expect(deadline(locale)).toHaveTextContent(
        locale === 'en' ? 'Jun 15, 2026' : '15 черв. 2026 р.',
      );
      expect(toast.getToasts()).toHaveLength(0);
      expect(replace).not.toHaveBeenCalled();
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(submitButton(locale)).toBeEnabled();
      expect(await listedProjects(user, locale)).toEqual(['Career']);
    },
  );

  it('creates the Goal in another Project afterwards with the kept values (AC-4)', async () => {
    fetchMock.mockResolvedValueOnce(bff(409, { code: 'project_archived' }));
    fetchMock.mockResolvedValueOnce(bff(201, createdBody));
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await fill(user);
    await user.click(submitButton());
    await screen.findByText(TEXT.en);

    await choose(user, OTHER_ID);
    expect(screen.queryByText(TEXT.en)).toBeNull();
    await user.click(submitButton());

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/en/goals/g-1'));
    expect(sentBody(1)).toEqual({ ...sentBody(0), projectId: OTHER_ID });
  });

  describe('from a locked Project (D-03-38)', () => {
    const ORIGIN = { initialProjectId: PROJECT_ID, returnHref: `/en/projects/${PROJECT_ID}` };

    async function submitLocked(user: User, projects = PROJECTS) {
      renderForm('en', undefined, projects, ORIGIN);
      expect(lockedProject()).toBeInTheDocument();
      await user.type(nameInput(), 'Run fast');
      await user.click(radio(/^P1/));
      await user.type(description(), 'Notes');
      await pickDeadline(user, 15);
      await user.click(submitButton());
    }

    it('replaces the text by the required Project select of the remaining Projects, error shown and focused, values kept, no toast (AC-4)', async () => {
      fetchMock.mockResolvedValue(bff(409, { code: 'project_archived' }));
      const user = userEvent.setup({ pointerEventsCheck: 0 });

      await submitLocked(user);

      expect(await screen.findByText(TEXT.en)).toBeInTheDocument();
      expect(screen.queryByRole('group', { name: 'Project' })).toBeNull();
      expect(project()).toBeRequired();
      expect(project()).toHaveAttribute('data-placeholder');
      expect(project()).toHaveAttribute('aria-invalid', 'true');
      expect(project()).toHaveAccessibleDescription(TEXT.en);
      await waitFor(() => expect(project()).toHaveFocus());
      expect(nameInput()).toHaveValue('Run fast');
      expect(radio(/^P1/)).toBeChecked();
      expect(description()).toHaveValue('Notes');
      expect(deadline()).toHaveTextContent('Jun 15, 2026');
      expect(toast.getToasts()).toHaveLength(0);
      expect(replace).not.toHaveBeenCalled();
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(sentBody().projectId).toBe(PROJECT_ID);
      expect(await listedProjects(user)).toEqual(['Career']);
    });

    it('keeps Cancel on the origin Project, with no dialog (AC-4)', async () => {
      fetchMock.mockResolvedValue(bff(409, { code: 'project_archived' }));
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      await submitLocked(user);
      await screen.findByText(TEXT.en);

      expect(cancelLink()).toHaveAttribute('href', ORIGIN.returnHref);
      await user.click(cancelLink());

      await waitFor(() => expect(push).toHaveBeenCalledExactlyOnceWith(ORIGIN.returnHref));
      expect(screen.queryByRole('dialog', { name: 'Unsaved changes' })).toBeNull();
    });

    it('refuses a submit with no Project chosen locally, then creates the Goal in the chosen one (AC-4)', async () => {
      fetchMock.mockResolvedValueOnce(bff(409, { code: 'project_archived' }));
      fetchMock.mockResolvedValueOnce(bff(201, createdBody));
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      await submitLocked(user);
      await screen.findByText(TEXT.en);

      await user.click(submitButton());
      expect(await screen.findByText('Choose a project.')).toBeInTheDocument();
      expect(fetchMock).toHaveBeenCalledTimes(1);
      await choose(user, OTHER_ID);
      await user.click(submitButton());

      await waitFor(() => expect(replace).toHaveBeenCalledWith('/en/goals/g-1'));
      expect(sentBody(1)).toEqual({ ...sentBody(0), projectId: OTHER_ID });
    });

    it('shows only the placeholder and keeps the error when no Project is left (AC-4)', async () => {
      fetchMock.mockResolvedValue(bff(409, { code: 'project_archived' }));
      const user = userEvent.setup({ pointerEventsCheck: 0 });

      await submitLocked(user, [PROJECTS[0] as (typeof PROJECTS)[number]]);

      expect(await screen.findByText(TEXT.en)).toBeInTheDocument();
      expect(screen.queryByRole('group', { name: 'Project' })).toBeNull();
      expect(project()).toHaveAttribute('data-placeholder');
      expect(await listedProjects(user)).toEqual([]);
      expect(nameInput()).toHaveValue('Run fast');
      expect(toast.getToasts()).toHaveLength(0);
    });
  });

  it('keeps the form with an empty Project select when no Project is left, and asks for one on the next submit (AC-4)', async () => {
    fetchMock.mockResolvedValue(bff(409, { code: 'project_archived' }));
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm('en', undefined, [PROJECTS[0] as (typeof PROJECTS)[number]]);
    await fill(user);

    await user.click(submitButton());

    expect(await screen.findByText(TEXT.en)).toBeInTheDocument();
    expect(project()).toHaveAttribute('data-placeholder');
    expect(await listedProjects(user)).toEqual([]);
    expect(nameInput()).toHaveValue('Run fast');
    expect(toast.getToasts()).toHaveLength(0);

    await user.click(submitButton());

    expect(await screen.findByText('Choose a project.')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('CreateGoalForm keyboard (AC-4)', () => {
  it('Enter in Name moves to the Project trigger, never to a hidden control; Enter opens its list, nothing is sent (AC-4, AC-1, FR-051)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await user.type(nameInput(), 'A');

    await user.keyboard('{Enter}');
    expect(project()).toHaveFocus();
    expect(project().tagName).toBe('BUTTON');
    await user.keyboard('{Enter}');

    expect(await screen.findByRole('listbox')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.queryByText('Choose a project.')).not.toBeInTheDocument();
  });

  it('after a choice with Enter the focus is back on the Project trigger and Enter in it does not submit (AC-4, AC-3)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    focusOn(project());

    await user.keyboard('{Enter}');
    await screen.findByRole('listbox');
    await user.keyboard('{ArrowDown}{Enter}');

    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
    await waitFor(() => expect(project()).toHaveFocus());
    expect(project()).toHaveTextContent('Career');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ['Ctrl+Enter', '{Control>}{Enter}{/Control}'],
    ['Cmd+Enter', '{Meta>}{Enter}{/Meta}'],
  ])(
    '%s on the focused Project trigger submits the form and opens no list (AC-4, FR-051)',
    async (_n, keys) => {
      fetchMock.mockResolvedValue(bff(201, createdBody));
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      renderForm();
      await fill(user);
      focusOn(project());

      await user.keyboard(keys);

      await waitFor(() => expect(replace).toHaveBeenCalledWith('/en/goals/g-1'));
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole('listbox')).toBeNull();
    },
  );

  it('focuses the Project trigger, not Priority, when Name is valid and Project and Priority are empty (AC-4)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await user.type(nameInput(), 'Run fast');

    await user.click(submitButton());

    expect(await screen.findByText('Choose a project.')).toBeInTheDocument();
    expect(screen.getByText('Choose a priority.')).toBeInTheDocument();
    await waitFor(() => expect(project()).toHaveFocus());
    expect(project()).toHaveAttribute('aria-expanded', 'false');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows no Project until one is chosen, then the chosen name, and clears its error on the choice (AC-4, GOAL-AC-10)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    expect(project()).toHaveAttribute('data-placeholder');
    expect(project()).toHaveTextContent('Select a project');
    await user.click(submitButton());
    await screen.findByText('Choose a project.');

    await choose(user, OTHER_ID);

    expect(project()).not.toHaveAttribute('data-placeholder');
    expect(project()).toHaveTextContent('Career');
    expect(screen.queryByText('Choose a project.')).not.toBeInTheDocument();
  });

  it('tabs Name to Priority on a locked Project, with no Project stop (AC-1)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm('en', undefined, PROJECTS, { initialProjectId: PROJECT_ID });
    focusOn(nameInput());

    await user.tab();

    expect(screen.getAllByRole('radio')[0]).toHaveFocus();
  });

  it('Enter in Name moves to the Priority group on a locked Project and sends nothing (AC-2, NFR-005)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm('en', undefined, PROJECTS, { initialProjectId: PROJECT_ID });
    await user.type(nameInput(), 'A');

    await user.keyboard('{Enter}');

    expect(screen.getAllByRole('radio')[0]).toHaveFocus();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.queryByText('Choose a priority.')).not.toBeInTheDocument();
  });

  it('Enter in a Priority radio moves to Description, checking none and sending nothing (AC-4)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await user.click(radio(/^P2/));

    await user.keyboard('{Enter}');

    expect(description()).toHaveFocus();
    expect(radio(/^P2/)).toBeChecked();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('Enter in Description adds a line and sends nothing (AC-4)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();

    await user.type(description(), 'a{Enter}b');

    expect(description()).toHaveValue('a\nb');
    expect(description()).toHaveFocus();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('Enter in Deadline opens the calendar, never submits and never moves on (AC-4, FR-051)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    focusOn(deadline());

    await user.keyboard('{Enter}');

    expect(await screen.findByRole('dialog', { name: 'Choose a date' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Create Goal/, hidden: true })).not.toHaveFocus();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.queryByText('This value is too short.')).not.toBeInTheDocument();
  });

  it.each([
    ['Ctrl+Enter', '{Control>}{Enter}{/Control}'],
    ['Cmd+Enter', '{Meta>}{Enter}{/Meta}'],
  ])('%s on the Deadline submits the form (AC-4)', async (_n, keys) => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    focusOn(deadline());

    await user.keyboard(keys);

    expect(await screen.findByText('This value is too short.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: 'Choose a date' })).toBeNull();
  });

  it('Clear removes the chosen Deadline and sends null (AC-3, AC-6)', async () => {
    fetchMock.mockResolvedValue(bff(201, createdBody));
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await fill(user);
    await pickDeadline(user, 15);
    await user.click(deadline());
    await user.click(await screen.findByRole('button', { name: 'Clear' }));

    expect(deadline()).toHaveTextContent('Select a date');
    await user.click(submitButton());

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(sentBody()).toMatchObject({ deadline: null });
  });

  it.each([
    ['Ctrl+Enter', '{Control>}{Enter}{/Control}'],
    ['Cmd+Enter', '{Meta>}{Enter}{/Meta}'],
  ])(
    '%s in Description with an empty Name shows the errors and focuses Name (AC-4)',
    async (_n, keys) => {
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      renderForm();
      focusOn(description());

      await user.keyboard(keys);

      expect(await screen.findByText('This value is too short.')).toBeInTheDocument();
      await waitFor(() => expect(nameInput()).toHaveFocus());
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it('Cmd+Enter sends the typed values (AC-4)', async () => {
    fetchMock.mockResolvedValue(bff(201, createdBody));
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await fill(user);

    await user.keyboard('{Meta>}{Enter}{/Meta}');

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/en/goals/g-1'));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('Ctrl+Enter sends one request even when pressed twice while pending (AC-4)', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await fill(user);

    await user.keyboard('{Control>}{Enter}{Enter}{/Control}');

    await screen.findByRole('button', { name: /^Creating…/ });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('CreateGoalForm reused by the wizard (AC-5, D-01-09)', () => {
  it('hands the Goal to onCreated and does not navigate (AC-5)', async () => {
    fetchMock.mockResolvedValue(bff(201, createdBody));
    const onCreated = vi.fn();
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm('en', onCreated);
    await fill(user);

    await user.click(submitButton());

    await waitFor(() => expect(onCreated).toHaveBeenCalledExactlyOnceWith(createdBody));
    expect(replace).not.toHaveBeenCalled();
  });
});

describe('CreateGoalForm hidden by Activity after the navigation (AC-5)', () => {
  function renderInActivity() {
    const client = new QueryClient();
    const view = (mode: 'visible' | 'hidden') => (
      <I18nProvider locale="en" messages={getMessages('en')}>
        <LeaveGuardProvider>
          <QueryClientProvider client={client}>
            <Activity mode={mode}>
              <CreateGoalForm projects={PROJECTS} today={TODAY} />
            </Activity>
          </QueryClientProvider>
        </LeaveGuardProvider>
      </I18nProvider>
    );
    const { rerender } = render(view('visible'));
    return {
      hideAndShow: () => {
        rerender(view('hidden'));
        rerender(view('visible'));
      },
    };
  }

  it('starts fresh after a create and lets the next Goal be created (AC-5)', async () => {
    fetchMock.mockImplementation(async () => bff(201, createdBody));
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { hideAndShow } = renderInActivity();
    await fill(user);
    await user.click(submitButton());
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/en/goals/g-1'));

    hideAndShow();

    expect(nameInput()).toHaveValue('');
    expect(project()).toHaveAttribute('data-placeholder');
    expect(description()).toHaveValue('');
    screen.getAllByRole('radio').forEach((item) => expect(item).not.toBeChecked());
    expect(screen.getByText('0 / 1000')).toBeInTheDocument();
    expect(submitButton()).not.toHaveAttribute('aria-busy', 'true');
    await fill(user);
    await user.click(submitButton());
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  });

  it('keeps a draft that was not submitted (AC-5)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { hideAndShow } = renderInActivity();
    await fill(user);

    hideAndShow();

    expect(nameInput()).toHaveValue('Run fast');
    expect(project()).toHaveTextContent('Health Plan');
    expect(radio(/^P1/)).toBeChecked();
    expect(description()).toHaveValue('Notes');
  });
});

describe('CreateGoalForm leave guard (AC-4, FR-050)', () => {
  let back: ReturnType<typeof vi.spyOn>;

  function renderPage(origin: { initialProjectId?: string; returnHref?: string } = {}) {
    const client = new QueryClient();
    const tree = (mode: 'visible' | 'hidden') => (
      <TestProviders>
        <QueryClientProvider client={client}>
          <BrandLink />
          <SidebarNav />
          <LocaleToggle />
          <ShellProfileMenu fullName="Ada Lovelace" />
          <main>
            <PageHeader backHref="/en/goals" backLabel="Back to goals" title="Create Goal" />
            <Activity mode={mode}>
              <CreateGoalForm projects={PROJECTS} today={TODAY} {...origin} />
            </Activity>
          </main>
        </QueryClientProvider>
      </TestProviders>
    );
    const view = render(tree('visible'));
    return {
      user: userEvent.setup({ pointerEventsCheck: 0 }),
      hide: () => view.rerender(tree('hidden')),
      show: () => view.rerender(tree('visible')),
    };
  }

  const unsavedDialog = () => screen.queryByRole('dialog', { name: 'Unsaved changes' });
  const findDialog = () => screen.findByRole('dialog', { name: 'Unsaved changes' });
  const stay = (user: User) => user.click(screen.getByRole('button', { name: 'Stay on Page' }));
  const discard = (user: User) =>
    user.click(screen.getByRole('button', { name: 'Discard Changes' }));
  const unloadPrevented = () => {
    const event = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  };

  beforeEach(() => {
    window.history.replaceState({}, '', '/en/goals/create');
    back = vi.spyOn(window.history, 'back').mockImplementation(() => {
      setTimeout(() => {
        window.history.replaceState({}, '');
        window.dispatchEvent(new PopStateEvent('popstate'));
      }, 0);
    });
  });
  afterEach(() => back.mockRestore());

  it.each([
    ['the back link', () => screen.getByRole('link', { name: 'Back to goals' })],
    ['a sidebar link', () => screen.getByRole('link', { name: 'Projects' })],
    ['the header logo', () => screen.getByRole('link', { name: 'Archipelago, Dashboard' })],
    ['the language toggle', () => screen.getByRole('button', { name: 'УКР' })],
  ])(
    'asks before %s leaves a changed form, not an untouched one (AC-4)',
    async (_name, control) => {
      const { user } = renderPage();

      await user.click(control());
      expect(unsavedDialog()).toBeNull();
      const callsBefore = push.mock.calls.length;
      const input = nameInput();
      await user.type(input, 'A');
      expect(unloadPrevented()).toBe(true);
      await user.click(control());

      expect(await findDialog()).toBeInTheDocument();
      expect(push.mock.calls).toHaveLength(callsBefore);
      expect(input).toHaveValue('A');
    },
  );

  it.each([
    ['Project', (user: User) => choose(user, PROJECT_ID)],
    ['Priority', (user: User) => user.click(radio(/^P2/))],
    ['Description', (user: User) => user.type(description(), ' ')],
    ['Deadline', (user: User) => pickDeadline(user, 15)],
  ])('a changed %s alone arms the guard (AC-4, R13)', async (_field, change) => {
    const { user } = renderPage();

    await change(user);

    expect(unloadPrevented()).toBe(true);
    await user.click(screen.getByRole('link', { name: 'Back to goals' }));
    expect(await findDialog()).toBeInTheDocument();
  });

  it('asks nothing for a locked Project alone, but does once another field changes (AC-2, FR-050)', async () => {
    const { user } = renderPage({ initialProjectId: PROJECT_ID });
    expect(lockedProject()).toBeInTheDocument();
    expect(unloadPrevented()).toBe(false);

    await user.click(screen.getByRole('link', { name: 'Projects' }));
    expect(unsavedDialog()).toBeNull();
    await user.type(nameInput(), 'A');
    expect(unloadPrevented()).toBe(true);
    await user.click(screen.getByRole('link', { name: 'Back to goals' }));

    expect(await findDialog()).toBeInTheDocument();
  });

  it('asks before Log out and sends nothing until Discard Changes (AC-4)', async () => {
    const { user } = renderPage();
    await user.type(nameInput(), 'A');
    await user.click(screen.getByRole('button', { name: 'Ada Lovelace' }));

    await user.click(await screen.findByRole('menuitem', { name: 'Log out' }));

    expect(await findDialog()).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('asks on browser Back for a changed form (AC-4)', async () => {
    const { user } = renderPage();
    await user.type(nameInput(), 'A');

    act(() => {
      window.history.replaceState({}, '');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    expect(await findDialog()).toBeInTheDocument();
    await discard(user);
    await waitFor(() => expect(back).toHaveBeenCalled());
  });

  it('Stay keeps the values and the field errors and returns focus to the link (AC-4)', async () => {
    const { user } = renderPage();
    await user.click(submitButton());
    await screen.findByText('This value is too short.');
    await user.type(description(), 'Notes');

    await user.click(screen.getByRole('link', { name: 'Projects' }));
    await findDialog();
    await stay(user);

    await waitFor(() => expect(unsavedDialog()).toBeNull());
    expect(description()).toHaveValue('Notes');
    expect(screen.getByText('This value is too short.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Projects' })).toHaveFocus();
    expect(push).not.toHaveBeenCalled();
  });

  it('Discard Changes completes the exit and the form starts empty once hidden and shown (AC-4)', async () => {
    const { user, hide, show } = renderPage();
    await fill(user);

    await user.click(screen.getByRole('link', { name: 'Projects' }));
    await findDialog();
    await discard(user);

    await waitFor(() => expect(push).toHaveBeenCalledExactlyOnceWith('/en/projects'));
    hide();
    show();
    expect(nameInput()).toHaveValue('');
    expect(project()).toHaveAttribute('data-placeholder');
    expect(description()).toHaveValue('');
    screen.getAllByRole('radio').forEach((item) => expect(item).not.toBeChecked());
  });

  it('Cancel leaves with no dialog and no browser confirmation (AC-4)', async () => {
    const { user } = renderPage();
    await user.type(nameInput(), 'A');
    expect(unloadPrevented()).toBe(true);

    await user.click(cancelLink());

    await waitFor(() => expect(push).toHaveBeenCalledExactlyOnceWith('/en/goals'));
    expect(unsavedDialog()).toBeNull();
    expect(back).toHaveBeenCalledTimes(1);
    expect(unloadPrevented()).toBe(false);
  });

  it('changing the values back disarms: no dialog, no confirmation, the sentinel popped (AC-4)', async () => {
    const { user } = renderPage();
    await user.type(nameInput(), 'A');
    expect(unloadPrevented()).toBe(true);

    await user.clear(nameInput());

    await waitFor(() => expect(back).toHaveBeenCalledTimes(1));
    expect(unloadPrevented()).toBe(false);
    await user.click(screen.getByRole('link', { name: 'Projects' }));
    expect(unsavedDialog()).toBeNull();
  });

  it('a created Goal leaves the sentinel before the page goes to its details, with no dialog (AC-4)', async () => {
    fetchMock.mockResolvedValue(bff(201, createdBody));
    const { user } = renderPage();
    await fill(user);

    await user.click(submitButton());

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/en/goals/g-1'));
    expect(unsavedDialog()).toBeNull();
    expect(back).toHaveBeenCalledTimes(1);
    expect(back.mock.invocationCallOrder[0]).toBeLessThan(replace.mock.invocationCallOrder[0]);
    expect(unloadPrevented()).toBe(false);
  });
});

describe('CreateGoalForm Enter on the Project select (D-03-37, D-03-40, AC-1)', () => {
  it.each([
    ['Enter', '{Enter}'],
    ['Shift+Enter', '{Shift>}{Enter}{/Shift}'],
    ['Alt+Enter', '{Alt>}{Enter}{/Alt}'],
  ])('%s opens the list and sends nothing (AC-1)', async (_n, keys) => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    focusOn(project());

    await user.keyboard(keys);

    expect(await screen.findByRole('listbox')).toBeInTheDocument();
    expect(project()).toHaveAttribute('aria-expanded', 'true');
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.queryByText('Choose a project.')).not.toBeInTheDocument();
  });

  it('Escape closes the list without a change and keeps the focus on the select (AC-1)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    focusOn(project());
    await user.keyboard('{Enter}');
    await screen.findByRole('listbox');

    await user.keyboard('{Escape}');

    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
    await waitFor(() => expect(project()).toHaveFocus());
    expect(project()).toHaveAttribute('data-placeholder');
  });

  it('a letter on the closed select changes nothing (AC-1)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    focusOn(project());

    await user.keyboard('c');

    expect(project()).toHaveAttribute('data-placeholder');
    expect(screen.queryByRole('listbox')).toBeNull();
  });
});

describe('CreateGoalForm Deadline from today (US-04-21-web AC-1, AC-4)', () => {
  const isDisabled = (el: HTMLElement) =>
    el.matches(':disabled') || el.closest('[aria-disabled="true"]') !== null;

  it('dims the days before today in the Deadline calendar and does not choose them (AC-1)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();

    await user.click(deadline());
    const past = await screen.findByRole('button', { name: DAY.en(9) });

    expect(isDisabled(past)).toBe(true);
    expect(isDisabled(screen.getByRole('button', { name: DAY.en(10) }))).toBe(false);
    await user.click(past);
    expect(screen.getByRole('dialog', { name: 'Choose a date' })).toBeInTheDocument();
  });

  it.each([
    ['en', "The deadline can't be earlier than today."],
    ['uk', 'Дедлайн не може бути раніше за сьогодні.'],
  ] as const)(
    'shows the %s refusal under Deadline, invalid and focused, values kept, no toast, today not re-read (AC-4)',
    async (locale, text) => {
      fetchMock.mockResolvedValue(
        bff(422, {
          code: 'goal_deadline_before_today',
          fieldErrors: { deadline: ['goal_deadline_before_today'] },
        }),
      );
      const user = userEvent.setup({ pointerEventsCheck: 0 });
      renderForm(locale);
      await user.type(nameInput(locale), 'Run fast');
      await choose(user, OTHER_ID, locale);
      await user.click(radio(/^P2|^П2/));
      await user.type(description(locale), 'Notes');
      await pickDeadline(user, 15, locale);

      await user.click(submitButton(locale));

      expect(await screen.findByText(text)).toBeInTheDocument();
      expect(deadline(locale)).toHaveAttribute('aria-invalid', 'true');
      await waitFor(() => expect(deadline(locale)).toHaveFocus());
      expect(nameInput(locale)).toHaveValue('Run fast');
      expect(description(locale)).toHaveValue('Notes');
      expect(deadline(locale)).toHaveTextContent(
        locale === 'en' ? 'Jun 15, 2026' : '15 черв. 2026',
      );
      expect(replace).not.toHaveBeenCalled();
      expect(toast.getToasts()).toHaveLength(0);
      expect(submitButton(locale)).toBeEnabled();
      expect(fetchMock).toHaveBeenCalledTimes(1);

      await user.click(deadline(locale));
      expect(isDisabled(await screen.findByRole('button', { name: DAY[locale](9) }))).toBe(true);
    },
  );

  it('clears the refusal as soon as another day is chosen (AC-4)', async () => {
    fetchMock.mockResolvedValue(
      bff(422, {
        code: 'goal_deadline_before_today',
        fieldErrors: { deadline: ['goal_deadline_before_today'] },
      }),
    );
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    renderForm();
    await fill(user);
    await pickDeadline(user, 15);
    await user.click(submitButton());
    await waitFor(() => expect(deadline()).toHaveAttribute('aria-invalid', 'true'));

    await pickDeadline(user, 16);

    expect(deadline()).not.toHaveAttribute('aria-invalid');
  });
});

describe('CreateGoalForm options (US-06-14-web AC-1)', () => {
  function renderWith(props: Partial<React.ComponentProps<typeof CreateGoalForm>> = {}) {
    return render(
      <TestProviders locale="en">
        <QueryClientProvider client={new QueryClient()}>
          <CreateGoalForm projects={PROJECTS} today={TODAY} {...props} />
        </QueryClientProvider>
      </TestProviders>,
    );
  }

  it('takes no focus on mount by default (AC-1)', () => {
    renderWith();

    expect(nameInput()).not.toHaveFocus();
  });

  it('focuses Goal name on mount with isNameFocusedOnOpen (AC-1)', async () => {
    renderWith({ isNameFocusedOnOpen: true });

    await waitFor(() => expect(nameInput()).toHaveFocus());
  });

  it('replaces Cancel with backAction first and labels the submit button last (AC-1)', () => {
    const { container } = renderWith({
      backAction: <button type="button">Back here</button>,
      submitLabels: { submit: 'Continue', submitting: 'Working…' },
    });

    expect(screen.queryByRole('link', { name: 'Cancel' })).toBeNull();
    const actions = container.querySelector('.form-actions') as HTMLElement;
    expect(actions.firstElementChild).toBe(screen.getByRole('button', { name: 'Back here' }));
    expect(actions.lastElementChild).toBe(screen.getByRole('button', { name: /^Continue/ }));
    expect(screen.queryByRole('button', { name: /^Create Goal/ })).toBeNull();
  });
});
