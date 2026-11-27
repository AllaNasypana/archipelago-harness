import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Activity } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/toaster';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { CreateProjectForm } from './create-project-form';

const replace = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace }) }));

const fetchMock = vi.fn<typeof fetch>();
type User = ReturnType<typeof userEvent.setup>;

function renderForm(
  locale: Locale = 'en',
  onCreated?: (project: { id: string; name: string }) => void,
) {
  const client = new QueryClient();
  return render(
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <QueryClientProvider client={client}>
        <CreateProjectForm onCreated={onCreated} />
      </QueryClientProvider>
      <Toaster />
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

  it('submits on Enter in Name (AC-2)', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.type(nameInput(), 'A{Enter}');

    expect(await screen.findByText('This value is too short.')).toBeInTheDocument();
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

describe('CreateProjectForm hidden by Activity after the navigation (AC-3)', () => {
  function renderInActivity() {
    const client = new QueryClient();
    const view = (mode: 'visible' | 'hidden') => (
      <I18nProvider locale="en" messages={getMessages('en')}>
        <QueryClientProvider client={client}>
          <Activity mode={mode}>
            <CreateProjectForm />
          </Activity>
        </QueryClientProvider>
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
