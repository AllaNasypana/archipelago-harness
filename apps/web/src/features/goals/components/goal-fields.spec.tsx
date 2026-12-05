import { render, screen, within } from '@testing-library/react';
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
}: Props) {
  const form = useForm<FormShape>({ defaultValues: { projectId: '' } });
  const register: typeof form.register = (name, options) => {
    onRegister?.(name);
    return form.register(name, options);
  };
  return (
    <GoalFields
      register={register as never}
      fieldErrors={fieldErrors}
      project={projectProp ?? { kind: 'select', projects, error: fieldErrors.projectId }}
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

const nameInput = () => screen.getByRole('textbox', { name: /^Goal name/ });
const project = () => screen.getByRole('combobox', { name: /^Project/ });
const description = () => screen.getByRole('textbox', { name: /^Description \(optional\)/ });
const deadline = () => screen.getByLabelText(/^Deadline \(optional\)/) as HTMLInputElement;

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

  it('offers a selected placeholder first, then the Projects in the given order by their stored names (AC-1, ADR-018)', () => {
    renderFields();

    expect(project()).toHaveValue('');
    const options = within(project()).getAllByRole('option', { hidden: true });
    expect(options.map((option) => option.textContent)).toEqual([
      'Select a project',
      'Zeta Plan',
      "O'Brien  Career",
    ]);
    expect(options.map((option) => (option as HTMLOptionElement).value)).toEqual([
      '',
      ...PROJECTS.map((item) => item.id),
    ]);
  });

  it('holds only the placeholder when there is no active Project (AC-1, R4)', () => {
    renderFields({ projects: [] });

    expect(within(project()).getAllByRole('option', { hidden: true })).toHaveLength(1);
    expect(project()).toHaveValue('');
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

  it('makes Deadline a native date input that stays inside the card (AC-1, NFR-006)', () => {
    renderFields();

    expect(deadline()).toHaveAttribute('type', 'date');
    expect(deadline()).toHaveClass('min-w-0', 'sm:max-w-56');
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
    expect(container.querySelectorAll('input, select, textarea')).toHaveLength(7);
  });

  it('renders the Ukrainian labels and Progress text (AC-1)', () => {
    renderFields({}, 'uk');

    expect(screen.getByRole('textbox', { name: /^Назва цілі/ })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: /^Проєкт/ })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: /^Пріоритет/ })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /^Опис \(необов'язково\)/ })).toBeInTheDocument();
    expect(screen.getByLabelText(/^Дедлайн \(необов'язково\)/)).toHaveAttribute('type', 'date');
    expect(screen.getByText('Прогрес')).toBeInTheDocument();
    expect(screen.getByText('Нова ціль починається з 0%.')).toBeInTheDocument();
    expect(
      within(screen.getByRole('combobox', { name: /^Проєкт/ })).getByText('Оберіть проєкт'),
    ).toBeInTheDocument();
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
        deadline: 'Enter a complete date.',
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
    expect(screen.getByText('Enter a complete date.')).toBeInTheDocument();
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
    expect(container.querySelectorAll('input, select, textarea')).toHaveLength(6);
  });

  it('registers no projectId control: Name, Priority, Description and Deadline only (AC-1)', () => {
    const { container } = renderFields(edit);

    expect(container.querySelector('[name="projectId"]')).toBeNull();
    expect(container.querySelectorAll('input, select, textarea')).toHaveLength(6);
    expect(nameInput()).toBeRequired();
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    expect(description()).toBeInTheDocument();
    expect(deadline()).toHaveAttribute('type', 'date');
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
      fieldErrors: { name: 'This value is too short.', deadline: 'Enter a complete date.' },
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
