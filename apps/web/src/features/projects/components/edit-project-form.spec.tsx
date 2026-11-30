import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Activity } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/toaster';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { EditProjectForm } from './edit-project-form';
import { BrandLink } from '@/components/layout/brand-link';
import { SidebarNav } from '@/components/layout/sidebar-nav';
import { ShellProfileMenu } from '@/features/auth/components/shell-profile-menu';
import { LocaleToggle } from '@/features/i18n/components/locale-toggle';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';
import { TestProviders } from '@/test/render-with-i18n';
import { ProjectPageHeader } from './project-page-header';

const replace = vi.fn();
const push = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace, push, refresh: vi.fn() }),
  usePathname: () => '/en/projects/p-1/edit',
}));
vi.mock('@/features/i18n/actions/set-locale-cookie', () => ({ setLocaleCookie: vi.fn() }));

const fetchMock = vi.fn<typeof fetch>();
const onStale = vi.fn();
const onSubmitStart = vi.fn();
type User = ReturnType<typeof userEvent.setup>;

const stored = {
  id: 'p-1',
  name: 'Health Plan',
  description: 'Notes' as string | null,
  priority: 'P2' as const,
  status: 'active' as const,
  version: 3,
};

function tree(
  mode: 'visible' | 'hidden',
  locale: Locale,
  project: typeof stored,
  isStale: boolean,
  returnHref: string,
) {
  return (
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <LeaveGuardProvider>
        <QueryClientProvider client={client}>
          <Activity mode={mode}>
            <EditProjectForm
              project={project}
              returnHref={returnHref}
              isStale={isStale}
              onStale={onStale}
              onSubmitStart={onSubmitStart}
            />
          </Activity>
        </QueryClientProvider>
        <Toaster />
      </LeaveGuardProvider>
    </I18nProvider>
  );
}
let client = new QueryClient();
function renderForm({
  locale = 'en',
  project = stored,
  isStale = false,
  returnHref = `/${locale}/projects/p-1`,
}: { locale?: Locale; project?: typeof stored; isStale?: boolean; returnHref?: string } = {}) {
  const view = render(tree('visible', locale, project, isStale, returnHref));
  return {
    ...view,
    hideAndShow: () => {
      view.rerender(tree('hidden', locale, project, isStale, returnHref));
      view.rerender(tree('visible', locale, project, isStale, returnHref));
    },
  };
}

const bff = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });
const L = {
  en: { name: /^Project name/, description: /^Description \(optional\)/, submit: 'Save Changes' },
  uk: { name: /^Назва проєкту/, description: /^Опис \(необов'язково\)/, submit: 'Зберегти зміни' },
} as const;
const nameInput = (locale: Locale = 'en') => screen.getByRole('textbox', { name: L[locale].name });
const description = (locale: Locale = 'en') =>
  screen.getByRole('textbox', { name: L[locale].description });
const radio = (name: RegExp) => screen.getByRole('radio', { name });
const submitButton = (locale: Locale = 'en') =>
  screen.getByRole('button', { name: new RegExp(`^${L[locale].submit}`) });
const bodyOf = () => JSON.parse((fetchMock.mock.calls[0]?.[1] as RequestInit).body as string);

async function draft(user: User) {
  await user.clear(nameInput());
  await user.type(nameInput(), 'Draft name');
  await user.click(radio(/^P3/));
  await user.clear(description());
  await user.type(description(), 'Draft text');
}

beforeEach(() => {
  client = new QueryClient();
  fetchMock.mockReset();
  replace.mockReset();
  push.mockReset();
  onStale.mockReset();
  onSubmitStart.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(async () => {
  vi.unstubAllGlobals();
  act(() => {
    toast.dismiss();
  });
  await waitFor(() => expect(toast.getToasts()).toHaveLength(0));
});

describe('EditProjectForm start state (AC-1)', () => {
  it.each(['en', 'uk'] as const)(
    'shows the stored values of the Project with Priority preselected in %s',
    (locale) => {
      renderForm({ locale });

      expect(nameInput(locale)).toHaveValue('Health Plan');
      expect(description(locale)).toHaveValue('Notes');
      expect(radio(/^P2/)).toBeChecked();
      expect(radio(/^P1/)).not.toBeChecked();
      expect(radio(/^P3/)).not.toBeChecked();
      expect(screen.getByText('5 / 1000')).toBeInTheDocument();
      expect(submitButton(locale)).toBeEnabled();
    },
  );

  it('shows an empty Description for a null one (AC-1)', () => {
    renderForm({ project: { ...stored, description: null } });

    expect(description()).toHaveValue('');
    expect(screen.getByText('0 / 1000')).toBeInTheDocument();
  });

  it.each([
    ['en', 'Cancel'],
    ['uk', 'Скасувати'],
  ] as const)('links %s Cancel to the Details page of the Project (AC-3)', (locale, label) => {
    renderForm({ locale });

    expect(screen.getByRole('link', { name: label })).toHaveAttribute(
      'href',
      `/${locale}/projects/p-1`,
    );
  });

  it.each(['/en/projects', '/en/projects?status=all'])(
    'links Cancel to the return target %s (AC-3)',
    (returnHref) => {
      renderForm({ returnHref });

      expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', returnHref);
    },
  );

  it('owns no card, has no divider above the actions and puts Cancel before Save (AC-1)', () => {
    const { container } = renderForm();

    expect(container.querySelector('.card')).toBeNull();
    const cancel = screen.getByRole('link', { name: 'Cancel' });
    expect(cancel.parentElement).not.toHaveClass('border-t');
    expect(
      cancel.compareDocumentPosition(submitButton()) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('focuses Name on mount only while the conflict flag is set (AC-4)', async () => {
    renderForm({ isStale: true });

    await waitFor(() => expect(nameInput()).toHaveFocus());
  });

  it('takes no focus on mount without the conflict flag (AC-4)', async () => {
    renderForm({ isStale: false });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });

    expect(nameInput()).not.toHaveFocus();
  });
});

describe('EditProjectForm validation and duplicate name (AC-2)', () => {
  it('shows the Name error for a too short name, sends nothing, focuses Name', async () => {
    const user = userEvent.setup();
    renderForm();
    await user.clear(nameInput());
    await user.type(nameInput(), 'A');

    await user.click(submitButton());

    expect(await screen.findByText('This value is too short.')).toBeInTheDocument();
    expect(nameInput()).toHaveAttribute('aria-invalid', 'true');
    await waitFor(() => expect(nameInput()).toHaveFocus());
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows the too long error and the over-limit counter for a 1001-character Description', async () => {
    const user = userEvent.setup();
    renderForm();
    await user.click(description());
    await user.paste('a'.repeat(996));

    await user.click(submitButton());

    expect(await screen.findByText('This value is too long.')).toBeInTheDocument();
    expect(screen.getByText('1001 / 1000')).toHaveClass('text-destructive');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ['en', 'A project with this name already exists. Archived projects count too.'],
    ['uk', 'Проєкт із такою назвою вже існує. Архівні проєкти теж враховуються.'],
  ] as const)(
    'shows the %s duplicate text under Name, focused, values kept',
    async (locale, text) => {
      fetchMock.mockResolvedValue(
        bff(409, { code: 'project_name_taken', fieldErrors: { name: ['project_name_taken'] } }),
      );
      const user = userEvent.setup();
      renderForm({ locale });
      await user.type(nameInput(locale), ' Two');

      await user.click(submitButton(locale));

      expect(await screen.findByText(text)).toBeInTheDocument();
      await waitFor(() => expect(nameInput(locale)).toHaveFocus());
      expect(nameInput(locale)).toHaveValue('Health Plan Two');
      expect(radio(/^P2/)).toBeChecked();
      expect(replace).not.toHaveBeenCalled();
      expect(submitButton(locale)).toBeEnabled();
    },
  );
});

describe('EditProjectForm submit (AC-3, AC-6)', () => {
  it('shows "Saving…" and sends nothing more on a second click while pending (AC-6)', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const user = userEvent.setup();
    renderForm();

    await user.click(submitButton());
    await screen.findByRole('button', { name: /^Saving…/ });
    await user.click(screen.getByRole('button', { name: /^Saving…/ }));

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: /^Saving…/ })).toHaveAttribute('aria-busy', 'true');
  });

  it('sends the typed values with the version, then lands on Details (AC-3)', async () => {
    fetchMock.mockResolvedValue(bff(200, { id: 'p-1' }));
    const user = userEvent.setup();
    renderForm();
    await draft(user);

    await user.click(submitButton());

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/en/projects/p-1'));
    expect(bodyOf()).toEqual({
      name: 'Draft name',
      priority: 'P3',
      description: 'Draft text',
      version: 3,
    });
    expect(screen.queryByText('Changes saved')).toBeNull();
    expect(toast.getToasts()).toHaveLength(0);
  });

  it.each(['/en/projects', '/en/projects?status=all'])(
    'lands on the return target %s after a save (AC-3)',
    async (returnHref) => {
      fetchMock.mockResolvedValue(bff(200, { id: 'p-1' }));
      const user = userEvent.setup();
      renderForm({ returnHref });

      await user.click(submitButton());

      await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith(returnHref));
    },
  );

  it('lands on Details, not the list, for an archived Project (AC-5)', async () => {
    fetchMock.mockResolvedValue(bff(409, { code: 'project_archived' }));
    const user = userEvent.setup();
    renderForm({ returnHref: '/en/projects?status=all' });

    await user.click(submitButton());

    await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith('/en/projects/p-1'));
  });

  it('lands on the Ukrainian Details page and shows no toast (AC-3)', async () => {
    fetchMock.mockResolvedValue(bff(200, { id: 'p-1' }));
    const user = userEvent.setup();
    renderForm({ locale: 'uk' });

    await user.click(submitButton('uk'));

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/uk/projects/p-1'));
    expect(screen.queryByText('Зміни збережено')).toBeNull();
    expect(toast.getToasts()).toHaveLength(0);
  });

  it('shows the archived warning toast and lands on Details for a 409 project_archived (AC-5)', async () => {
    fetchMock.mockResolvedValue(bff(409, { code: 'project_archived' }));
    const user = userEvent.setup();
    renderForm();

    await user.click(submitButton());

    expect(
      await screen.findByText("This project was archived, so your changes weren't saved."),
    ).toBeInTheDocument();
    expect(replace).toHaveBeenCalledWith('/en/projects/p-1');
  });

  it('shows a destructive toast, keeps the typed values and leaves Save enabled on a failure (AC-6)', async () => {
    fetchMock.mockResolvedValue(bff(500, { code: 'unexpected' }));
    const user = userEvent.setup();
    renderForm();
    await draft(user);

    await user.click(submitButton());

    expect(await screen.findByText('Something went wrong. Please try again.')).toBeInTheDocument();
    expect(nameInput()).toHaveValue('Draft name');
    expect(radio(/^P3/)).toBeChecked();
    expect(description()).toHaveValue('Draft text');
    expect(submitButton()).toBeEnabled();
    expect(replace).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('EditProjectForm keyboard (US-00-14-web AC-1, AC-3, AC-4, AC-6)', () => {
  const focusOn = (element: HTMLElement) =>
    act(() => {
      element.focus();
    });

  it.each([
    ['Enter', '{Enter}'],
    ['Shift+Enter', '{Shift>}{Enter}{/Shift}'],
    ['Alt+Enter', '{Alt>}{Enter}{/Alt}'],
  ])('%s in Name focuses the checked radio and sends nothing (AC-1)', async (_n, keys) => {
    const user = userEvent.setup();
    renderForm();
    await user.clear(nameInput());
    await user.type(nameInput(), 'A');

    await user.keyboard(keys);

    expect(radio(/^P2/)).toHaveFocus();
    expect(radio(/^P2/)).toBeChecked();
    expect(screen.queryByText('This value is too short.')).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('Enter in a Priority radio moves the focus to Description (AC-1)', async () => {
    const user = userEvent.setup();
    renderForm();
    focusOn(radio(/^P2/));

    await user.keyboard('{Enter}');

    expect(description()).toHaveFocus();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('Enter in Description adds a line and sends nothing (AC-3)', async () => {
    const user = userEvent.setup();
    renderForm();
    await user.clear(description());

    await user.type(description(), 'a{Enter}b');

    expect(description()).toHaveValue('a\nb');
    expect(description()).toHaveFocus();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ['Ctrl+Enter', '{Control>}{Enter}{/Control}'],
    ['Cmd+Enter', '{Meta>}{Enter}{/Meta}'],
  ])(
    '%s in Description with a too short Name shows the Name error and focuses Name (AC-4)',
    async (_n, keys) => {
      const user = userEvent.setup();
      renderForm();
      await user.clear(nameInput());
      await user.type(nameInput(), 'A');
      focusOn(description());

      await user.keyboard(keys);

      expect(await screen.findByText('This value is too short.')).toBeInTheDocument();
      await waitFor(() => expect(nameInput()).toHaveFocus());
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it('Ctrl+Enter sends one request even when pressed twice while pending (AC-4)', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const user = userEvent.setup();
    renderForm();
    focusOn(description());

    await user.keyboard('{Control>}{Enter}{Enter}{/Control}');

    await screen.findByRole('button', { name: /^Saving…/ });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('Cmd+Enter sends the values with the version (AC-4)', async () => {
    fetchMock.mockResolvedValue(bff(200, { id: 'p-1' }));
    const user = userEvent.setup();
    renderForm();
    focusOn(description());

    await user.keyboard('{Meta>}{Enter}{/Meta}');

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/en/projects/p-1'));
    expect(bodyOf()).toMatchObject({ name: 'Health Plan', version: 3 });
  });

  it('uses the shared form-actions row with Cancel before Save in the DOM (AC-6)', () => {
    renderForm();

    const cancel = screen.getByRole('link', { name: 'Cancel' });
    expect(cancel.parentElement).toHaveClass('form-actions');
    expect(
      cancel.compareDocumentPosition(submitButton()) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('Tab from Description reaches Cancel, then Save (AC-6)', async () => {
    const user = userEvent.setup();
    renderForm();
    focusOn(description());

    await user.tab();
    expect(screen.getByRole('link', { name: 'Cancel' })).toHaveFocus();
    await user.tab();
    expect(submitButton()).toHaveFocus();
  });
});

describe('EditProjectForm hidden by Activity (AC-1)', () => {
  it('shows the stored values again after a hide, not the draft (AC-1)', async () => {
    const user = userEvent.setup();
    const { hideAndShow } = renderForm();
    await draft(user);

    hideAndShow();

    expect(nameInput()).toHaveValue('Health Plan');
    expect(radio(/^P2/)).toBeChecked();
    expect(description()).toHaveValue('Notes');
    expect(screen.getByText('5 / 1000')).toBeInTheDocument();
  });

  it('shows no field error after a hide that followed a failed validation (AC-1)', async () => {
    const user = userEvent.setup();
    const { hideAndShow } = renderForm();
    await user.clear(nameInput());
    await user.click(submitButton());
    await screen.findByText('This value is too short.');

    hideAndShow();

    expect(screen.queryByText('This value is too short.')).not.toBeInTheDocument();
    expect(nameInput()).toHaveValue('Health Plan');
    expect(nameInput()).not.toHaveAttribute('aria-invalid', 'true');
  });

  it('shows no duplicate-name error after a hide (AC-1)', async () => {
    fetchMock.mockResolvedValue(
      bff(409, { code: 'project_name_taken', fieldErrors: { name: ['project_name_taken'] } }),
    );
    const user = userEvent.setup();
    const { hideAndShow } = renderForm();
    await user.click(submitButton());
    await screen.findByText(/already exists/);

    hideAndShow();

    expect(screen.queryByText(/already exists/)).not.toBeInTheDocument();
  });

  it.each([
    ['updated', () => bff(200, { id: 'p-1' })],
    ['archived', () => bff(409, { code: 'project_archived' })],
    ['stale', () => bff(409, { code: 'stale_write' })],
  ])(
    'is unlocked with the stored values after a hide that followed %s (AC-1)',
    async (_n, answer) => {
      fetchMock.mockImplementation(async () => answer());
      const user = userEvent.setup();
      const { hideAndShow } = renderForm();
      await draft(user);
      await user.click(submitButton());
      await waitFor(() => expect(onStale.mock.calls.length + replace.mock.calls.length).toBe(1));

      hideAndShow();

      expect(nameInput()).toHaveValue('Health Plan');
      expect(submitButton()).not.toHaveAttribute('aria-busy', 'true');
      await user.click(submitButton());
      await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    },
  );
});

describe('EditProjectForm leave guard (US-02-08-web)', () => {
  let back: ReturnType<typeof vi.spyOn>;
  let pushState: ReturnType<typeof vi.spyOn>;
  const DETAILS = '/en/projects/p-1';

  function renderPage(returnHref = DETAILS) {
    const tree = (mode: 'visible' | 'hidden') => (
      <TestProviders>
        <QueryClientProvider client={client}>
          <BrandLink />
          <SidebarNav />
          <LocaleToggle />
          <ShellProfileMenu fullName="Ada Lovelace" />
          <main>
            <ProjectPageHeader backHref={returnHref} backLabel="Health Plan" title="Edit Project" />
            <Activity mode={mode}>
              <EditProjectForm
                project={stored}
                returnHref={returnHref}
                isStale={false}
                onStale={onStale}
                onSubmitStart={onSubmitStart}
              />
            </Activity>
          </main>
        </QueryClientProvider>
        <Toaster />
      </TestProviders>
    );
    const view = render(tree('visible'));
    return {
      user: userEvent.setup(),
      hide: () => view.rerender(tree('hidden')),
      show: () => view.rerender(tree('visible')),
    };
  }

  const unsavedDialog = () => screen.queryByRole('dialog', { name: 'Unsaved changes' });
  const findDialog = () => screen.findByRole('dialog', { name: 'Unsaved changes' });
  const stay = (user: User) => user.click(screen.getByRole('button', { name: 'Stay on Page' }));
  const discard = (user: User) =>
    user.click(screen.getByRole('button', { name: 'Discard Changes' }));
  const cancel = () => screen.getByRole('link', { name: 'Cancel' });
  const unloadPrevented = () => {
    const event = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  };
  const browserBack = () =>
    act(() => {
      window.history.replaceState({}, '');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

  beforeEach(() => {
    window.history.replaceState({}, '', '/en/projects/p-1/edit');
    back = vi.spyOn(window.history, 'back').mockImplementation(() => {
      setTimeout(() => browserBackEvent(), 0);
    });
    pushState = vi.spyOn(window.history, 'pushState');
  });
  afterEach(() => {
    back.mockRestore();
    pushState.mockRestore();
  });
  function browserBackEvent() {
    window.history.replaceState({}, '');
    window.dispatchEvent(new PopStateEvent('popstate'));
  }

  it.each([
    ['the back link', () => screen.getByRole('link', { name: 'Health Plan' })],
    ['a sidebar link', () => screen.getByRole('link', { name: 'Goals' })],
    ['the header logo', () => screen.getByRole('link', { name: 'Archipelago, Dashboard' })],
    ['the language toggle', () => screen.getByRole('button', { name: 'УКР' })],
  ])(
    'asks before %s leaves a changed form, not an untouched one (AC-1, AC-2)',
    async (_name, control) => {
      const { user } = renderPage();

      await user.click(control());
      expect(unsavedDialog()).toBeNull();
      expect(unloadPrevented()).toBe(false);
      await user.type(nameInput(), ' X');
      expect(unloadPrevented()).toBe(true);
      await user.click(control());

      expect(await findDialog()).toBeInTheDocument();
      expect(push).not.toHaveBeenCalledWith('/en/goals');
      expect(window.location.pathname).toBe('/en/projects/p-1/edit');
      // the open modal hides the form from the accessibility tree
      expect(screen.getByRole('textbox', { name: /^Project name/, hidden: true })).toHaveValue(
        'Health Plan X',
      );
    },
  );

  it('asks before Log out and sends nothing until Discard Changes (AC-1)', async () => {
    const { user } = renderPage();
    await user.type(nameInput(), ' X');
    await user.click(screen.getByRole('button', { name: 'Ada Lovelace' }));

    await user.click(await screen.findByRole('menuitem', { name: 'Log out' }));

    expect(await findDialog()).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('keeps the page usable after Log out and Stay on Page: focus on the menu button (US-00-13-web AC-4)', async () => {
    const { user } = renderPage();
    await user.type(nameInput(), ' X');
    await user.click(screen.getByRole('button', { name: 'Ada Lovelace' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Log out' }));
    await findDialog();

    await stay(user);

    await waitFor(() => expect(unsavedDialog()).toBeNull());
    await waitFor(() => expect(screen.getByRole('button', { name: 'Ada Lovelace' })).toHaveFocus());
    await waitFor(() => expect(document.body.style.pointerEvents).not.toBe('none'));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('opens with focus on Stay on Page, the other action being Discard Changes (AC-1, D-02-24)', async () => {
    const { user } = renderPage();
    await user.click(description());
    await user.paste(' more');

    await user.click(screen.getByRole('link', { name: 'Health Plan' }));

    await findDialog();
    expect(screen.getByRole('button', { name: 'Stay on Page' })).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Discard Changes' })).toBeInTheDocument();
  });

  it.each([
    ['Stay on Page', (user: User) => stay(user)],
    ['Escape', (user: User) => user.keyboard('{Escape}')],
  ])('%s keeps every value and field error (AC-1)', async (_name, close) => {
    const { user } = renderPage();
    await user.clear(nameInput());
    await user.type(nameInput(), 'A');
    await user.click(submitButton());
    await screen.findByText('This value is too short.');
    await user.type(description(), ' more');

    await user.click(screen.getByRole('link', { name: 'Goals' }));
    await findDialog();
    await close(user);

    await waitFor(() => expect(unsavedDialog()).toBeNull());
    expect(description()).toHaveValue('Notes more');
    expect(screen.getByText('This value is too short.')).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });

  it('Discard Changes completes the exit with one Back first, then the page shows the opening values (AC-1, AC-3)', async () => {
    const { user, hide, show } = renderPage();
    await draft(user);

    await user.click(screen.getByRole('link', { name: 'Goals' }));
    await findDialog();
    await discard(user);

    await waitFor(() => expect(push).toHaveBeenCalledExactlyOnceWith('/en/goals'));
    expect(back).toHaveBeenCalledTimes(1);
    expect(back.mock.invocationCallOrder[0]).toBeLessThan(
      push.mock.invocationCallOrder[0] as number,
    );
    hide();
    show();
    expect(nameInput()).toHaveValue('Health Plan');
    expect(radio(/^P2/)).toBeChecked();
    expect(description()).toHaveValue('Notes');
  });

  it('browser Back asks; Discard then runs only the held history.back() (AC-1, AC-3)', async () => {
    const { user } = renderPage();
    await user.type(nameInput(), ' X');
    await waitFor(() => expect(unloadPrevented()).toBe(true));
    back.mockClear();

    browserBack();

    expect(await findDialog()).toBeInTheDocument();
    await discard(user);
    await waitFor(() => expect(back).toHaveBeenCalledTimes(1));
  });

  it('Cancel from a changed form: no dialog, no confirmation, one Back, replace to the return target, no entry pushed (AC-3)', async () => {
    const { user } = renderPage('/en/projects?status=all');
    await user.type(nameInput(), ' X');
    expect(unloadPrevented()).toBe(true);
    pushState.mockClear();

    await user.click(cancel());

    await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith('/en/projects?status=all'));
    expect(unsavedDialog()).toBeNull();
    expect(back).toHaveBeenCalledTimes(1);
    expect(back.mock.invocationCallOrder[0]).toBeLessThan(
      replace.mock.invocationCallOrder[0] as number,
    );
    expect(pushState).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
    expect(unloadPrevented()).toBe(false);
  });

  it('Cancel from an untouched form replaces without any history step (AC-3)', async () => {
    const { user } = renderPage();

    await user.click(cancel());

    await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith(DETAILS));
    expect(back).not.toHaveBeenCalled();
    expect(pushState).not.toHaveBeenCalled();
  });

  it('Cancel from a form changed back to its opening values leaves with that one Back only (AC-3)', async () => {
    const { user } = renderPage();
    await user.type(nameInput(), 'X');
    await user.type(nameInput(), '{Backspace}');
    await waitFor(() => expect(back).toHaveBeenCalledTimes(1));
    expect(unloadPrevented()).toBe(false);

    await user.click(cancel());

    await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith(DETAILS));
    expect(back).toHaveBeenCalledTimes(1);
    expect(unsavedDialog()).toBeNull();
  });

  it.each([['Control'], ['Meta']])(
    'a %s-click on Cancel stays a plain link; a plain click then leaves (AC-3)',
    async (modifier) => {
      const { user } = renderPage();
      await user.type(nameInput(), ' X');

      await user.keyboard(`{${modifier}>}`);
      await user.click(cancel());
      await user.keyboard(`{/${modifier}}`);
      expect(replace).not.toHaveBeenCalled();
      expect(back).not.toHaveBeenCalled();
      await user.click(cancel());

      await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith(DETAILS));
    },
  );

  it('a successful Save leaves with no dialog, one Back before the replace (AC-3)', async () => {
    fetchMock.mockResolvedValue(bff(200, { id: 'p-1' }));
    const { user } = renderPage('/en/projects');
    await user.type(nameInput(), ' X');
    expect(unloadPrevented()).toBe(true);
    pushState.mockClear();

    await user.click(submitButton());

    await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith('/en/projects'));
    expect(unsavedDialog()).toBeNull();
    expect(back).toHaveBeenCalledTimes(1);
    expect(back.mock.invocationCallOrder[0]).toBeLessThan(
      replace.mock.invocationCallOrder[0] as number,
    );
    expect(pushState).not.toHaveBeenCalled();
    expect(unloadPrevented()).toBe(false);
  });

  it('an archived Project: warning toast, one Back, replace to Details, no dialog (AC-4)', async () => {
    fetchMock.mockResolvedValue(bff(409, { code: 'project_archived' }));
    const { user } = renderPage('/en/projects');
    await user.type(nameInput(), ' X');

    await user.click(submitButton());

    expect(
      await screen.findByText("This project was archived, so your changes weren't saved."),
    ).toBeInTheDocument();
    await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith(DETAILS));
    expect(back).toHaveBeenCalledTimes(1);
    expect(unsavedDialog()).toBeNull();
  });
});
