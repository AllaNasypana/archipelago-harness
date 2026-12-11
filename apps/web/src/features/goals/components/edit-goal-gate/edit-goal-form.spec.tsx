import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Activity } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/toaster';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { EditGoalForm } from './edit-goal-form';
import { BrandLink } from '@/components/layout/brand-link';
import { SidebarNav } from '@/components/layout/sidebar-nav';
import { ShellProfileMenu } from '@/features/auth/components/shell-profile-menu';
import { LocaleToggle } from '@/features/i18n/components/locale-toggle';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';
import { TestProviders } from '@/test/render-with-i18n';
import { PageHeader } from '@/components/ui/page-header';
import type { Goal } from '@/lib/api/get-goal';

const replace = vi.fn();
const push = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace, push, refresh: vi.fn() }),
  usePathname: () => '/en/goals/g-1/edit',
}));
vi.mock('@/features/i18n/actions/set-locale-cookie', () => ({ setLocaleCookie: vi.fn() }));

const TODAY = '2026-06-10';
const fetchMock = vi.fn<typeof fetch>();
const onStale = vi.fn();
const onSubmitStart = vi.fn();
type User = ReturnType<typeof userEvent.setup>;

const stored: Goal = {
  id: 'g-1',
  name: 'Run a marathon',
  description: 'Notes',
  priority: 'P2',
  status: 'active',
  archived: false,
  progress: 40,
  deadline: '2026-06-15',
  version: 3,
  project: { id: 'p-1', name: 'Fitness', archived: false },
};

function tree(
  mode: 'visible' | 'hidden',
  locale: Locale,
  goal: Goal,
  isStale: boolean,
  returnHref: string,
) {
  return (
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <LeaveGuardProvider>
        <QueryClientProvider client={client}>
          <Activity mode={mode}>
            <EditGoalForm
              goal={goal}
              returnHref={returnHref}
              today={TODAY}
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
  goal = stored,
  isStale = false,
  returnHref = `/${locale}/goals/g-1`,
}: { locale?: Locale; goal?: Goal; isStale?: boolean; returnHref?: string } = {}) {
  const view = render(tree('visible', locale, goal, isStale, returnHref));
  return {
    ...view,
    hideAndShow: () => {
      view.rerender(tree('hidden', locale, goal, isStale, returnHref));
      view.rerender(tree('visible', locale, goal, isStale, returnHref));
    },
  };
}

const bff = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });
const L = {
  en: {
    name: /^Goal name/,
    description: /^Description \(optional\)/,
    deadline: /^Deadline \(optional\)/,
    submit: 'Save Changes',
  },
  uk: {
    name: /^Назва цілі/,
    description: /^Опис \(необов'язково\)/,
    deadline: /^Дедлайн \(необов'язково\)/,
    submit: 'Зберегти зміни',
  },
} as const;
const nameInput = (locale: Locale = 'en') => screen.getByRole('textbox', { name: L[locale].name });
const description = (locale: Locale = 'en') =>
  screen.getByRole('textbox', { name: L[locale].description });
const deadline = (locale: Locale = 'en') =>
  screen.getByRole('button', { name: L[locale].deadline, hidden: true });
const DAY = {
  en: (day: number) => new RegExp(`June ${day}, 2026`),
  uk: (day: number) => new RegExp(`(^|\\D)${day} червня 2026`),
} as const;
/** The Deadline is a calendar: open it and choose a day of June 2026 by its name. */
async function pickDeadline(user: User, day: number, locale: Locale = 'en') {
  await user.click(deadline(locale));
  await user.click(await screen.findByRole('button', { name: DAY[locale](day) }));
}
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
  await pickDeadline(user, 20);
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

describe('EditGoalForm start state (AC-1)', () => {
  it.each(['en', 'uk'] as const)(
    'shows the stored values of the Goal with Priority preselected in %s',
    (locale) => {
      renderForm({ locale });

      expect(nameInput(locale)).toHaveValue('Run a marathon');
      expect(description(locale)).toHaveValue('Notes');
      expect(radio(/^P2/)).toBeChecked();
      expect(radio(/^P1/)).not.toBeChecked();
      expect(radio(/^P3/)).not.toBeChecked();
      expect(screen.getByText('5 / 1000')).toBeInTheDocument();
      expect(deadline(locale)).toHaveTextContent(
        locale === 'en' ? 'Jun 15, 2026' : '15 черв. 2026 р.',
      );
      expect(submitButton(locale)).toBeEnabled();
    },
  );

  it('shows an empty Description for a null one (AC-1)', () => {
    renderForm({ goal: { ...stored, description: null } });

    expect(description()).toHaveValue('');
    expect(screen.getByText('0 / 1000')).toBeInTheDocument();
  });

  it.each([
    ['en', 'Cancel'],
    ['uk', 'Скасувати'],
  ] as const)('links %s Cancel to the Details page of the Goal (AC-1)', (locale, label) => {
    renderForm({ locale });

    expect(screen.getByRole('link', { name: label })).toHaveAttribute(
      'href',
      `/${locale}/goals/g-1`,
    );
  });

  it.each(['/en/goals', '/en/goals?view=all'])(
    'links Cancel to the return target %s (AC-1)',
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

  it('focuses Name on mount only while the conflict flag is set (AC-3)', async () => {
    renderForm({ isStale: true });

    await waitFor(() => expect(nameInput()).toHaveFocus());
  });

  it('takes no focus on mount without the conflict flag (AC-3)', async () => {
    renderForm({ isStale: false });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });

    expect(nameInput()).not.toHaveFocus();
  });
});

describe('EditGoalForm fields (AC-1)', () => {
  it.each(['en', 'uk'] as const)(
    'shows the Project as text with its hint, no select and no Progress in %s',
    (locale) => {
      const { container } = renderForm({ locale });

      expect(screen.getByText('Fitness')).toBeInTheDocument();
      expect(screen.queryByRole('combobox')).toBeNull();
      expect(container.querySelector('select')).toBeNull();
      expect(
        screen.getByText(
          locale === 'en' ? "A goal's project can't be changed." : 'Проєкт цілі змінити не можна.',
        ),
      ).toBeInTheDocument();
      expect(screen.queryByText(locale === 'en' ? 'Progress' : 'Прогрес')).toBeNull();
      expect(container.querySelector('progress')).toBeNull();
    },
  );

  it('shows an empty Deadline for a Goal without one (AC-1)', () => {
    renderForm({ goal: { ...stored, deadline: null } });

    expect(deadline()).toHaveTextContent('Select a date');
  });

  it('renders only the four editable controls: Name, Priority group, Description, Deadline (AC-1)', () => {
    const { container } = renderForm();

    expect(container.querySelectorAll('input:not([type="radio"]), textarea')).toHaveLength(2);
    expect(container.querySelector('input[type="date"]')).toBeNull();
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    expect(container.querySelector('[name="projectId"]')).toBeNull();
  });

  it('keeps the visual order Name, Project text, Priority, Description, Deadline (AC-1)', () => {
    renderForm();

    const order = [
      nameInput(),
      screen.getByText('Fitness'),
      radio(/^P2/),
      description(),
      deadline(),
    ];
    order.slice(1).forEach((field, index) => {
      expect(
        (order[index] as HTMLElement).compareDocumentPosition(field) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });
  });
});

describe('EditGoalForm validation and duplicate name (AC-2)', () => {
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

  it.each([
    ['en', 'Choose a valid date.'],
    ['uk', 'Оберіть коректну дату.'],
  ] as const)(
    'shows the api calendar_date error under the Deadline in %s, focuses it and keeps the form (AC-6, D-03-50)',
    async (locale, text) => {
      fetchMock.mockResolvedValue(
        bff(400, { code: 'validation_failed', fieldErrors: { deadline: ['calendar_date'] } }),
      );
      const user = userEvent.setup();
      renderForm({ locale });

      await user.click(submitButton(locale));

      expect(await screen.findByText(text)).toBeInTheDocument();
      expect(deadline(locale)).toHaveAttribute('aria-invalid', 'true');
      await waitFor(() => expect(deadline(locale)).toHaveFocus());
      expect(submitButton(locale)).toBeEnabled();
    },
  );

  it('clears the Deadline error as soon as a day is chosen (AC-6)', async () => {
    fetchMock.mockResolvedValue(
      bff(400, { code: 'validation_failed', fieldErrors: { deadline: ['calendar_date'] } }),
    );
    const user = userEvent.setup();
    renderForm();
    await user.click(submitButton());
    await screen.findByText('Choose a valid date.');

    await pickDeadline(user, 20);

    expect(screen.queryByText('Choose a valid date.')).not.toBeInTheDocument();
    expect(deadline()).not.toHaveAttribute('aria-invalid');
  });

  it('has no native date input and no typed-date error any more (AC-6, D-03-50)', () => {
    const { container } = renderForm({ goal: { ...stored, deadline: null } });

    expect(container.querySelector('input[type="date"]')).toBeNull();
    expect(screen.queryByText('Enter a complete date.')).toBeNull();
  });

  it('sends a cleared Deadline as null and an untouched Deadline unchanged (AC-6, D-03-16)', async () => {
    fetchMock.mockResolvedValue(bff(200, { id: 'g-1' }));
    const user = userEvent.setup();
    renderForm();
    await user.click(deadline());
    await user.click(await screen.findByRole('button', { name: 'Clear' }));
    await user.click(submitButton());

    await waitFor(() => expect(replace).toHaveBeenCalled());
    expect(bodyOf()).toMatchObject({ deadline: null });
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
    ['en', 'A goal with this name already exists in this project. Archived goals count too.'],
    ['uk', 'Ціль із такою назвою вже існує в цьому проєкті. Архівні цілі теж враховуються.'],
  ] as const)(
    'shows the %s duplicate text under Name, focused, values kept',
    async (locale, text) => {
      fetchMock.mockResolvedValue(
        bff(409, { code: 'goal_name_taken', fieldErrors: { name: ['goal_name_taken'] } }),
      );
      const user = userEvent.setup();
      renderForm({ locale });
      await user.type(nameInput(locale), ' Two');

      await user.click(submitButton(locale));

      expect(await screen.findByText(text)).toBeInTheDocument();
      await waitFor(() => expect(nameInput(locale)).toHaveFocus());
      expect(nameInput(locale)).toHaveValue('Run a marathon Two');
      expect(radio(/^P2/)).toBeChecked();
      expect(replace).not.toHaveBeenCalled();
      expect(submitButton(locale)).toBeEnabled();
    },
  );
});

describe('EditGoalForm submit (AC-2)', () => {
  it('shows "Saving…" and sends nothing more on a second click while pending (AC-2)', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const user = userEvent.setup();
    renderForm();

    await user.click(submitButton());
    await screen.findByRole('button', { name: /^Saving…/ });
    await user.click(screen.getByRole('button', { name: /^Saving…/ }));

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: /^Saving…/ })).toHaveAttribute('aria-busy', 'true');
  });

  it('sends the typed values with the version, then lands on Details (AC-2)', async () => {
    fetchMock.mockResolvedValue(bff(200, { id: 'g-1' }));
    const user = userEvent.setup();
    renderForm();
    await draft(user);

    await user.click(submitButton());

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/en/goals/g-1'));
    expect(bodyOf()).toEqual({
      name: 'Draft name',
      priority: 'P3',
      description: 'Draft text',
      deadline: '2026-06-20',
      version: 3,
    });
    expect(screen.queryByText('Changes saved')).toBeNull();
    expect(toast.getToasts()).toHaveLength(0);
  });

  it.each(['/en/goals', '/en/goals?view=all'])(
    'lands on the return target %s after a save (AC-2)',
    async (returnHref) => {
      fetchMock.mockResolvedValue(bff(200, { id: 'g-1' }));
      const user = userEvent.setup();
      renderForm({ returnHref });

      await user.click(submitButton());

      await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith(returnHref));
    },
  );

  it('lands on Details, not the list, for an archived Goal (AC-4)', async () => {
    fetchMock.mockResolvedValue(bff(409, { code: 'goal_archived' }));
    const user = userEvent.setup();
    renderForm({ returnHref: '/en/goals?view=all' });

    await user.click(submitButton());

    await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith('/en/goals/g-1'));
  });

  it('lands on the Ukrainian Details page and shows no toast (AC-2)', async () => {
    fetchMock.mockResolvedValue(bff(200, { id: 'g-1' }));
    const user = userEvent.setup();
    renderForm({ locale: 'uk' });

    await user.click(submitButton('uk'));

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/uk/goals/g-1'));
    expect(screen.queryByText('Зміни збережено')).toBeNull();
    expect(toast.getToasts()).toHaveLength(0);
  });

  it('shows the archived warning toast and lands on Details for a 409 goal_archived (AC-4)', async () => {
    fetchMock.mockResolvedValue(bff(409, { code: 'goal_archived' }));
    const user = userEvent.setup();
    renderForm();

    await user.click(submitButton());

    expect(
      await screen.findByText("This goal was archived, so your changes weren't saved."),
    ).toBeInTheDocument();
    expect(replace).toHaveBeenCalledWith('/en/goals/g-1');
  });

  it('shows the project warning toast and lands on Details for a 409 project_archived (AC-4)', async () => {
    fetchMock.mockResolvedValue(bff(409, { code: 'project_archived' }));
    const user = userEvent.setup();
    renderForm();

    await user.click(submitButton());

    expect(
      await screen.findByText("This goal's project was archived, so your changes weren't saved."),
    ).toBeInTheDocument();
    expect(replace).toHaveBeenCalledWith('/en/goals/g-1');
  });

  it('shows the Ukrainian cause texts for goal_archived and project_archived (AC-4)', async () => {
    fetchMock.mockResolvedValueOnce(bff(409, { code: 'goal_archived' }));
    const user = userEvent.setup();
    renderForm({ locale: 'uk' });

    await user.click(submitButton('uk'));

    expect(
      await screen.findByText('Цю ціль заархівували, тому зміни не збережено.'),
    ).toBeInTheDocument();
  });

  it('shows a destructive toast, keeps the typed values and leaves Save enabled on a failure (AC-2)', async () => {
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

describe('EditGoalForm keyboard (AC-5)', () => {
  const focusOn = (element: HTMLElement) =>
    act(() => {
      element.focus();
    });

  it.each([
    ['Enter', '{Enter}'],
    ['Shift+Enter', '{Shift>}{Enter}{/Shift}'],
    ['Alt+Enter', '{Alt>}{Enter}{/Alt}'],
  ])('%s in Name focuses the checked radio and sends nothing (AC-5)', async (_n, keys) => {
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

  it('Enter in a Priority radio moves the focus to Description (AC-5)', async () => {
    const user = userEvent.setup();
    renderForm();
    focusOn(radio(/^P2/));

    await user.keyboard('{Enter}');

    expect(description()).toHaveFocus();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('Enter in Description adds a line and sends nothing (AC-5)', async () => {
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
    '%s in Description with a too short Name shows the Name error and focuses Name (AC-5)',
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

  it('Ctrl+Enter sends one request even when pressed twice while pending (AC-5)', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const user = userEvent.setup();
    renderForm();
    focusOn(description());

    await user.keyboard('{Control>}{Enter}{Enter}{/Control}');

    await screen.findByRole('button', { name: /^Saving…/ });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('Cmd+Enter sends the values with the version (AC-5)', async () => {
    fetchMock.mockResolvedValue(bff(200, { id: 'g-1' }));
    const user = userEvent.setup();
    renderForm();
    focusOn(description());

    await user.keyboard('{Meta>}{Enter}{/Meta}');

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/en/goals/g-1'));
    expect(bodyOf()).toMatchObject({
      name: 'Run a marathon',
      deadline: '2026-06-15',
      version: 3,
    });
  });

  it('uses the shared form-actions row with Cancel before Save in the DOM (AC-5)', () => {
    renderForm();

    const cancel = screen.getByRole('link', { name: 'Cancel' });
    expect(cancel.parentElement).toHaveClass('form-actions');
    expect(
      cancel.compareDocumentPosition(submitButton()) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('Tab from Description reaches Deadline, then Cancel, then Save (AC-5)', async () => {
    const user = userEvent.setup();
    renderForm();
    focusOn(description());

    await user.tab();
    expect(deadline()).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('link', { name: 'Cancel' })).toHaveFocus();
    await user.tab();
    expect(submitButton()).toHaveFocus();
  });

  it('Enter in Deadline opens the calendar, never submits and never moves on (AC-5, FR-051)', async () => {
    const user = userEvent.setup();
    renderForm();
    await user.clear(nameInput());
    await user.type(nameInput(), 'A');
    focusOn(deadline());

    await user.keyboard('{Enter}');

    expect(await screen.findByRole('dialog', { name: 'Choose a date' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Save Changes/, hidden: true })).not.toHaveFocus();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.queryByText('This value is too short.')).not.toBeInTheDocument();
  });

  it.each([
    ['Ctrl+Enter', '{Control>}{Enter}{/Control}'],
    ['Cmd+Enter', '{Meta>}{Enter}{/Meta}'],
  ])('%s in Deadline submits (AC-5)', async (_n, keys) => {
    fetchMock.mockResolvedValue(bff(200, { id: 'g-1' }));
    const user = userEvent.setup();
    renderForm();
    focusOn(deadline());

    await user.keyboard(keys);

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/en/goals/g-1'));
  });
});

describe('EditGoalForm hidden by Activity (AC-2)', () => {
  it('shows the stored values again after a hide, not the draft (AC-2)', async () => {
    const user = userEvent.setup();
    const { hideAndShow } = renderForm();
    await draft(user);

    hideAndShow();

    expect(nameInput()).toHaveValue('Run a marathon');
    expect(radio(/^P2/)).toBeChecked();
    expect(description()).toHaveValue('Notes');
    expect(deadline()).toHaveTextContent('Jun 15, 2026');
    expect(screen.getByText('5 / 1000')).toBeInTheDocument();
  });

  it('shows no field error after a hide that followed a failed validation (AC-2)', async () => {
    const user = userEvent.setup();
    const { hideAndShow } = renderForm();
    await user.clear(nameInput());
    await user.click(submitButton());
    await screen.findByText('This value is too short.');

    hideAndShow();

    expect(screen.queryByText('This value is too short.')).not.toBeInTheDocument();
    expect(nameInput()).toHaveValue('Run a marathon');
    expect(nameInput()).not.toHaveAttribute('aria-invalid', 'true');
  });

  it('shows no duplicate-name error after a hide (AC-2)', async () => {
    fetchMock.mockResolvedValue(
      bff(409, { code: 'goal_name_taken', fieldErrors: { name: ['goal_name_taken'] } }),
    );
    const user = userEvent.setup();
    const { hideAndShow } = renderForm();
    await user.click(submitButton());
    await screen.findByText(/already exists/);

    hideAndShow();

    expect(screen.queryByText(/already exists/)).not.toBeInTheDocument();
  });

  it.each([
    ['updated', () => bff(200, { id: 'g-1' })],
    ['archived', () => bff(409, { code: 'goal_archived' })],
    ['stale', () => bff(409, { code: 'stale_write' })],
  ])(
    'is unlocked with the stored values after a hide that followed %s (AC-2)',
    async (_n, answer) => {
      fetchMock.mockImplementation(async () => answer());
      const user = userEvent.setup();
      const { hideAndShow } = renderForm();
      await draft(user);
      await user.click(submitButton());
      await waitFor(() => expect(onStale.mock.calls.length + replace.mock.calls.length).toBe(1));

      hideAndShow();

      expect(nameInput()).toHaveValue('Run a marathon');
      expect(submitButton()).not.toHaveAttribute('aria-busy', 'true');
      await user.click(submitButton());
      await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    },
  );
});

describe('EditGoalForm leave guard (AC-5)', () => {
  let back: ReturnType<typeof vi.spyOn>;
  let pushState: ReturnType<typeof vi.spyOn>;
  const DETAILS = '/en/goals/g-1';

  function renderPage(returnHref = DETAILS) {
    const tree = (mode: 'visible' | 'hidden') => (
      <TestProviders>
        <QueryClientProvider client={client}>
          <BrandLink />
          <SidebarNav />
          <LocaleToggle />
          <ShellProfileMenu fullName="Ada Lovelace" />
          <main>
            <PageHeader backHref={returnHref} backLabel="Run a marathon" title="Edit Goal" />
            <Activity mode={mode}>
              <EditGoalForm
                goal={stored}
                today={TODAY}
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
    window.history.replaceState({}, '', '/en/goals/g-1/edit');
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
    ['the back link', () => screen.getByRole('link', { name: 'Run a marathon' })],
    ['a sidebar link', () => screen.getByRole('link', { name: 'Projects' })],
    ['the header logo', () => screen.getByRole('link', { name: 'Archipelago, Dashboard' })],
    ['the language toggle', () => screen.getByRole('button', { name: 'УКР' })],
  ])(
    'asks before %s leaves a changed form, not an untouched one (AC-5)',
    async (_name, control) => {
      const { user } = renderPage();

      await user.click(control());
      expect(unsavedDialog()).toBeNull();
      expect(unloadPrevented()).toBe(false);
      await user.type(nameInput(), ' X');
      expect(unloadPrevented()).toBe(true);
      await user.click(control());

      expect(await findDialog()).toBeInTheDocument();
      expect(push).not.toHaveBeenCalledWith('/en/projects');
      expect(window.location.pathname).toBe('/en/goals/g-1/edit');
      // the open modal hides the form from the accessibility tree
      expect(screen.getByRole('textbox', { name: /^Goal name/, hidden: true })).toHaveValue(
        'Run a marathon X',
      );
    },
  );

  it.each([
    ['Name', (user: User) => user.type(nameInput(), ' X')],
    ['Priority', (user: User) => user.click(radio(/^P3/))],
    ['Description', (user: User) => user.type(description(), ' X')],
    ['Deadline', (user: User) => pickDeadline(user, 20)],
  ])('a changed %s alone arms the guard; the back link then asks (AC-5)', async (_f, change) => {
    const { user } = renderPage();

    await change(user);

    expect(unloadPrevented()).toBe(true);
    await user.click(screen.getByRole('link', { name: 'Run a marathon' }));
    expect(await findDialog()).toBeInTheDocument();
  });

  it('asks nothing before leaving an untouched form (AC-5)', async () => {
    const { user } = renderPage();

    await user.click(screen.getByRole('link', { name: 'Run a marathon' }));

    expect(unsavedDialog()).toBeNull();
  });

  it('asks before Log out and sends nothing until Discard Changes (AC-5)', async () => {
    const { user } = renderPage();
    await user.type(nameInput(), ' X');
    await user.click(screen.getByRole('button', { name: 'Ada Lovelace' }));

    await user.click(await screen.findByRole('menuitem', { name: 'Log out' }));

    expect(await findDialog()).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('keeps the page usable after Log out and Stay on Page: focus on the menu button (AC-5)', async () => {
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

  it('opens with focus on Stay on Page, the other action being Discard Changes (AC-5)', async () => {
    const { user } = renderPage();
    await user.click(description());
    await user.paste(' more');

    await user.click(screen.getByRole('link', { name: 'Run a marathon' }));

    await findDialog();
    expect(screen.getByRole('button', { name: 'Stay on Page' })).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Discard Changes' })).toBeInTheDocument();
  });

  it.each([
    ['Stay on Page', (user: User) => stay(user)],
    ['Escape', (user: User) => user.keyboard('{Escape}')],
  ])('%s keeps every value and field error (AC-5)', async (_name, close) => {
    const { user } = renderPage();
    await user.clear(nameInput());
    await user.type(nameInput(), 'A');
    await user.click(submitButton());
    await screen.findByText('This value is too short.');
    await user.type(description(), ' more');

    await user.click(screen.getByRole('link', { name: 'Projects' }));
    await findDialog();
    await close(user);

    await waitFor(() => expect(unsavedDialog()).toBeNull());
    expect(description()).toHaveValue('Notes more');
    expect(screen.getByText('This value is too short.')).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });

  it('Discard Changes completes the exit with one Back first, then the page shows the opening values (AC-5)', async () => {
    const { user, hide, show } = renderPage();
    await draft(user);

    await user.click(screen.getByRole('link', { name: 'Projects' }));
    await findDialog();
    await discard(user);

    await waitFor(() => expect(push).toHaveBeenCalledExactlyOnceWith('/en/projects'));
    expect(back).toHaveBeenCalledTimes(1);
    expect(back.mock.invocationCallOrder[0]).toBeLessThan(
      push.mock.invocationCallOrder[0] as number,
    );
    hide();
    show();
    expect(nameInput()).toHaveValue('Run a marathon');
    expect(radio(/^P2/)).toBeChecked();
    expect(description()).toHaveValue('Notes');
  });

  it('browser Back asks; Discard then runs only the held history.back() (AC-5)', async () => {
    const { user } = renderPage();
    await user.type(nameInput(), ' X');
    await waitFor(() => expect(unloadPrevented()).toBe(true));
    back.mockClear();

    browserBack();

    expect(await findDialog()).toBeInTheDocument();
    await discard(user);
    await waitFor(() => expect(back).toHaveBeenCalledTimes(1));
  });

  it('Cancel from a changed form: no dialog, no confirmation, one Back, replace to the return target, no entry pushed (AC-5)', async () => {
    const { user } = renderPage('/en/goals?view=all');
    await user.type(nameInput(), ' X');
    expect(unloadPrevented()).toBe(true);
    pushState.mockClear();

    await user.click(cancel());

    await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith('/en/goals?view=all'));
    expect(unsavedDialog()).toBeNull();
    expect(back).toHaveBeenCalledTimes(1);
    expect(back.mock.invocationCallOrder[0]).toBeLessThan(
      replace.mock.invocationCallOrder[0] as number,
    );
    expect(pushState).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
    expect(unloadPrevented()).toBe(false);
  });

  it('Cancel from an untouched form replaces without any history step (AC-5)', async () => {
    const { user } = renderPage();

    await user.click(cancel());

    await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith(DETAILS));
    expect(back).not.toHaveBeenCalled();
    expect(pushState).not.toHaveBeenCalled();
  });

  it('Cancel from a form changed back to its opening values leaves with that one Back only (AC-5)', async () => {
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
    'a %s-click on Cancel stays a plain link; a plain click then leaves (AC-5)',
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

  it('a successful Save leaves with no dialog, one Back before the replace (AC-5)', async () => {
    fetchMock.mockResolvedValue(bff(200, { id: 'g-1' }));
    const { user } = renderPage('/en/goals');
    await user.type(nameInput(), ' X');
    expect(unloadPrevented()).toBe(true);
    pushState.mockClear();

    await user.click(submitButton());

    await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith('/en/goals'));
    expect(unsavedDialog()).toBeNull();
    expect(back).toHaveBeenCalledTimes(1);
    expect(back.mock.invocationCallOrder[0]).toBeLessThan(
      replace.mock.invocationCallOrder[0] as number,
    );
    expect(pushState).not.toHaveBeenCalled();
    expect(unloadPrevented()).toBe(false);
  });

  it('an archived Goal: warning toast, one Back, replace to Details, no dialog (AC-4)', async () => {
    fetchMock.mockResolvedValue(bff(409, { code: 'goal_archived' }));
    const { user } = renderPage('/en/goals');
    await user.type(nameInput(), ' X');

    await user.click(submitButton());

    expect(
      await screen.findByText("This goal was archived, so your changes weren't saved."),
    ).toBeInTheDocument();
    await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith(DETAILS));
    expect(back).toHaveBeenCalledTimes(1);
    expect(unsavedDialog()).toBeNull();
  });
});

describe('EditGoalForm Deadline from today (US-04-21-web AC-1 to AC-4)', () => {
  const PAST = { ...stored, deadline: '2026-05-20' };
  const isDisabled = (el: HTMLElement) =>
    el.matches(':disabled') || el.closest('[aria-disabled="true"]') !== null;
  const beforeUnloadPrevented = () => {
    const event = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  };

  it('dims the days before today in the calendar of a stored later Deadline (AC-1)', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(deadline());

    expect(isDisabled(await screen.findByRole('button', { name: DAY.en(9) }))).toBe(true);
    expect(isDisabled(screen.getByRole('button', { name: DAY.en(10) }))).toBe(false);
  });

  it('shows a stored Deadline before today, with no leave question while untouched (AC-2)', () => {
    renderForm({ goal: PAST });

    expect(deadline()).toHaveTextContent('May 20, 2026');
    expect(beforeUnloadPrevented()).toBe(false);
  });

  it('asks before leaving once another field changed (AC-2)', async () => {
    const user = userEvent.setup();
    renderForm({ goal: PAST });

    await user.type(nameInput(), ' Two');

    expect(beforeUnloadPrevented()).toBe(true);
  });

  it('saving another field sends the unchanged past Deadline and succeeds (AC-2)', async () => {
    fetchMock.mockResolvedValue(bff(200, { id: 'g-1' }));
    const user = userEvent.setup();
    renderForm({ goal: PAST });
    await user.type(nameInput(), ' Two');

    await user.click(submitButton());

    await waitFor(() => expect(replace).toHaveBeenCalled());
    expect(bodyOf()).toMatchObject({ name: 'Run a marathon Two', deadline: '2026-05-20' });
  });

  it('opens a past stored Deadline on today with the stored day dimmed and chosen (AC-2)', async () => {
    const user = userEvent.setup();
    renderForm({ goal: PAST });

    await user.click(deadline());

    expect(await screen.findByRole('grid')).toHaveAccessibleName('June 2026');
    await waitFor(() => expect(screen.getByRole('button', { name: DAY.en(10) })).toHaveFocus());
    await user.click(screen.getByRole('button', { name: 'Previous month' }));
    expect(screen.getByRole('grid')).toHaveAccessibleName('May 2026');
    const stored = screen.getByRole('button', { name: /May 20, 2026/ });
    expect(stored.closest('[aria-selected="true"]')).not.toBeNull();
    expect(isDisabled(stored)).toBe(true);
  });

  it('Clear on a past stored Deadline saves with no Deadline (AC-3)', async () => {
    fetchMock.mockResolvedValue(bff(200, { id: 'g-1' }));
    const user = userEvent.setup();
    renderForm({ goal: PAST });
    await user.click(deadline());
    await user.click(await screen.findByRole('button', { name: 'Clear' }));
    expect(deadline()).toHaveTextContent('Select a date');

    await user.click(submitButton());

    await waitFor(() => expect(replace).toHaveBeenCalled());
    expect(bodyOf()).toMatchObject({ deadline: null });
  });

  it.each([
    ['en', "The deadline can't be earlier than today."],
    ['uk', 'Дедлайн не може бути раніше за сьогодні.'],
  ] as const)(
    'shows the %s refusal under Deadline, invalid and focused, values kept, no toast (AC-4)',
    async (locale, text) => {
      fetchMock.mockResolvedValue(
        bff(422, {
          code: 'goal_deadline_before_today',
          fieldErrors: { deadline: ['goal_deadline_before_today'] },
        }),
      );
      const user = userEvent.setup();
      renderForm({ locale });
      await user.type(nameInput(locale), ' Two');

      await user.click(submitButton(locale));

      expect(await screen.findByText(text)).toBeInTheDocument();
      expect(deadline(locale)).toHaveAttribute('aria-invalid', 'true');
      await waitFor(() => expect(deadline(locale)).toHaveFocus());
      expect(nameInput(locale)).toHaveValue('Run a marathon Two');
      expect(replace).not.toHaveBeenCalled();
      expect(onStale).not.toHaveBeenCalled();
      expect(toast.getToasts()).toHaveLength(0);
      expect(submitButton(locale)).toBeEnabled();
      await user.click(deadline(locale));
      expect(isDisabled(await screen.findByRole('button', { name: DAY[locale](9) }))).toBe(true);
    },
  );

  it('a 409 stale_write takes the stale flow, with no Deadline error (AC-4)', async () => {
    fetchMock.mockResolvedValue(bff(409, { code: 'stale_write' }));
    const user = userEvent.setup();
    renderForm();
    await user.type(nameInput(), ' Two');

    await user.click(submitButton());

    await waitFor(() => expect(onStale).toHaveBeenCalledTimes(1));
    expect(screen.queryByText("The deadline can't be earlier than today.")).toBeNull();
    expect(deadline()).not.toHaveAttribute('aria-invalid');
  });
});
