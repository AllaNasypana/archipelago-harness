/*
 * Pieces the EPIC-03 mockup pages share: sample data, formatting, badges, the progress bar,
 * the Goals table rows and the Create/Edit form. Loaded after ../epic-02-projects/projects.js.
 */
(() => {
  const { ui } = window.Mockup;
  const { PROJECTS, HINTS, priorityBadge } = window.Projects;

  // "Today" of the sample data: 2026-11-28. Overdue comes from the api (ADR-014), never from the web.
  // Illustrative data only (design README: sample names, dates and IDs are not requirements).
  const GOALS = [
    {
      id: 'g101',
      name: 'Launch the portfolio site',
      projectId: 'b3f1',
      priority: 'P1',
      status: 'active',
      archived: false,
      progress: 100,
      deadline: '2026-12-15',
      description: [
        'Build and publish the first public version of my portfolio.',
        'Зібрати й опублікувати першу публічну версію свого портфоліо.',
      ],
    },
    {
      id: 'g102',
      name: 'Run a 10 km race',
      projectId: 'c8a2',
      priority: 'P1',
      status: 'active',
      archived: false,
      progress: 40,
      deadline: '2026-11-23',
      overdue: true,
    },
    {
      id: 'g103',
      name: 'Write three case studies',
      projectId: 'b3f1',
      priority: 'P1',
      status: 'completed',
      archived: false,
      progress: 100,
      deadline: '2026-10-30',
    },
    {
      id: 'g104',
      name: 'Finish the TypeScript course',
      projectId: 'd41e',
      priority: 'P2',
      status: 'active',
      archived: false,
      progress: 72,
      deadline: null,
    },
    {
      id: 'g105',
      name: 'Read 12 books',
      projectId: 'd41e',
      priority: 'P3',
      status: 'active',
      archived: false,
      progress: 25,
      deadline: '2026-12-31',
    },
    // Its Project is archived; the Goal's own archive flag is unchanged (EPIC-03 §2.4).
    {
      id: 'g106',
      name: 'Keep a daily journal',
      projectId: 'e907',
      priority: 'P3',
      status: 'active',
      archived: false,
      progress: 10,
      deadline: null,
    },
    {
      id: 'g107',
      name: 'Redesign the old blog',
      projectId: 'b3f1',
      priority: 'P2',
      status: 'completed',
      archived: true,
      progress: 100,
      deadline: '2026-09-01',
    },
    {
      id: 'g108',
      name: 'Learn to meditate',
      projectId: 'e907',
      priority: 'P3',
      status: 'active',
      archived: true,
      progress: 30,
      deadline: null,
    },
  ];

  const projectOf = (goal) => PROJECTS.find((p) => p.id === goal.projectId);
  const RANK = { P1: 1, P2: 2, P3: 3 };
  /** Default order: Priority P1 → P3, then Name A–Z (GOAL-AC-13, ADR-018). */
  const sorted = (goals) =>
    [...goals].sort((a, b) => RANK[a.priority] - RANK[b.priority] || a.name.localeCompare(b.name));

  // --- ADR-020: the route locale maps to a fixed tag; named styles only ----------
  /** Today as the server gives it (the timezone of the current week), in the sample data of EPIC-04. */
  const TODAY = '2026-11-28';
  const TAG = { en: 'en-US', uk: 'uk-UA' };
  /** A calendar date (ADR-006), style `medium`: "Nov 23, 2026" / "23 лист. 2026 р.". */
  const formatDate = (lang, isoDate) =>
    new Intl.DateTimeFormat(TAG[lang], { dateStyle: 'medium', timeZone: 'UTC' }).format(
      new Date(`${isoDate}T00:00:00Z`),
    );
  /** A percentage: "72%" in both locales. */
  const formatPercent = (lang, value) =>
    new Intl.NumberFormat(TAG[lang], { style: 'percent' }).format(value / 100);
  /** A plural message: `forms` has the CLDR categories of the locale; `{count}` is filled in. */
  const formatPlural = (lang, count, forms) =>
    forms[lang][new Intl.PluralRules(TAG[lang]).select(count)].replace(
      '{count}',
      new Intl.NumberFormat(TAG[lang]).format(count),
    );
  const GOALS_COUNT = {
    en: { one: '{count} goal', other: '{count} goals' },
    uk: {
      one: '{count} ціль',
      few: '{count} цілі',
      many: '{count} цілей',
      other: '{count} цілі',
    },
  };

  // --- badges -------------------------------------------------------------------------------
  const statusBadge = (t, status) =>
    status === 'completed'
      ? `<span class="badge badge-info">${ui.icon('check', 'size-3')}${t('Completed', 'Виконана')}</span>`
      : `<span class="badge badge-success">${t('Active', 'Активна')}</span>`;
  const statusText = (t, status) =>
    status === 'completed' ? t('Completed', 'Виконана') : t('Active', 'Активна');
  const archivedBadge = (t) =>
    `<span class="badge badge-neutral">${t('Archived', 'Архівна')}</span>`;
  const projectArchivedBadge = (t) =>
    `<span class="badge badge-neutral">${t('Archived', 'Архівний')}</span>`;
  const overdueBadge = (t) =>
    `<span class="badge badge-warning">${ui.icon('clock', 'size-3')}${t('Overdue', 'Прострочено')}</span>`;

  /** Progress: a decorative bar and the value as text. */
  const progress = (lang, value, bar = 'w-16') => `
    <span class="flex items-center gap-2">
      <span aria-hidden="true" class="block h-1.5 ${bar} shrink-0 overflow-hidden rounded-full bg-pressed"><span class="block h-full rounded-full bg-primary" style="width: ${value}%"></span></span>
      <span class="numeric">${formatPercent(lang, value)}</span>
    </span>`;

  /** A Goal can be edited when neither it nor its Project is archived (EPIC-03 §2.3, §2.4). */
  const isEditable = (goal) => !goal.archived && projectOf(goal).status === 'active';

  const detailsState = (goal) => {
    const parentArchived = projectOf(goal).status === 'archived';
    if (goal.archived) return parentArchived ? 'both-archived' : 'archived';
    if (parentArchived) return 'project-archived';
    if (goal.status === 'completed') return 'completed';
    if (goal.overdue) return 'overdue';
    return goal.progress === 100 ? 'active-100' : 'active';
  };

  /**
   * The Goals table (Goals List; `inProject`: the Goals section of Project Details).
   * Columns appear as the content column gets wider; what is hidden is the muted line under the
   * Name. The widths count the sidebar: the content is 480 px wide at a 768 px viewport.
   *   below sm: Name, Priority, Actions        from lg: + Status, and the bar next to the value
   *   from sm:  + Progress (the value)         from xl: + Project
   */
  function table({ t, lang, query, goals, showArchivedBadge, inProject = false, busy = false }) {
    const th = (label, cls) => `<th scope="col" class="py-2.5 font-medium ${cls}">${label}</th>`;
    const row = (goal) => {
      const project = projectOf(goal);
      const href = `09-goal-details.html${query({ state: detailsState(goal) })}`;
      const parentArchived = project.status === 'archived';
      return `
      <tr class="group border-b border-border last:border-0 hover:bg-muted">
        <td class="px-4 py-3">
          <span class="flex flex-wrap items-center gap-x-2 gap-y-1">
            <a href="${href}" class="link wrap-anywhere font-medium">${ui.escape(goal.name)}</a>
            ${showArchivedBadge && goal.archived ? archivedBadge(t) : ''}
          </span>
          <p class="mt-0.5 text-xs text-muted-foreground group-hover:text-foreground ${inProject ? 'lg:hidden' : 'xl:hidden'}">
            ${
              inProject
                ? ''
                : `<span class="xl:hidden">${ui.escape(project.name)}${parentArchived ? ` (${t('archived', 'архівний')})` : ''}</span><span class="lg:hidden"> · </span>`
            }<span class="lg:hidden">${statusText(t, goal.status)}</span><span class="numeric sm:hidden"> · ${formatPercent(lang, goal.progress)}</span>
          </p>
        </td>
        ${
          inProject
            ? ''
            : `<td class="hidden px-4 py-3 xl:table-cell"><span class="flex flex-wrap items-center gap-x-2 gap-y-1"><span class="wrap-anywhere">${ui.escape(project.name)}</span>${parentArchived ? projectArchivedBadge(t) : ''}</span></td>`
        }
        <td class="px-2 py-3 sm:px-4">${priorityBadge(goal.priority)}</td>
        <td class="hidden px-4 py-3 lg:table-cell">${statusBadge(t, goal.status)}</td>
        <td class="hidden px-4 py-3 sm:table-cell">${progress(lang, goal.progress, 'hidden w-16 lg:block')}</td>
        ${
          inProject
            ? ''
            : `<td class="px-2 py-1.5">
                <span class="flex justify-end gap-1">
                  <a href="${href}" aria-label="${t('View', 'Переглянути')} ${ui.escape(goal.name)}" class="${ui.button('ghost', 'icon', 'hidden text-muted-foreground sm:inline-flex')}">${ui.icon('eye')}</a>
                  ${
                    isEditable(goal)
                      ? `<a href="13-edit-goal.html${query({ state: goal.status === 'completed' ? 'completed' : 'default' })}" aria-label="${t('Edit', 'Редагувати')} ${ui.escape(goal.name)}" class="${ui.button('ghost', 'icon', 'text-muted-foreground')}">${ui.icon('pencil')}</a>`
                      : ''
                  }
                </span>
              </td>`
        }
      </tr>`;
    };
    const skeletonRow = (width) => `
      <tr class="border-b border-border last:border-0">
        <td class="px-4 py-4">${ui.skeleton(`h-4 ${width}`)}${ui.skeleton('mt-2 h-3 w-24 xl:hidden')}</td>
        <td class="hidden px-4 py-4 xl:table-cell">${ui.skeleton('h-4 w-28')}</td>
        <td class="px-2 py-4 sm:px-4">${ui.skeleton('h-5 w-9 rounded-full')}</td>
        <td class="hidden px-4 py-4 lg:table-cell">${ui.skeleton('h-5 w-16 rounded-full')}</td>
        <td class="hidden px-4 py-4 sm:table-cell">${ui.skeleton('h-4 w-24')}</td>
        <td class="px-4 py-4">${ui.skeleton('ml-auto h-4 w-14')}</td>
      </tr>`;

    return `
      <table class="w-full text-sm" ${busy ? 'aria-busy="true"' : ''}>
        <thead>
          <tr class="border-b border-border bg-muted text-left text-xs text-muted-foreground">
            ${th(t('Name', 'Назва'), 'px-4')}
            ${inProject ? '' : th(t('Project', 'Проєкт'), 'hidden w-48 px-4 xl:table-cell')}
            ${th(t('Priority', 'Пріоритет'), 'w-20 px-2 sm:w-24 sm:px-4')}
            ${th(t('Status', 'Статус'), 'hidden w-32 px-4 lg:table-cell')}
            ${th(t('Progress', 'Прогрес'), 'hidden w-24 px-4 sm:table-cell lg:w-36')}
            ${inProject ? '' : th(t('Actions', 'Дії'), 'w-14 px-2 text-right sm:w-24 sm:px-4')}
          </tr>
        </thead>
        <tbody>${
          busy
            ? ['w-3/4 sm:w-48', 'w-full sm:w-64', 'w-1/2 sm:w-40'].map(skeletonRow).join('')
            : sorted(goals).map(row).join('')
        }</tbody>
      </table>`;
  }

  /** The shared Select (D-03-46), drawn as a native select with the field surface. `options`: [value, label][]; `value` selects one. */
  const select = ({ id, options, value = '', placeholder, invalid = false, cls = '' }) => `
    <span class="relative block ${cls}">
      <select id="${id}" ${invalid ? 'aria-invalid="true"' : ''} class="${ui.input} cursor-pointer appearance-none pr-9 ${value === '' && placeholder ? 'text-muted-foreground' : ''}">
        ${placeholder ? `<option value="" ${value === '' ? 'selected' : ''} disabled hidden>${placeholder}</option>` : ''}
        ${options
          .map(
            ([option, label]) =>
              `<option value="${option}" ${option === value ? 'selected' : ''} class="text-foreground">${ui.escape(label)}</option>`,
          )
          .join('')}
      </select>
      ${ui.icon('chevron-down', 'pointer-events-none absolute right-3 top-3 size-4 text-muted-foreground')}
    </span>`;

  /**
   * The form of Create Goal and Edit Goal.
   * values: { name, projectId, priority, description, deadline }; errors: the same keys;
   * mode 'create': Project is a select, or text when `projectLocked` (D-03-36), and the read-only
   * 0% Progress is shown (GF-01 step 3);
   * mode 'edit': Project is shown and cannot be changed, and there is no Progress (GOAL-AC-21).
   */
  function form({
    t,
    lang,
    mode,
    values = {},
    errors = {},
    projects,
    projectLocked,
    submit,
    cancelHref,
    loading,
    deadlineOpen = false,
  }) {
    const description = values.description ?? '';
    const length = description.trim().length;
    const invalid = (key) => (errors[key] ? 'aria-invalid="true"' : '');

    const priorityCard = (priority) => `
      <label for="priority-${priority}" class="group flex cursor-pointer items-start gap-3 rounded-md border border-input bg-card p-3 transition-colors hover:not-has-checked:bg-muted has-checked:border-primary has-checked:bg-primary-soft has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-1 has-aria-invalid:border-destructive">
        <input id="priority-${priority}" type="radio" name="priority" value="${priority}" ${
          values.priority === priority ? 'checked' : ''
        } ${invalid('priority')} class="mt-0.5 accent-primary outline-hidden" />
        <span class="flex flex-col">
          <span class="text-sm font-medium text-foreground">${priority}</span>
          <span class="text-xs text-muted-foreground group-hover:text-foreground group-has-checked:text-foreground">${t(...HINTS[priority])}</span>
        </span>
      </label>`;

    const projectField =
      mode === 'create' && !projectLocked
        ? ui.field({
            id: 'project',
            label: t('Project', 'Проєкт'),
            required: true,
            error: errors.projectId,
            control: select({
              id: 'project',
              value: values.projectId ?? '',
              placeholder: t('Select a project', 'Оберіть проєкт'),
              invalid: Boolean(errors.projectId),
              options: (projects ?? PROJECTS.filter((p) => p.status === 'active')).map((p) => [
                p.id,
                p.name,
              ]),
            }),
          })
        : `<div class="flex flex-col gap-1.5">
            <p id="project-label" class="text-sm font-medium text-foreground">${t('Project', 'Проєкт')}</p>
            <p aria-labelledby="project-label" class="flex min-h-10 items-center gap-2 rounded-md bg-muted px-3 py-2 text-sm">${ui.icon('layers', 'size-4 text-muted-foreground')}<span class="wrap-anywhere">${ui.escape(PROJECTS.find((p) => p.id === values.projectId).name)}</span></p>
            <p class="text-xs text-muted-foreground">${t("A goal's project can't be changed.", 'Проєкт цілі змінити не можна.')}</p>
          </div>`;

    return `
    <form novalidate onsubmit="return false" class="flex flex-col gap-6">
      ${ui.field({
        id: 'name',
        label: t('Goal name', 'Назва цілі'),
        required: true,
        error: errors.name,
        control: `<input id="name" required ${invalid('name')} value="${ui.escape(values.name ?? '')}" placeholder="${t('e.g. Launch the portfolio site', 'напр., Запустити сайт-портфоліо')}" autocomplete="off" class="${ui.input}" />`,
      })}
      ${projectField}
      <fieldset class="flex flex-col gap-1.5">
        <legend class="mb-1.5 text-sm font-medium">${t('Priority', 'Пріоритет')}<span aria-hidden="true" class="text-primary"> *</span></legend>
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">${['P1', 'P2', 'P3'].map(priorityCard).join('')}</div>
        ${errors.priority ? `<p class="text-sm text-destructive">${errors.priority}</p>` : ''}
      </fieldset>
      <div class="flex flex-col gap-1.5">
        ${ui.field({
          id: 'description',
          label: t('Description (optional)', "Опис (необов'язково)"),
          error: errors.description,
          control: `<textarea id="description" ${invalid('description')} placeholder="${t('What outcome do you want to reach?', 'Якого результату ви хочете досягти?')}" class="${ui.textarea}">${ui.escape(description)}</textarea>`,
        })}
        <p class="numeric text-right text-xs ${
          length > 1000 ? 'text-destructive' : 'text-muted-foreground'
        }">${length} / 1000</p>
      </div>
      ${ui.field({
        id: 'deadline',
        label: t('Deadline (optional)', "Дедлайн (необов'язково)"),
        error: errors.deadline,
        control: ui.datePicker({
          id: 'deadline',
          lang,
          value: values.deadline ?? '',
          today: TODAY,
          invalid: Boolean(errors.deadline),
          open: deadlineOpen,
          clearable: true,
          jump: true,
          cls: 'sm:max-w-56',
        }),
      })}
      ${
        mode === 'create'
          ? `<div class="flex flex-col gap-1.5">
              <p class="text-sm font-medium text-foreground">${t('Progress', 'Прогрес')}</p>
              <div class="text-sm">${progress(lang, 0, 'w-32')}</div>
              <p class="text-xs text-muted-foreground">${t(`A new goal starts at ${formatPercent(lang, 0)}.`, `Нова ціль починається з ${formatPercent(lang, 0)}.`)}</p>
            </div>`
          : ''
      }
      <div class="flex flex-col gap-3 sm:flex-row sm:justify-end">
        <a href="${cancelHref}" class="${ui.button('outline')}">${t('Cancel', 'Скасувати')}</a>
        <button type="submit" ${loading ? 'disabled aria-busy="true"' : ''} class="${ui.button()}">
          ${loading ? ui.spinner() : ''}${loading ? submit.loadingLabel : submit.label}${ui.icon(submit.icon)}
        </button>
      </div>
    </form>`;
  }

  /** Error texts: `errors.*` of apps/web messages, plus the two new ones of this epic. */
  const errorText = (t) => ({
    tooShort: t('This value is too short.', 'Значення закоротке.'),
    tooLong: t('This value is too long.', 'Значення задовге.'),
    priority: t('Choose a priority.', 'Оберіть пріоритет.'),
    project: t('Choose a project.', 'Оберіть проєкт.'),
    projectArchived: t(
      'This project was archived. Choose another project.',
      'Цей проєкт заархівували. Оберіть інший проєкт.',
    ),
    taken: t(
      'A goal with this name already exists in this project. Archived goals count too.',
      'Ціль із такою назвою вже існує в цьому проєкті. Архівні цілі теж враховуються.',
    ),
    unexpected: t(
      'Something went wrong. Please try again.',
      'Щось пішло не так. Спробуйте ще раз.',
    ),
  });

  /** The <head> scripts are the same on every page; the page column and the notes too. */
  const NOTES = {
    contributions:
      'Approved 2026-11-28 (the question of D-02-01, option b): Goal Details already has the Progress section (the value only) and an empty Contributions section; EPIC-04 fills Contributions and adds Add Contribution, EPIC-05 adds Update Progress and the Progress History. No tabs and no Activity feed (§6.1 correction 8, A7).',
    formats:
      'Dates, percentages and counts follow ADR-020: en-US "Nov 23, 2026"; uk-UA "23 лист. 2026 р."; "72%" in both; plural forms one / other in en and one / few / many / other in uk.',
  };

  // --- Load More (D-03-39, ADR-013): the block under a paged table ---------------------------
  const LOAD_MORE_STATES = ['more', 'loading-more', 'more-error'];
  const LOAD_MORE_NOTES = {
    more: 'Owner decision D-03-39 (2026-12-05): the list shows its first 50 rows, then Load More adds the next 50 (ADR-013). No page numbers, no "N of M" count, no loading on scroll, no virtualization. The control is an outline button centered under the table; it is absent when no rows remain. The cursor is not in the URL: a filter change, a refresh or a shared link starts from the first 50. The sample shows a few rows only. Settled (D-03-44): the label "Load more" / "Завантажити ще"; after a page loads the focus stays on the control while it remains; when the control goes away after the last page, the focus moves to the name link of the first new row. No "N more loaded" announcement.',
    'loading-more':
      'The rows already shown stay and stay usable; only the control is pending (aria-disabled, spinner, the label kept and the focus kept: pattern 9a Button isLoading with keepFocus, D-03-44), and a polite status announces the loading.',
    'more-error':
      'The rows already shown stay. The failure is one line under the table (role="alert") and the control becomes Try again, which repeats the same request; nothing is retried automatically (ADR-016). An ended session leaves through Session Expired, not through this state. Settled (D-03-44): "Couldn\'t load more goals." / "Не вдалося завантажити більше цілей."; the Projects List uses its own noun.',
  };
  /** The block under the table; `kind` is the plural noun of the failure line, [en, uk]. */
  const loadMore = ({ t, state, kind }) => {
    if (!LOAD_MORE_STATES.includes(state)) return '';
    const pending = state === 'loading-more';
    const failed = state === 'more-error';
    const label = failed
      ? `${ui.icon('refresh-cw')}${t('Try again', 'Спробувати ще раз')}`
      : pending
        ? `${ui.spinner()}${t('Load more', 'Завантажити ще')}`
        : t('Load more', 'Завантажити ще');
    return `
      <div class="flex flex-col items-center gap-2">
        ${failed ? `<p role="alert" class="text-center text-sm text-destructive">${t(`Couldn't load more ${kind[0]}.`, `Не вдалося завантажити більше ${kind[1]}.`)}</p>` : ''}
        <button type="button" ${pending ? 'aria-disabled="true"' : ''} class="${ui.button('outline', 'default', 'w-full sm:w-auto')}">${label}</button>
        ${pending ? `<p role="status" class="sr-only">${t('Loading…', 'Завантаження…')}</p>` : ''}
      </div>`;
  };

  window.Goals = {
    GOALS,
    GOALS_COUNT,
    NOTES,
    projectOf,
    sorted,
    formatDate,
    formatPercent,
    formatPlural,
    statusBadge,
    archivedBadge,
    projectArchivedBadge,
    overdueBadge,
    progress,
    isEditable,
    detailsState,
    table,
    select,
    form,
    errorText,
    loadMore,
    LOAD_MORE_NOTES,
  };
})();
