import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Activity, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/toaster';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import type { Project } from '@/lib/api/get-project';
import type { EditReturnTarget } from '../types';
import { EditProject } from './edit-project';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';

const replace = vi.fn();
const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace, refresh }) }));

const fetchMock = vi.fn<typeof fetch>();
const stored: Project = {
  id: 'p-1',
  name: 'Health Plan',
  description: 'Notes',
  priority: 'P2',
  status: 'active',
  version: 3,
};
const reloaded: Project = {
  ...stored,
  name: 'Renamed Elsewhere',
  description: 'Changed elsewhere',
  priority: 'P1',
  version: 4,
};

/** What Next does on `router.refresh()`: new props for the same component, inside the transition. */
const refreshBridge = { apply: (_project: Project) => {} };
let mode: 'visible' | 'hidden' = 'visible';
const details = (locale: Locale): EditReturnTarget => ({
  href: `/${locale}/projects/p-1`,
  toList: false,
});
let target: EditReturnTarget | undefined;

function Page({ locale }: { locale: Locale }) {
  const [project, setProject] = useState(stored);
  useEffect(() => {
    refreshBridge.apply = setProject;
  }, []);
  return (
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <LeaveGuardProvider>
        <QueryClientProvider client={client}>
          <Activity mode={mode}>
            <EditProject project={project} returnTo={target ?? details(locale)} />
          </Activity>
        </QueryClientProvider>
        <Toaster />
      </LeaveGuardProvider>
    </I18nProvider>
  );
}
let client = new QueryClient();
const renderPage = (locale: Locale = 'en') => render(<Page locale={locale} />);

const bff = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });
const nameInput = () => screen.getByRole('textbox', { name: /^Project name/ });
const save = () => screen.getByRole('button', { name: /^Save Changes/ });
const bodyOf = (call: number) =>
  JSON.parse((fetchMock.mock.calls[call]?.[1] as RequestInit).body as string);
const BANNER = 'This project was changed somewhere else';

beforeEach(() => {
  mode = 'visible';
  target = undefined;
  client = new QueryClient();
  fetchMock.mockReset();
  replace.mockReset();
  refresh.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(async () => {
  vi.unstubAllGlobals();
  act(() => {
    toast.dismiss();
  });
  await waitFor(() => expect(toast.getToasts()).toHaveLength(0));
});

describe('EditProject layout (AC-1)', () => {
  it.each([
    ['en', 'Edit Project', 'Change the name, priority or description.'],
    ['uk', 'Редагувати проєкт', 'Змініть назву, пріоритет або опис.'],
  ] as const)('shows the %s title, subtitle and the form in a card', (locale, title, subtitle) => {
    const { container } = renderPage(locale);

    expect(screen.getByRole('heading', { level: 1, name: title })).toBeVisible();
    expect(screen.getByText(subtitle)).toBeVisible();
    expect(container.querySelector('.card form')).not.toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows a back link named by the Project to its Details page (AC-1)', () => {
    renderPage();

    expect(screen.getByRole('link', { name: 'Health Plan' })).toHaveAttribute(
      'href',
      '/en/projects/p-1',
    );
  });

  it.each([
    ['en', { href: '/en/projects', toList: true }, 'Projects'],
    ['en', { href: '/en/projects?status=all', toList: true }, 'Projects'],
    ['uk', { href: '/uk/projects?status=all', toList: true }, 'Проєкти'],
  ] as const)(
    'names the back link of a %s list target %j "Projects" and points it there (AC-3)',
    (locale, returnTo, label) => {
      target = returnTo;
      renderPage(locale);

      expect(screen.getByRole('link', { name: label })).toHaveAttribute('href', returnTo.href);
      expect(screen.queryByRole('link', { name: 'Health Plan' })).toBeNull();
    },
  );

  it('points Cancel at the return target (AC-3)', () => {
    target = { href: '/en/projects?status=all', toList: true };
    renderPage();

    expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute(
      'href',
      '/en/projects?status=all',
    );
  });

  it('fills the form from the stored values (AC-1)', () => {
    renderPage();

    expect(nameInput()).toHaveValue('Health Plan');
    expect(screen.getByRole('radio', { name: /^P2/ })).toBeChecked();
  });
});

describe('EditProject changed elsewhere (AC-4)', () => {
  async function saveStale(user: ReturnType<typeof userEvent.setup>) {
    fetchMock.mockResolvedValueOnce(bff(409, { code: 'stale_write' }));
    refresh.mockImplementation(() => refreshBridge.apply(reloaded));
    await user.clear(nameInput());
    await user.type(nameInput(), 'My unsaved edit');
    await user.click(save());
  }

  it('re-reads the page once, shows the reloaded values and a warning alert above the form (AC-4)', async () => {
    const user = userEvent.setup();
    renderPage();

    await saveStale(user);

    const alert = await screen.findByRole('alert');
    expect(within(alert).getByRole('heading', { level: 2, name: BANNER })).toBeVisible();
    expect(
      within(alert).getByText(
        'The form now shows the latest saved values. Make your changes again and save.',
      ),
    ).toBeVisible();
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(nameInput()).toHaveValue('Renamed Elsewhere');
    expect(screen.getByRole('textbox', { name: /^Description/ })).toHaveValue('Changed elsewhere');
    expect(screen.getByRole('radio', { name: /^P1/ })).toBeChecked();
    expect(replace).not.toHaveBeenCalled();
    expect(
      alert.compareDocumentPosition(nameInput()) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('moves focus to Name after the reload and shows no toast (AC-4)', async () => {
    const user = userEvent.setup();
    renderPage();

    await saveStale(user);

    await screen.findByRole('alert');
    await waitFor(() => expect(nameInput()).toHaveFocus());
    expect(screen.queryByText('Something went wrong. Please try again.')).toBeNull();
  });

  it('shows the Ukrainian warning (AC-4)', async () => {
    const user = userEvent.setup();
    renderPage('uk');
    fetchMock.mockResolvedValueOnce(bff(409, { code: 'stale_write' }));
    refresh.mockImplementation(() => refreshBridge.apply(reloaded));

    await user.click(screen.getByRole('button', { name: /^Зберегти зміни/ }));

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Цей проєкт змінили в іншому місці' }),
    ).toBeVisible();
  });

  it('keeps the banner through the remount, clears it at the next submit and sends the new version (AC-4)', async () => {
    const user = userEvent.setup();
    renderPage();
    await saveStale(user);
    await screen.findByRole('alert');
    fetchMock.mockResolvedValueOnce(bff(200, { id: 'p-1' }));

    await user.click(save());

    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(bodyOf(1)).toMatchObject({ name: 'Renamed Elsewhere', version: 4 });
    expect(bodyOf(0)).toMatchObject({ version: 3 });
  });

  it('keeps the list return target through the re-read and saves back to it (AC-3, AC-4)', async () => {
    const user = userEvent.setup();
    target = { href: '/en/projects?status=all', toList: true };
    renderPage();
    await saveStale(user);
    await screen.findByRole('alert');
    expect(screen.getByRole('link', { name: 'Projects' })).toHaveAttribute(
      'href',
      '/en/projects?status=all',
    );
    fetchMock.mockResolvedValueOnce(bff(200, { id: 'p-1' }));

    await user.click(save());

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/en/projects?status=all'));
  });

  it('keeps the input, unlocks Save and shows the unexpected toast when the re-read brings the same version (AC-4)', async () => {
    const user = userEvent.setup();
    renderPage();
    fetchMock.mockResolvedValueOnce(bff(409, { code: 'stale_write' }));
    refresh.mockImplementation(() => refreshBridge.apply({ ...stored }));
    await user.clear(nameInput());
    await user.type(nameInput(), 'My unsaved edit');

    await user.click(save());

    expect(await screen.findByText('Something went wrong. Please try again.')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(nameInput()).toHaveValue('My unsaved edit');
    expect(save()).toBeEnabled();
  });

  it('does not show the conflict banner or take focus when the page is shown again (AC-1)', async () => {
    const user = userEvent.setup();
    const view = renderPage();
    await saveStale(user);
    await screen.findByRole('alert');
    screen.getByRole('link', { name: 'Cancel' }).focus();

    mode = 'hidden';
    view.rerender(<Page locale="en" />);
    mode = 'visible';
    view.rerender(<Page locale="en" />);

    expect(screen.queryByRole('alert')).toBeNull();
    expect(nameInput()).not.toHaveFocus();
  });
});

describe('EditProject other outcomes (AC-5, AC-6)', () => {
  it('re-reads nothing and shows no banner after an unexpected failure, keeping the version (AC-6)', async () => {
    const user = userEvent.setup();
    renderPage();
    fetchMock.mockResolvedValueOnce(bff(500, { code: 'unexpected' }));
    fetchMock.mockResolvedValueOnce(bff(200, { id: 'p-1' }));
    await user.type(nameInput(), ' X');

    await user.click(save());
    await screen.findByText('Something went wrong. Please try again.');
    await user.click(save());

    expect(refresh).not.toHaveBeenCalled();
    expect(screen.queryByRole('alert')).toBeNull();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(bodyOf(1)).toMatchObject({ name: 'Health Plan X', version: 3 });
  });

  it('shows the archived warning toast and lands on Details, with no banner and no re-read (AC-5)', async () => {
    const user = userEvent.setup();
    renderPage();
    fetchMock.mockResolvedValueOnce(bff(409, { code: 'project_archived' }));

    await user.click(save());

    expect(
      await screen.findByText("This project was archived, so your changes weren't saved."),
    ).toBeInTheDocument();
    expect(replace).toHaveBeenCalledWith('/en/projects/p-1');
    expect(refresh).not.toHaveBeenCalled();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('lands on Details, not the list, when archived with a list target (AC-5)', async () => {
    const user = userEvent.setup();
    target = { href: '/en/projects?status=all', toList: true };
    renderPage();
    fetchMock.mockResolvedValueOnce(bff(409, { code: 'project_archived' }));

    await user.click(save());

    await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith('/en/projects/p-1'));
  });
});
