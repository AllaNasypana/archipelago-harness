import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Activity } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/toaster';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { BrandLink } from '@/components/layout/brand-link';
import { SidebarNav } from '@/components/layout/sidebar-nav';
import { ShellProfileMenu } from '@/features/auth/components/shell-profile-menu';
import { LocaleToggle } from '@/features/i18n/components/locale-toggle';
import { TestProviders } from '@/test/render-with-i18n';
import { CreateProjectForm } from './create-project-form';
import { ProjectPageHeader } from './project-page-header';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';

const replace = vi.fn();
const push = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace, push }),
  usePathname: () => '/en/projects/create',
}));
vi.mock('@/features/i18n/actions/set-locale-cookie', () => ({ setLocaleCookie: vi.fn() }));

const fetchMock = vi.fn<typeof fetch>();
type User = ReturnType<typeof userEvent.setup>;

function renderForm(
  locale: Locale = 'en',
  onCreated?: (project: { id: string; name: string }) => void,
) {
  const client = new QueryClient();
  return render(
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <LeaveGuardProvider>
        <QueryClientProvider client={client}>
          <CreateProjectForm onCreated={onCreated} />
        </QueryClientProvider>
        <Toaster />
      </LeaveGuardProvider>
    </I18nProvider>,
  );
}

const bff = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });

const L = {
  en: { name: /^Project name/, description: /^Description \(optional\)/, submit: 'Create Project' },
  uk: { name: /^Назва проєкту/, description: /^Опис \(необов'язково\)/, submit: 'Створити проєкт' },
} as const;

const nameInput = (locale: Locale = 'en') => screen.getByRole('textbox', { name: L[locale].name });
const description = (locale: Locale = 'en') =>
  screen.getByRole('textbox', { name: L[locale].description });
const radio = (name: RegExp) => screen.getByRole('radio', { name });
const submitButton = (locale: Locale = 'en') =>
  screen.getByRole('button', { name: new RegExp(`^${L[locale].submit}`) });

async function fill(user: User, { priority = /^P1/ }: { priority?: RegExp } = {}) {
  await user.type(nameInput(), 'Health');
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

describe('CreateProjectForm start state (AC-1)', () => {
  it.each(['en', 'uk'] as const)(
    'shows empty %s fields, three radios none chosen and a zero counter (AC-1)',
    (locale) => {
      renderForm(locale);

      expect(nameInput(locale)).toHaveValue('');
      expect(description(locale)).toHaveValue('');
      const radios = screen.getAllByRole('radio');
      expect(radios).toHaveLength(3);
      radios.forEach((item) => expect(item).not.toBeChecked());
      expect(screen.getByText('0 / 1000')).toBeInTheDocument();
      expect(submitButton(locale)).toBeEnabled();
    },
  );

  it.each([
    ['en', 'Cancel', '/en/projects'],
    ['uk', 'Скасувати', '/uk/projects'],
  ] as const)('links %s Cancel to the Projects list (AC-1)', (locale, label, href) => {
    renderForm(locale);

    expect(screen.getByRole('link', { name: label })).toHaveAttribute('href', href);
  });

  it('owns no card surface: the page wraps it (AC-1, C2, H2)', () => {
    const { container } = renderForm();

    expect(container.querySelector('.card')).toBeNull();
    expect(container.querySelector('form')).not.toHaveClass('card');
  });

  it('updates the counter with the trimmed length while typing (AC-1)', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.type(description(), '  abc  ');

    expect(screen.getByText('3 / 1000')).toBeInTheDocument();
  });
});

describe('CreateProjectForm validation (AC-2)', () => {
  it('shows the Name and Priority errors for an empty submit, sends nothing, focuses Name (AC-2)', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(submitButton());

    expect(await screen.findByText('This value is too short.')).toBeInTheDocument();
    expect(screen.getByText('Choose a priority.')).toBeInTheDocument();
    expect(nameInput()).toHaveAttribute('aria-invalid', 'true');
    await waitFor(() => expect(nameInput()).toHaveFocus());
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows three errors and the over-limit counter in words for a 1001-character Description (AC-2)', async () => {
    const user = userEvent.setup();
    renderForm();
    await user.type(nameInput(), 'A');
    await user.click(description());
    await user.paste('a'.repeat(1001));

    await user.click(submitButton());

    expect(await screen.findByText('This value is too long.')).toBeInTheDocument();
    expect(screen.getByText('This value is too short.')).toBeInTheDocument();
    expect(screen.getByText('Choose a priority.')).toBeInTheDocument();
    expect(screen.getByText('1001 / 1000')).toHaveClass('text-destructive');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('focuses Priority when only it fails (AC-2)', async () => {
    const user = userEvent.setup();
    renderForm();
    await user.type(nameInput(), 'Health');

    await user.click(submitButton());

    expect(await screen.findByText('Choose a priority.')).toBeInTheDocument();
    await waitFor(() => expect(screen.getAllByRole('radio')[0]).toHaveFocus());
  });

  it('focuses Priority, not Description, when Name is valid and both fail (AC-2)', async () => {
    const user = userEvent.setup();
    renderForm();
    await user.type(nameInput(), 'Health');
    await user.click(description());
    await user.paste('a'.repeat(1001));

    await user.click(submitButton());

    expect(await screen.findByText('Choose a priority.')).toBeInTheDocument();
    expect(screen.getByText('This value is too long.')).toBeInTheDocument();
    await waitFor(() => expect(screen.getAllByRole('radio')[0]).toHaveFocus());
  });

  it('focuses Description when only it fails (AC-2)', async () => {
    const user = userEvent.setup();
    renderForm();
    await fill(user);
    await user.click(description());
    await user.paste('a'.repeat(1001));

    await user.click(submitButton());

    expect(await screen.findByText('This value is too long.')).toBeInTheDocument();
    await waitFor(() => expect(description()).toHaveFocus());
  });

  it('focuses Name when all three fail (AC-2)', async () => {
    const user = userEvent.setup();
    renderForm();
    await user.type(nameInput(), 'A');
    await user.click(description());
    await user.paste('a'.repeat(1001));

    await user.click(submitButton());

    expect(await screen.findByText('This value is too short.')).toBeInTheDocument();
    await waitFor(() => expect(nameInput()).toHaveFocus());
  });

  it('validates a too short Name on Ctrl+Enter, not on plain Enter (AC-2, FR-051)', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.type(nameInput(), 'A{Control>}{Enter}{/Control}');

    expect(await screen.findByText('This value is too short.')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('clears the Name error as soon as Name is edited (AC-2)', async () => {
    const user = userEvent.setup();
    renderForm();
    await user.click(submitButton());
    await screen.findByText('This value is too short.');

    await user.type(nameInput(), 'H');

    expect(screen.queryByText('This value is too short.')).not.toBeInTheDocument();
    expect(screen.getByText('Choose a priority.')).toBeInTheDocument();
  });
});

describe('CreateProjectForm submit (AC-3)', () => {
  it('shows "Creating…" and sends nothing more on a second click while pending (AC-3)', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const user = userEvent.setup();
    renderForm();
    await fill(user);

    await user.click(submitButton());
    await screen.findByRole('button', { name: /^Creating…/ });
    await user.click(screen.getByRole('button', { name: /^Creating…/ }));

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: /^Creating…/ })).toHaveAttribute('aria-busy', 'true');
  });

  it('sends the typed values in one request and hands the Project to onCreated (AC-3)', async () => {
    fetchMock.mockResolvedValue(bff(201, { id: 'p-1', name: 'Health' }));
    const onCreated = vi.fn();
    const user = userEvent.setup();
    renderForm('en', onCreated);
    await fill(user, { priority: /^P3/ });

    await user.click(submitButton());

    await waitFor(() => expect(onCreated).toHaveBeenCalledWith({ id: 'p-1', name: 'Health' }));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(JSON.parse((fetchMock.mock.calls[0]?.[1] as RequestInit).body as string)).toEqual({
      name: 'Health',
      priority: 'P3',
      description: 'Notes',
    });
    expect(replace).not.toHaveBeenCalled();
  });

  it('opens the Project page when no onCreated is given (AC-3)', async () => {
    fetchMock.mockResolvedValue(bff(201, { id: 'p-1', name: 'Health' }));
    const user = userEvent.setup();
    renderForm('uk');
    await user.type(nameInput('uk'), 'Здоров’я');
    await user.click(radio(/^P2/));

    await user.click(submitButton('uk'));

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/uk/projects/p-1'));
  });
});

describe('CreateProjectForm keyboard (US-00-14-web AC-1, AC-3, AC-4, AC-6)', () => {
  const focusOn = (element: HTMLElement) =>
    act(() => {
      element.focus();
    });

  it.each([
    ['Enter', '{Enter}'],
    ['Shift+Enter', '{Shift>}{Enter}{/Shift}'],
    ['Alt+Enter', '{Alt>}{Enter}{/Alt}'],
  ])(
    '%s in Name focuses the first radio, checks none, validates nothing, sends nothing (AC-1)',
    async (_n, keys) => {
      const user = userEvent.setup();
      renderForm();
      await user.type(nameInput(), 'A');

      await user.keyboard(keys);

      expect(screen.getAllByRole('radio')[0]).toHaveFocus();
      screen.getAllByRole('radio').forEach((item) => expect(item).not.toBeChecked());
      expect(screen.queryByText('This value is too short.')).not.toBeInTheDocument();
      expect(screen.queryByText('Choose a priority.')).not.toBeInTheDocument();
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it('Enter in a Priority radio moves the focus to Description (AC-1)', async () => {
    const user = userEvent.setup();
    renderForm();
    await user.click(radio(/^P2/));

    await user.keyboard('{Enter}');

    expect(description()).toHaveFocus();
    expect(radio(/^P2/)).toBeChecked();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('Enter in Description adds a line and sends nothing (AC-3)', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.type(description(), 'a{Enter}b');

    expect(description()).toHaveValue('a\nb');
    expect(description()).toHaveFocus();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ['Ctrl+Enter', '{Control>}{Enter}{/Control}'],
    ['Cmd+Enter', '{Meta>}{Enter}{/Meta}'],
  ])(
    '%s in Description with an empty Name shows the Name error and focuses Name (AC-4)',
    async (_n, keys) => {
      const user = userEvent.setup();
      renderForm();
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
    await fill(user);

    await user.keyboard('{Control>}{Enter}{Enter}{/Control}');

    await screen.findByRole('button', { name: /^Creating…/ });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('Cmd+Enter sends the typed values (AC-4)', async () => {
    fetchMock.mockResolvedValue(bff(201, { id: 'p-1', name: 'Health' }));
    const user = userEvent.setup();
    renderForm();
    await fill(user);

    await user.keyboard('{Meta>}{Enter}{/Meta}');

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/en/projects/p-1'));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('uses the shared form-actions row with Cancel before Submit in the DOM (AC-6)', () => {
    renderForm();

    const actions = screen.getByRole('link', { name: 'Cancel' }).parentElement;
    expect(actions).toHaveClass('form-actions');
    expect(
      screen.getByRole('link', { name: 'Cancel' }).compareDocumentPosition(submitButton()) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('Tab from Description reaches Cancel, then Submit (AC-6)', async () => {
    const user = userEvent.setup();
    renderForm();
    focusOn(description());

    await user.tab();
    expect(screen.getByRole('link', { name: 'Cancel' })).toHaveFocus();
    await user.tab();
    expect(submitButton()).toHaveFocus();
  });
});

describe('CreateProjectForm hidden by Activity after the navigation (AC-3)', () => {
  function renderInActivity() {
    const client = new QueryClient();
    const view = (mode: 'visible' | 'hidden') => (
      <I18nProvider locale="en" messages={getMessages('en')}>
        <LeaveGuardProvider>
          <QueryClientProvider client={client}>
            <Activity mode={mode}>
              <CreateProjectForm />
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

  it('starts fresh after a create and lets the next Project be created (AC-3)', async () => {
    fetchMock.mockImplementation(async () => bff(201, { id: 'p-1', name: 'Health' }));
    const user = userEvent.setup();
    const { hideAndShow } = renderInActivity();
    await fill(user);
    await user.click(submitButton());
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/en/projects/p-1'));

    hideAndShow();

    expect(nameInput()).toHaveValue('');
    expect(description()).toHaveValue('');
    screen.getAllByRole('radio').forEach((item) => expect(item).not.toBeChecked());
    expect(screen.getByText('0 / 1000')).toBeInTheDocument();
    expect(submitButton()).not.toHaveAttribute('aria-busy', 'true');
    await fill(user);
    await user.click(submitButton());
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  });

  it('keeps a draft that was not submitted (AC-3)', async () => {
    const user = userEvent.setup();
    const { hideAndShow } = renderInActivity();
    await fill(user);

    hideAndShow();

    expect(nameInput()).toHaveValue('Health');
    expect(radio(/^P1/)).toBeChecked();
    expect(description()).toHaveValue('Notes');
  });
});

describe('CreateProjectForm duplicate name (AC-4)', () => {
  it.each([
    ['en', 'A project with this name already exists. Archived projects count too.'],
    ['uk', 'Проєкт із такою назвою вже існує. Архівні проєкти теж враховуються.'],
  ] as const)(
    'shows the %s duplicate text under Name, focused, with every value kept (AC-4)',
    async (locale, text) => {
      fetchMock.mockResolvedValue(
        bff(409, { code: 'project_name_taken', fieldErrors: { name: ['project_name_taken'] } }),
      );
      const user = userEvent.setup();
      renderForm(locale);
      await user.type(nameInput(locale), 'Health');
      await user.click(radio(/^P2/));
      await user.type(description(locale), 'Notes');

      await user.click(submitButton(locale));

      expect(await screen.findByText(text)).toBeInTheDocument();
      expect(nameInput(locale)).toHaveAttribute('aria-invalid', 'true');
      await waitFor(() => expect(nameInput(locale)).toHaveFocus());
      expect(nameInput(locale)).toHaveValue('Health');
      expect(radio(/^P2/)).toBeChecked();
      expect(description(locale)).toHaveValue('Notes');
      expect(replace).not.toHaveBeenCalled();
      expect(submitButton(locale)).toBeEnabled();
    },
  );
});

describe('CreateProjectForm failure (AC-5)', () => {
  it('shows a destructive toast, keeps the fields and leaves the button enabled (AC-5)', async () => {
    fetchMock.mockResolvedValue(bff(500, { code: 'unexpected' }));
    const user = userEvent.setup();
    renderForm();
    await fill(user);

    await user.click(submitButton());

    const region = screen.getByRole('region', { name: 'Notifications' });
    expect(
      await within(region).findByText('Something went wrong. Please try again.'),
    ).toBeInTheDocument();
    expect(nameInput()).toHaveValue('Health');
    expect(radio(/^P1/)).toBeChecked();
    expect(description()).toHaveValue('Notes');
    expect(submitButton()).toBeEnabled();
    expect(replace).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('has no divider above the actions and keeps Cancel before Create Project (AC-3)', () => {
    renderForm();

    const cancel = screen.getByRole('link', { name: 'Cancel' });
    expect(cancel.parentElement).not.toHaveClass('border-t');
    expect(
      cancel.compareDocumentPosition(submitButton()) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});

describe('CreateProjectForm leave guard (US-02-07-web)', () => {
  let back: ReturnType<typeof vi.spyOn>;

  function renderPage() {
    const client = new QueryClient();
    const tree = (mode: 'visible' | 'hidden') => (
      <TestProviders>
        <QueryClientProvider client={client}>
          <BrandLink />
          <SidebarNav />
          <LocaleToggle />
          <ShellProfileMenu fullName="Ada Lovelace" />
          <main>
            <ProjectPageHeader
              backHref="/en/projects"
              backLabel="Back to projects"
              title="New project"
            />
            <Activity mode={mode}>
              <CreateProjectForm />
            </Activity>
          </main>
        </QueryClientProvider>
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
  const unloadPrevented = () => {
    const event = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  };

  beforeEach(() => {
    window.history.replaceState({}, '', '/en/projects/create');
    back = vi.spyOn(window.history, 'back').mockImplementation(() => {
      setTimeout(() => {
        window.history.replaceState({}, '');
        window.dispatchEvent(new PopStateEvent('popstate'));
      }, 0);
    });
  });
  afterEach(() => back.mockRestore());

  it.each([
    ['the back link', () => screen.getByRole('link', { name: 'Back to projects' })],
    ['a sidebar link', () => screen.getByRole('link', { name: 'Goals' })],
    ['the header logo', () => screen.getByRole('link', { name: 'Archipelago, Dashboard' })],
    ['the language toggle', () => screen.getByRole('button', { name: 'УКР' })],
  ])(
    'asks before %s leaves a changed form, not an untouched one (AC-1, AC-3, AC-5)',
    async (_name, control) => {
      const { user } = renderPage();

      await user.click(control());
      expect(unsavedDialog()).toBeNull();
      const input = nameInput();
      await user.type(input, 'A');
      expect(unloadPrevented()).toBe(true);
      await user.click(control());

      expect(await findDialog()).toBeInTheDocument();
      expect(push).not.toHaveBeenCalledWith('/en/goals');
      expect(input).toHaveValue('A');
    },
  );

  it('asks before Log out and sends nothing until Discard Changes (AC-3)', async () => {
    const { user } = renderPage();
    await user.type(nameInput(), 'A');
    await user.click(screen.getByRole('button', { name: 'Ada Lovelace' }));

    await user.click(await screen.findByRole('menuitem', { name: 'Log out' }));

    expect(await findDialog()).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('Stay keeps the values and the field errors and returns focus to the link (AC-2)', async () => {
    const { user } = renderPage();
    await user.click(submitButton());
    await screen.findByText('This value is too short.');
    await user.type(description(), 'Notes');

    await user.click(screen.getByRole('link', { name: 'Goals' }));
    await findDialog();
    await stay(user);

    await waitFor(() => expect(unsavedDialog()).toBeNull());
    expect(description()).toHaveValue('Notes');
    expect(screen.getByText('This value is too short.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Goals' })).toHaveFocus();
    expect(push).not.toHaveBeenCalled();
  });

  it('Discard Changes completes the exit and drops the entries once the page is hidden (AC-2)', async () => {
    const { user, hide, show } = renderPage();
    await fill(user);

    await user.click(screen.getByRole('link', { name: 'Goals' }));
    await findDialog();
    await discard(user);

    await waitFor(() => expect(push).toHaveBeenCalledExactlyOnceWith('/en/goals'));
    hide();
    show();
    expect(nameInput()).toHaveValue('');
    expect(description()).toHaveValue('');
    screen.getAllByRole('radio').forEach((item) => expect(item).not.toBeChecked());
  });

  it('Cancel leaves with no dialog and no browser confirmation (AC-5, AC-6)', async () => {
    const { user } = renderPage();
    await user.type(nameInput(), 'A');
    expect(unloadPrevented()).toBe(true);

    await user.click(screen.getByRole('link', { name: 'Cancel' }));

    await waitFor(() => expect(push).toHaveBeenCalledExactlyOnceWith('/en/projects'));
    expect(unsavedDialog()).toBeNull();
    expect(back).toHaveBeenCalledTimes(1);
    expect(unloadPrevented()).toBe(false);
  });

  it('changing the values back disarms: no dialog, no confirmation, the sentinel popped (AC-5, AC-7)', async () => {
    const { user } = renderPage();
    await user.type(nameInput(), 'A');
    expect(unloadPrevented()).toBe(true);

    await user.clear(nameInput());

    await waitFor(() => expect(back).toHaveBeenCalledTimes(1));
    expect(unloadPrevented()).toBe(false);
    await user.click(screen.getByRole('link', { name: 'Goals' }));
    expect(unsavedDialog()).toBeNull();
  });

  it('a created Project leaves the sentinel before the page goes to Details (AC-5, AC-6)', async () => {
    fetchMock.mockResolvedValue(bff(201, { id: 'p-1', name: 'Health' }));
    const { user } = renderPage();
    await fill(user);

    await user.click(submitButton());

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/en/projects/p-1'));
    expect(unsavedDialog()).toBeNull();
    expect(back).toHaveBeenCalledTimes(1);
    expect(back.mock.invocationCallOrder[0]).toBeLessThan(replace.mock.invocationCallOrder[0]);
  });

  it('after Cancel and Create again, Back asks and Discard leaves (F6)', async () => {
    const { user, hide, show } = renderPage();
    await user.type(nameInput(), 'A');
    await user.click(screen.getByRole('link', { name: 'Cancel' }));
    await waitFor(() => expect(push).toHaveBeenCalledWith('/en/projects'));
    hide();
    show();
    await waitFor(() => expect(unloadPrevented()).toBe(true));
    expect(nameInput()).toHaveValue('A');
    back.mockClear();

    act(() => {
      window.history.replaceState({}, '');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    expect(await findDialog()).toBeInTheDocument();
    await discard(user);
    await waitFor(() => expect(back).toHaveBeenCalledTimes(1));
  });

  it('keeps the page usable after Log out and Stay on Page: no pointer lock, focus on the menu button (F5, US-00-13-web AC-4)', async () => {
    const { user } = renderPage();
    await user.type(nameInput(), 'A');
    await user.click(screen.getByRole('button', { name: 'Ada Lovelace' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Log out' }));
    await findDialog();

    await stay(user);

    await waitFor(() => expect(unsavedDialog()).toBeNull());
    await waitFor(() => expect(document.body.style.pointerEvents).not.toBe('none'));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Ada Lovelace' })).toHaveFocus());
    await user.type(nameInput(), 'B');
    expect(nameInput()).toHaveValue('AB');
  });
});
