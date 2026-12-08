import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from 'react-hook-form';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { GoalFields } from './goal-fields';

type FormShape = {
  name: string;
  projectId: string;
  priority?: string;
  description: string;
  deadline: string;
};
type Props = {
  fieldErrors?: Partial<Record<keyof FormShape, string>>;
  projects?: { id: string; name: string }[];
  project?:
    | { kind: 'select'; projects: { id: string; name: string }[]; error?: string }
    | { kind: 'text'; name: string };
  showProgress?: boolean;
  descriptionLength?: number;
  isDescriptionOverLimit?: boolean;
  onRegister?: (name: string) => void;
  onProjectChange?: (value: string) => void;
  onDeadlineChange?: (value: string) => void;
};

const PROJECTS = [
  { id: '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f', name: 'Zeta Plan' },
  { id: '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e60', name: "O'Brien  Career" },
];

function Harness({
  fieldErrors = {},
  projects = PROJECTS,
  project: projectProp,
  showProgress = true,
  descriptionLength = 0,
  isDescriptionOverLimit = false,
  onRegister,
  onProjectChange,
  onDeadlineChange,
}: Props) {
  const form = useForm<FormShape>({ defaultValues: { projectId: '' } });
  const select = (extra: { projects: typeof PROJECTS; error?: string }) => ({
    kind: 'select' as const,
    ...extra,
    control: form.control,
    onChange: (value: string, fieldOnChange: (value: string) => void) => {
      onProjectChange?.(value);
      fieldOnChange(value);
    },
  });
  const register: typeof form.register = (name, options) => {
    onRegister?.(name);
    return form.register(name, options);
  };
  return (
    <GoalFields
      register={register as never}
      today="2026-11-28"
      control={form.control}
      onDeadlineChange={(value: string, fieldOnChange: (value: string) => void) => {
        onDeadlineChange?.(value);
        fieldOnChange(value);
      }}
      fieldErrors={fieldErrors}
      project={
        projectProp?.kind === 'text'
          ? projectProp
          : select({
              projects: projectProp?.projects ?? projects,
              error: projectProp?.error ?? fieldErrors.projectId,
            })
      }
      showProgress={showProgress}
      descriptionLength={descriptionLength}
      isDescriptionOverLimit={isDescriptionOverLimit}
    />
  );
}

function renderFields(props: Props = {}, locale: Locale = 'en') {
  return render(
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <Harness {...props} />
    </I18nProvider>,
  );
}

const newUser = () => userEvent.setup({ pointerEventsCheck: 0 });
const nameInput = () => screen.getByRole('textbox', { name: /^Goal name/ });
// Radix hides all but the open list from assistive tech, the trigger too.
const project = () => screen.getByRole('combobox', { name: /^Project/, hidden: true });
const description = () => screen.getByRole('textbox', { name: /^Description \(optional\)/ });
const deadline = () => screen.getByRole('button', { name: /^Deadline \(optional\)/ });

describe('GoalFields (AC-1)', () => {
  it('renders a required Name, a required Project, the Priority group, Description and Deadline, all empty (AC-1)', () => {
    renderFields();

    expect(nameInput()).toBeRequired();
    expect(nameInput()).toHaveValue('');
    expect(nameInput()).toHaveAttribute('placeholder', 'e.g. Launch the portfolio site');
    expect(project()).toBeRequired();
    expect(screen.getByRole('group', { name: /^Priority/ })).toBeInTheDocument();
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    expect(description().tagName).toBe('TEXTAREA');
    expect(description()).not.toBeRequired();
    expect(description()).toHaveAttribute('placeholder', 'What outcome do you want to reach?');
    expect(deadline()).not.toBeRequired();
  });

  it('renders the fields in tab order: Name, Project, Priority, Description, Deadline (AC-1)', () => {
    renderFields();

    const order = [
      nameInput(),
      project(),
      screen.getAllByRole('radio')[0] as HTMLElement,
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

  it('shows a muted placeholder, then lists the Projects in the given order by their stored names, the placeholder is no option (AC-4, AC-6, ADR-018)', async () => {
    renderFields();

    expect(project()).toHaveAttribute('data-placeholder');
    expect(project().textContent).toBe('Select a project');
    await newUser().click(project());
    expect((await screen.findAllByRole('option')).map((option) => option.textContent)).toEqual([
      'Zeta Plan',
      "O'Brien  Career",
    ]);
  });

  it('takes a chosen Project into the form and hands the id to the change handler (AC-4)', async () => {
    const onProjectChange = vi.fn();
    const user = newUser();
    renderFields({ onProjectChange });

    await user.click(project());
    await user.click(await screen.findByRole('option', { name: /^O'Brien\s+Career$/ }));

    expect(onProjectChange).toHaveBeenCalledExactlyOnceWith(PROJECTS[1]?.id);
    await waitFor(() => expect(project().textContent).toBe("O'Brien  Career"));
    expect(project()).not.toHaveAttribute('data-placeholder');
  });

  it('is named by its label and is the one control of the Project field, not a native select (AC-4)', () => {
    const { container } = renderFields();

    expect(project().tagName).toBe('BUTTON');
    expect(project()).toHaveAttribute('id');
    expect(container.querySelector(`label[for="${project().id}"]`)).toHaveTextContent(/^Project/);
  });

  it('offers no Project to choose when there is no active Project (AC-4, R4)', async () => {
    renderFields({ projects: [] });

    expect(project()).toHaveAttribute('data-placeholder');
    await newUser().click(project());

    expect(screen.queryAllByRole('option')).toHaveLength(0);
  });

  it('checks no Priority and counts zero characters (AC-1)', () => {
    renderFields();

    screen.getAllByRole('radio').forEach((radio) => expect(radio).not.toBeChecked());
    expect(screen.getByText('0 / 1000')).toBeInTheDocument();
  });

  it('stacks the Priority cards in one column on a phone (AC-1, NFR-006)', () => {
    renderFields();

    expect(
      screen.getAllByRole('radio')[0]?.closest('fieldset')?.querySelector('.grid'),
    ).toHaveClass('grid-cols-1');
  });

  it('makes Deadline the shared DatePicker button, not a native date input, inside the card (AC-1, NFR-006, D-03-50)', () => {
    const { container } = renderFields();

    expect(deadline().tagName).toBe('BUTTON');
    expect(deadline()).toHaveAttribute('data-date-picker-trigger');
    expect(deadline()).toHaveClass('sm:max-w-56');
    expect(deadline()).toHaveTextContent('Select a date');
    expect(container.querySelector('input[type="date"]')).toBeNull();
  });

  it('shows the chosen day, hands it to the form through onDeadlineChange, and Clear empties it (AC-1, AC-3)', async () => {
    const onDeadlineChange = vi.fn();
    renderFields({ onDeadlineChange });
    const user = newUser();

    await user.click(deadline());
    await user.click(await screen.findByRole('button', { name: /November 30, 2026/ }));

    expect(onDeadlineChange).toHaveBeenCalledExactlyOnceWith('2026-11-30');
    await waitFor(() => expect(deadline()).toHaveTextContent('Nov 30, 2026'));

    await user.click(deadline());
    await user.click(await screen.findByRole('button', { name: 'Clear' }));

    expect(onDeadlineChange).toHaveBeenLastCalledWith('');
    await waitFor(() => expect(deadline()).toHaveTextContent('Select a date'));
  });

  it('shows Progress as a label, 0% text, a hidden bar and a hint, not as a form field (AC-1)', () => {
    const { container } = renderFields();

    expect(screen.getByText('Progress')).toBeInTheDocument();
    expect(screen.getByText('A new goal starts at 0%.')).toBeInTheDocument();
    expect(screen.getAllByText('0%').length).toBeGreaterThan(0);
    const bar = container.querySelector('progress');
    expect(bar).toHaveAttribute('aria-hidden', 'true');
    expect(bar?.parentElement).toHaveClass('w-32');
    expect(screen.queryByLabelText('Progress')).toBeNull();
    expect(screen.queryByRole('progressbar')).toBeNull();
    expect(container.querySelectorAll('input, textarea')).toHaveLength(5);
  });

  it('renders the Ukrainian labels and Progress text (AC-1)', () => {
    renderFields({}, 'uk');

    expect(screen.getByRole('textbox', { name: /^Назва цілі/ })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: /^Проєкт/ })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: /^Пріоритет/ })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /^Опис \(необов'язково\)/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Дедлайн \(необов'язково\)/ })).toHaveTextContent(
      'Оберіть дату',
    );
    expect(screen.getByText('Прогрес')).toBeInTheDocument();
    expect(screen.getByText('Нова ціль починається з 0%.')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: /^Проєкт/ }).textContent).toBe('Оберіть проєкт');
  });
});

describe('GoalFields errors (AC-2)', () => {
  it('shows each error as text under its field and marks that control invalid (AC-2)', () => {
    renderFields({
      fieldErrors: {
        name: 'This value is too short.',
        projectId: 'Choose a project.',
        priority: 'Choose a priority.',
        description: 'This value is too long.',
        deadline: 'Choose a valid date.',
      },
    });

    expect(screen.getByText('This value is too short.')).toBeInTheDocument();
    expect(nameInput()).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Choose a project.')).toBeInTheDocument();
    expect(project()).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Choose a priority.')).toBeInTheDocument();
    screen
      .getAllByRole('radio')
      .forEach((radio) => expect(radio).toHaveAttribute('aria-invalid', 'true'));
    expect(screen.getByText('This value is too long.')).toBeInTheDocument();
    expect(description()).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Choose a valid date.')).toBeInTheDocument();
    expect(deadline()).toHaveAttribute('aria-invalid', 'true');
  });

  it('marks nothing invalid without errors (AC-2)', () => {
    renderFields();

    for (const control of [nameInput(), project(), description(), deadline()]) {
      expect(control).not.toHaveAttribute('aria-invalid');
    }
  });

  it('shows the counter in the destructive colour when over the limit (AC-2)', () => {
    renderFields({ descriptionLength: 1001, isDescriptionOverLimit: true });

    expect(screen.getByText('1001 / 1000')).toHaveClass('text-destructive');
  });
});

describe('GoalFields with the Project as text (AC-1)', () => {
  const text = { kind: 'text', name: 'Health Plan' } as const;
  const edit = { project: text, showProgress: false } as const;

  it('shows the Project name as text with its hint and no select (AC-1)', () => {
    const { container } = renderFields(edit);

    expect(screen.getByRole('group', { name: 'Project' })).toHaveTextContent('Health Plan');
    expect(screen.getByText("A goal's project can't be changed.")).toBeInTheDocument();
    expect(screen.queryByRole('combobox')).toBeNull();
    expect(container.querySelector('select')).toBeNull();
  });

  it('shows no Progress label, hint or bar when showProgress is false (AC-1)', () => {
    const { container } = renderFields(edit);

    expect(screen.queryByText('Progress')).toBeNull();
    expect(screen.queryByText('A new goal starts at 0%.')).toBeNull();
    expect(container.querySelector('progress')).toBeNull();
  });

  it('shows Progress 0% under the text kind when showProgress is true, as a locked Create does (AC-1, D-03-36)', () => {
    const { container } = renderFields({ project: text, showProgress: true });

    expect(screen.getByRole('group', { name: 'Project' })).toHaveTextContent('Health Plan');
    expect(screen.getByText('Progress')).toBeInTheDocument();
    expect(screen.getByText('A new goal starts at 0%.')).toBeInTheDocument();
    expect(screen.getAllByText('0%').length).toBeGreaterThan(0);
    expect(container.querySelector('progress')).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('select')).toBeNull();
    expect(container.querySelectorAll('input, select, textarea')).toHaveLength(5);
  });

  it('registers no projectId control: Name, Priority, Description and Deadline only (AC-1)', () => {
    const { container } = renderFields(edit);

    expect(container.querySelector('[name="projectId"]')).toBeNull();
    expect(container.querySelectorAll('input, select, textarea')).toHaveLength(5);
    expect(nameInput()).toBeRequired();
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    expect(description()).toBeInTheDocument();
    expect(deadline().tagName).toBe('BUTTON');
  });

  it('keeps the order Name, Project text, Priority, Description, Deadline (AC-1)', () => {
    renderFields(edit);

    const order = [
      nameInput(),
      screen.getByText('Health Plan'),
      screen.getAllByRole('radio')[0] as HTMLElement,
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

  it('shows the errors of the four shared fields under them (AC-2)', () => {
    renderFields({
      ...edit,
      fieldErrors: { name: 'This value is too short.', deadline: 'Choose a valid date.' },
    });

    expect(nameInput()).toHaveAttribute('aria-invalid', 'true');
    expect(deadline()).toHaveAttribute('aria-invalid', 'true');
  });

  it('renders the Ukrainian Project text hint (AC-1)', () => {
    renderFields(edit, 'uk');

    expect(screen.getByRole('group', { name: 'Проєкт' })).toHaveTextContent('Health Plan');
    expect(screen.getByText('Проєкт цілі змінити не можна.')).toBeInTheDocument();
  });
});

describe('GoalFields with the Project select (AC-1)', () => {
  it('hides Progress when showProgress is false, whatever the kind (AC-1)', () => {
    const { container } = renderFields({ showProgress: false });

    expect(project()).toBeInTheDocument();
    expect(screen.queryByText('Progress')).toBeNull();
    expect(screen.queryByText('A new goal starts at 0%.')).toBeNull();
    expect(container.querySelector('progress')).toBeNull();
  });

  it('shows the error carried by the select kind under it', () => {
    renderFields({
      project: { kind: 'select', projects: PROJECTS, error: 'Choose a project.' },
    });

    expect(screen.getByText('Choose a project.')).toBeInTheDocument();
    expect(project()).toHaveAttribute('aria-invalid', 'true');
  });
});

describe('GoalFields registration order (AC-1, AC-2)', () => {
  const order = (props: Props) => {
    const names: string[] = [];
    renderFields({ ...props, onRegister: (name) => names.push(name) });
    return [...new Set(names)];
  };

  it('registers Name, projectId, Priority, Description, Deadline for the select, so the first failing field is focused in tab order', () => {
    expect(order({})).toEqual(['name', 'projectId', 'priority', 'description', 'deadline']);
  });

  it('registers no projectId for the text', () => {
    expect(order({ project: { kind: 'text', name: 'Health Plan' }, showProgress: false })).toEqual([
      'name',
      'priority',
      'description',
      'deadline',
    ]);
  });
});

describe('GoalFields Project search (AC-7, P-1, P-2)', () => {
  const projects = (count: number) =>
    Array.from({ length: count }, (_, index) => ({
      id: `0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e${String(index).padStart(2, '0')}`,
      name: `Plan ${index + 1}`,
    }));

  it('shows the search field with 9 Projects, the placeholder not being an option (AC-7)', async () => {
    renderFields({ projects: projects(9) });

    await newUser().click(project());

    expect(
      await screen.findByRole('textbox', { name: 'Search projects\u2026' }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('option')).toHaveLength(9);
  });

  it('names the search dialog by the Project label without its required marker (AC-7)', async () => {
    renderFields({ projects: projects(9) });

    await newUser().click(project());

    expect(await screen.findByRole('dialog', { name: 'Project' })).toBeInTheDocument();
  });

  it('shows no search field with 8 Projects (AC-7)', async () => {
    renderFields({ projects: projects(8) });

    await newUser().click(project());

    expect(await screen.findAllByRole('option')).toHaveLength(8);
    expect(screen.queryByRole('textbox', { name: 'Search projects\u2026' })).toBeNull();
  });

  it('a typed query narrows the Projects and Enter chooses the first match for the form (AC-7, P-6)', async () => {
    const onProjectChange = vi.fn();
    renderFields({ projects: projects(9), onProjectChange });
    const user = newUser();
    await user.click(project());
    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: 'Search projects\u2026' })).toHaveFocus(),
    );

    await user.keyboard('plan 7{Enter}');

    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
    expect(onProjectChange).toHaveBeenCalledExactlyOnceWith('0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e06');
    expect(project().textContent).toBe('Plan 7');
  });

  it('names the search field "Search projects…" in en and "Пошук проєктів…" in uk (AC-7, P-12)', async () => {
    const { unmount } = renderFields({ projects: projects(9) });
    await newUser().click(project());
    const field = await screen.findByRole('textbox', { name: 'Search projects\u2026' });
    expect(field).toHaveAttribute('placeholder', 'Search projects\u2026');
    unmount();

    renderFields({ projects: projects(9) }, 'uk');
    await newUser().click(screen.getByRole('combobox', { hidden: true }));
    const ukField = await screen.findByRole('textbox', { name: 'Пошук проєктів\u2026' });
    expect(ukField).toHaveAttribute('placeholder', 'Пошук проєктів\u2026');
  });
});

describe('GoalFields Deadline from today (US-04-21-web AC-1, AC-5)', () => {
  const isDisabled = (el: HTMLElement) =>
    el.matches(':disabled') || el.closest('[aria-disabled="true"]') !== null;

  it('dims the days before today and does not choose them (AC-1)', async () => {
    const onDeadlineChange = vi.fn();
    renderFields({ onDeadlineChange });
    const user = newUser();

    await user.click(deadline());
    const past = await screen.findByRole('button', { name: /November 27, 2026/ });

    expect(isDisabled(past)).toBe(true);
    await user.click(past);
    expect(onDeadlineChange).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog', { name: 'Choose a date' })).toBeInTheDocument();
  });

  it('chooses today and later days as before (AC-1)', async () => {
    const onDeadlineChange = vi.fn();
    renderFields({ onDeadlineChange });
    const user = newUser();

    await user.click(deadline());
    expect(isDisabled(await screen.findByRole('button', { name: /November 28, 2026/ }))).toBe(
      false,
    );
    await user.click(screen.getByRole('button', { name: /November 28, 2026/ }));

    expect(onDeadlineChange).toHaveBeenCalledExactlyOnceWith('2026-11-28');
  });

  it('keeps the focus off a past day on ArrowLeft and PageUp from today (AC-1)', async () => {
    renderFields();
    const user = newUser();
    await user.click(deadline());
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /November 28, 2026/ })).toHaveFocus(),
    );

    await user.keyboard('{ArrowLeft}{PageUp}');

    const focused = document.activeElement as HTMLElement;
    expect(isDisabled(focused)).toBe(false);
    expect(screen.getByRole('grid')).toHaveAccessibleName('November 2026');
  });

  it('Previous month is disabled in the month of today (AC-1)', async () => {
    renderFields();
    const user = newUser();

    await user.click(deadline());

    const previous = await screen.findByRole('button', { name: 'Previous month' });
    expect(isDisabled(previous)).toBe(true);
  });

  it('keeps the layout classes: field sm:max-w-56, popover bounded, days size-9 (AC-5)', async () => {
    renderFields();
    const user = newUser();

    expect(deadline()).toHaveClass('sm:max-w-56');
    await user.click(deadline());
    const panel = await screen.findByRole('dialog', { name: 'Choose a date' });

    expect(panel.className).toContain('--radix-popper-available-width');
    const days = screen.getAllByRole('button', { name: /November \d+, 2026/ });
    expect(days).toHaveLength(30);
    days.forEach((cell) => expect(cell).toHaveClass('size-9'));
  });
});
