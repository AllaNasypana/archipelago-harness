/* Pieces the EPIC-02 mockup pages share: sample data, badges and the Create/Edit form. */
(() => {
  const { ui } = window.Mockup;

  // Illustrative data only (design README: sample names and IDs are not requirements).
  const PROJECTS = [
    {
      id: 'b3f1',
      name: 'Build a portfolio',
      priority: 'P1',
      status: 'active',
      description: [
        'Develop and showcase my work, skills, and case studies.',
        'Розвивати й показувати свої роботи, навички та кейси.',
      ],
    },
    { id: 'c8a2', name: 'Health & Wellbeing', priority: 'P1', status: 'active' },
    { id: 'd41e', name: 'Learning', priority: 'P2', status: 'active' },
    { id: 'e907', name: 'Personal Growth', priority: 'P3', status: 'archived' },
  ];

  const HINTS = {
    P1: ['High focus', 'Високий фокус'],
    P2: ['Medium focus', 'Середній фокус'],
    P3: ['Lower focus', 'Нижчий фокус'],
  };
  const PRIORITY_BADGE = { P1: 'badge-accent', P2: 'badge-warning', P3: 'badge-neutral' };

  const priorityBadge = (priority) =>
    `<span class="badge ${PRIORITY_BADGE[priority]}">${priority}</span>`;
  const archivedBadge = (t) =>
    `<span class="badge badge-neutral">${t('Archived', 'Архівний')}</span>`;

  /**
   * The form of Create and Edit (features/projects: CreateProjectForm + ProjectFields).
   * values: { name, priority, description }; errors: { name, priority, description };
   * submit: { label, loadingLabel }; cancelHref; loading.
   */
  function form({ t, values = {}, errors = {}, submit, cancelHref, loading = false }) {
    const description = values.description ?? '';
    const length = description.trim().length;
    const invalid = (key) => (errors[key] ? 'aria-invalid="true"' : '');

    const card = (priority) => `
      <label for="priority-${priority}" class="group flex cursor-pointer items-start gap-3 rounded-md border border-input bg-card p-3 transition-colors hover:not-has-checked:bg-muted has-checked:border-primary has-checked:bg-primary-soft has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-2 has-aria-invalid:border-destructive">
        <input id="priority-${priority}" type="radio" name="priority" value="${priority}" ${
          values.priority === priority ? 'checked' : ''
        } ${invalid('priority')} class="mt-0.5 accent-primary outline-hidden" />
        <span class="flex flex-col">
          <span class="text-sm font-medium text-foreground">${priority}</span>
          <span class="text-xs text-muted-foreground group-hover:text-foreground group-has-checked:text-foreground">${t(...HINTS[priority])}</span>
        </span>
      </label>`;

    return `
    <form novalidate onsubmit="return false" class="flex flex-col gap-6">
      ${ui.field({
        id: 'name',
        label: t('Project name', 'Назва проєкту'),
        required: true,
        error: errors.name,
        control: `<input id="name" required ${invalid('name')} value="${ui.escape(values.name ?? '')}" placeholder="${t('e.g. Build a portfolio', 'напр., Створити портфоліо')}" autocomplete="off" class="${ui.input}" />`,
      })}
      <fieldset class="flex flex-col gap-1.5">
        <legend class="mb-1.5 text-sm font-medium">${t('Priority', 'Пріоритет')}<span aria-hidden="true" class="text-primary"> *</span></legend>
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">${['P1', 'P2', 'P3'].map(card).join('')}</div>
        ${errors.priority ? `<p class="text-sm text-destructive">${errors.priority}</p>` : ''}
      </fieldset>
      <div class="flex flex-col gap-1.5">
        ${ui.field({
          id: 'description',
          label: t('Description (optional)', "Опис (необов'язково)"),
          error: errors.description,
          control: `<textarea id="description" ${invalid('description')} placeholder="${t('What is this project about?', 'Про що цей проєкт?')}" class="${ui.textarea}">${ui.escape(description)}</textarea>`,
        })}
        <p class="numeric text-right text-xs ${
          length > 1000 ? 'text-destructive' : 'text-muted-foreground'
        }">${length} / 1000</p>
      </div>
      <div class="flex flex-col-reverse gap-3 border-t border-border pt-6 sm:flex-row sm:justify-end">
        <a href="${cancelHref}" class="${ui.button('outline')}">${t('Cancel', 'Скасувати')}</a>
        <button type="submit" ${loading ? 'disabled aria-busy="true"' : ''} class="${ui.button()}">
          ${loading ? ui.spinner() : ''}${loading ? submit.loadingLabel : submit.label}${
            loading ? '' : ui.icon(submit.icon ?? 'arrow-right')
          }
        </button>
      </div>
    </form>`;
  }

  /** Error texts as in apps/web messages (errors.*). */
  const errorText = (t) => ({
    tooShort: t('This value is too short.', 'Значення закоротке.'),
    tooLong: t('This value is too long.', 'Значення задовге.'),
    priority: t('Choose a priority.', 'Оберіть пріоритет.'),
    taken: t(
      'A project with this name already exists. Archived projects count too.',
      'Проєкт із такою назвою вже існує. Архівні проєкти теж враховуються.',
    ),
    unexpected: t(
      'Something went wrong. Please try again.',
      'Щось пішло не так. Спробуйте ще раз.',
    ),
  });

  window.Projects = { PROJECTS, HINTS, priorityBadge, archivedBadge, form, errorText };
})();
