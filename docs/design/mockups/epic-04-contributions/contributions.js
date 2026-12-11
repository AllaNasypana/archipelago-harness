/*
 * Pieces the EPIC-04 mockup pages share: sample data, duration and range formatting, the
 * Contributions table, the list page and the Add / Edit / Delete dialogs.
 * Loaded after ../epic-02-projects/projects.js and ../epic-03-goals/goals.js.
 */
(() => {
  const { ui } = window.Mockup;
  const { PROJECTS } = window.Projects;
  const { GOALS, projectOf, formatDate, select } = window.Goals;

  // "Today" of the sample data: Saturday 2026-11-28, so the current week is Mon Nov 23 – Sun Nov 29.
  // The week of Nov 9 – 15 is finalized (EPIC-08 delivers Finalize; until then no week is).
  // Illustrative data only (design README: sample names, dates and IDs are not requirements).
  const TODAY = '2026-11-28';
  const FINALIZED_WEEKS = ['2026-11-09'];
  const CONTRIBUTIONS = [
    {
      id: 'c01',
      date: '2026-11-28',
      goalId: 'g101',
      minutes: 150,
      note: ['Hero section and navigation.', 'Головний блок і навігація.'],
    },
    {
      id: 'c02',
      date: '2026-11-27',
      goalId: 'g104',
      minutes: 75,
      note: ['Generics chapter.', 'Розділ про дженерики.'],
    },
    { id: 'c03', date: '2026-11-27', goalId: 'g102', minutes: 45 },
    // Its Goal is Completed: the entry can still be edited and deleted (BRD BR-014, D24).
    {
      id: 'c04',
      date: '2026-11-25',
      goalId: 'g103',
      minutes: 180,
      note: ['Second case study, first draft.', 'Другий кейс, перша чернетка.'],
    },
    {
      id: 'c05',
      date: '2026-11-24',
      goalId: 'g101',
      minutes: 60,
      note: [
        'Compared three hosting options and wrote down what each one costs per month.',
        'Порівняла три варіанти хостингу й записала, скільки кожен коштує на місяць.',
      ],
    },
    { id: 'c06', date: '2026-11-23', goalId: 'g105', minutes: 30 },
    // The previous week: open.
    { id: 'c07', date: '2026-11-20', goalId: 'g101', minutes: 120 },
    // Goal archived; Project archived; both archived (EPIC-04 §3 → Restoring archived entities).
    {
      id: 'c08',
      date: '2026-11-18',
      goalId: 'g107',
      minutes: 90,
      note: ['Moved the old posts.', 'Перенесла старі дописи.'],
    },
    { id: 'c09', date: '2026-11-17', goalId: 'g106', minutes: 20 },
    { id: 'c10', date: '2026-11-16', goalId: 'g108', minutes: 25 },
    // A finalized week: read-only (CF-08).
    {
      id: 'c11',
      date: '2026-11-12',
      goalId: 'g101',
      minutes: 240,
      note: ['Layout of the case study pages.', 'Макет сторінок кейсів.'],
    },
    { id: 'c12', date: '2026-11-10', goalId: 'g104', minutes: 60 },
  ];

  const goalOf = (contribution) => GOALS.find((g) => g.id === contribution.goalId);

  // --- dates and durations (ADR-006, ADR-020) -------------------------------------------------
  const TAG = { en: 'en-US', uk: 'uk-UA' };
  const utc = (isoDate) => new Date(`${isoDate}T00:00:00Z`);
  const iso = (date) => date.toISOString().slice(0, 10);
  /** The Monday and the Sunday of the week of a calendar date. */
  const weekOf = (isoDate) => {
    const monday = utc(isoDate);
    monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
    const sunday = new Date(monday);
    sunday.setUTCDate(sunday.getUTCDate() + 6);
    return [iso(monday), iso(sunday)];
  };
  const isFinalized = (isoDate) => FINALIZED_WEEKS.includes(weekOf(isoDate)[0]);
  /** A range of calendar dates, style `medium`: "Nov 23 – 29, 2026" / "23–29 лист. 2026 р.". */
  const formatRange = (lang, from, to) =>
    new Intl.DateTimeFormat(TAG[lang], { dateStyle: 'medium', timeZone: 'UTC' }).formatRange(
      utc(from),
      utc(to),
    );
  /** A duration is a message with two numbers (ADR-020): "2 h 30 min", "45 min", "3 h". */
  const formatDuration = (t, minutes) => {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return [
      hours ? t(`${hours} h`, `${hours} год`) : '',
      rest || !hours ? t(`${rest} min`, `${rest} хв`) : '',
    ]
      .filter(Boolean)
      .join(' ');
  };
  const total = (rows) => rows.reduce((sum, row) => sum + row.minutes, 0);

  /** Why a row has no Edit and Delete: a finalized week wins over an archived Goal or Project. */
  const restriction = (contribution) => {
    if (isFinalized(contribution.date)) return 'finalized';
    const goal = goalOf(contribution);
    const parentArchived = projectOf(goal).status === 'archived';
    if (goal.archived && parentArchived) return 'both-archived';
    if (parentArchived) return 'project-archived';
    return goal.archived ? 'goal-archived' : null;
  };

  const lockedBadge = (label) =>
    `<span class="badge badge-neutral whitespace-nowrap">${ui.icon('lock', 'size-3')}${label}</span>`;

  /**
   * The Contributions table. Columns appear as the content column gets wider; what is hidden is
   * a muted line under the Goal.
   *   below sm: Goal (the row header, with the date and the duration above the name), Actions
   *   from sm:  + Date, Duration        from lg: + Project        from xl: + Note
   * `restoring`: the id of the row whose Restore is running.
   */
  function table({ t, lang, query, rows, busy = false, restoring = '' }) {
    const th = (label, cls) => `<th scope="col" class="${cls}">${label}</th>`;
    const restore = (contribution, label) =>
      `<button type="button" ${contribution.id === restoring ? 'aria-disabled="true" aria-busy="true"' : ''} class="${ui.button('outline', 'sm', 'px-3 whitespace-nowrap')}">${contribution.id === restoring ? ui.spinner() : ui.icon('archive-restore')}${label}</button>`;
    const state = (contribution) =>
      ({
        finalized: lockedBadge(t('Finalized', 'Фіналізовано')),
        'goal-archived':
          lockedBadge(t('Goal archived', 'Ціль в архіві')) +
          restore(contribution, t('Restore Goal', 'Відновити ціль')),
        'project-archived':
          lockedBadge(t('Project archived', 'Проєкт в архіві')) +
          restore(contribution, t('Restore Project', 'Відновити проєкт')),
        'both-archived':
          lockedBadge(t('Goal and project archived', 'Ціль і проєкт в архіві')) +
          restore(contribution, t('Restore Project', 'Відновити проєкт')),
      })[restriction(contribution)] ?? '';

    const row = (contribution) => {
      const goal = goalOf(contribution);
      const project = projectOf(goal);
      const date = formatDate(lang, contribution.date);
      const duration = formatDuration(t, contribution.minutes);
      const note = contribution.note ? ui.escape(t(...contribution.note)) : '';
      const name = `${duration}, ${date}, ${ui.escape(goal.name)}`;
      const tags = state(contribution);
      return `
      <tr class="group data-table-row align-top">
        <td class="numeric hidden px-4 py-3 whitespace-nowrap sm:table-cell">${date}</td>
        <th scope="row" class="px-4 py-3 text-left font-normal">
          <p class="numeric mb-0.5 text-xs text-muted-foreground group-hover:text-foreground sm:hidden">${date} · ${duration}</p>
          <a href="07-goal-details.html${query({ state: 'default' })}" class="link wrap-anywhere font-medium">${ui.escape(goal.name)}</a>
          <p class="data-table-meta lg:hidden">${ui.escape(project.name)}</p>
          ${note ? `<p class="data-table-meta line-clamp-2 xl:hidden">${note}</p>` : ''}
          ${tags ? `<p class="data-table-tags mt-1.5">${tags}</p>` : ''}
        </th>
        <td class="hidden px-4 py-3 lg:table-cell"><span class="wrap-anywhere">${ui.escape(project.name)}</span></td>
        <td class="numeric hidden px-4 py-3 whitespace-nowrap sm:table-cell">${duration}</td>
        <td class="hidden px-4 py-3 xl:table-cell">${note ? `<span class="line-clamp-2 wrap-anywhere">${note}</span>` : `<span class="text-muted-foreground" aria-hidden="true">—</span>`}</td>
        <td class="px-2 py-1.5">
          ${
            restriction(contribution)
              ? ''
              : `<span class="data-table-actions">
                  <a href="10-edit-contribution.html${query({ state: 'default' })}" role="button" aria-label="${t('Edit', 'Редагувати')}: ${name}" class="${ui.button('ghost', 'icon', 'text-muted-foreground')}">${ui.icon('pencil')}</a>
                  <a href="13-delete-contribution.html${query({ state: 'confirm' })}" role="button" aria-label="${t('Delete', 'Видалити')}: ${name}" class="${ui.button('ghost', 'icon', 'text-muted-foreground')}">${ui.icon('trash-2')}</a>
                </span>`
          }
        </td>
      </tr>`;
    };
    const skeletonRow = (width) => `
      <tr class="data-table-skeleton-row">
        <td class="hidden px-4 py-4 sm:table-cell">${ui.skeleton('h-4 w-20')}</td>
        <td class="px-4 py-4">${ui.skeleton(`h-4 ${width}`)}${ui.skeleton('mt-2 h-3 w-24 lg:hidden')}</td>
        <td class="hidden px-4 py-4 lg:table-cell">${ui.skeleton('h-4 w-28')}</td>
        <td class="hidden px-4 py-4 sm:table-cell">${ui.skeleton('h-4 w-16')}</td>
        <td class="hidden px-4 py-4 xl:table-cell">${ui.skeleton('h-4 w-40')}</td>
        <td class="px-4 py-4">${ui.skeleton('ml-auto h-4 w-14')}</td>
      </tr>`;

    return `
      <table class="data-table" aria-labelledby="page-title" ${busy ? 'aria-busy="true"' : ''}>
        <thead>
          <tr class="data-table-head">
            ${th(t('Date', 'Дата'), 'hidden w-32 px-4 sm:table-cell')}
            ${th(t('Goal', 'Ціль'), 'px-4')}
            ${th(t('Project', 'Проєкт'), 'hidden w-44 px-4 lg:table-cell')}
            ${th(t('Duration', 'Тривалість'), 'hidden w-28 px-4 sm:table-cell')}
            ${th(t('Note', 'Нотатка'), 'hidden w-64 px-4 xl:table-cell')}
            ${th(t('Actions', 'Дії'), 'w-24 px-2 text-right sm:px-4')}
          </tr>
        </thead>
        <tbody>${
          busy
            ? ['w-3/4 sm:w-48', 'w-full sm:w-64', 'w-1/2 sm:w-40'].map(skeletonRow).join('')
            : rows.map(row).join('')
        }</tbody>
      </table>`;
  }

  /**
   * The Contributions List page. `from` / `to` are the range shown; `inUrl` says whether the URL
   * carries them (without them the list shows the current week, D15). `body` replaces the table.
   */
  function listPage({
    t,
    lang,
    query,
    from,
    to,
    inUrl = false,
    projectId = '',
    goalId = '',
    rows = [],
    body,
    after = '',
    showAdd = true,
    showFilters = true,
    restoring = '',
    openDate = '',
    rangeError = false,
    saved = '',
    chosenFrom = from,
  }) {
    const hasFilter = inUrl || projectId || goalId;
    const addButton = (extra = '') =>
      `<a href="06-add-contribution.html${query({ state: 'default' })}" role="button" class="${ui.button('default', 'default', extra)}">${ui.icon('plus')}${t('Add Contribution', 'Додати внесок')}</a>`;
    const labelled = (id, label, control, cls) => `
      <div class="flex flex-col gap-1 ${cls}">
        <label for="${id}" class="text-xs text-muted-foreground">${label}</label>
        ${control}
      </div>`;
    const date = (id, value) =>
      ui.datePicker({
        id,
        lang,
        value,
        today: TODAY,
        max: TODAY,
        open: openDate === id,
        invalid: rangeError,
        errorId: 'range-error',
        align: id === 'to' ? 'end' : 'start',
      });
    const goals = GOALS.filter((g) => !projectId || g.projectId === projectId);
    const filters = `
      <div class="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-end">
        ${labelled('from', t('From', 'Від'), date('from', chosenFrom), 'col-span-2 sm:w-44')}
        ${labelled('to', t('To', 'До'), date('to', to), 'col-span-2 sm:w-44')}
        ${labelled('project', t('Project', 'Проєкт'), select({ id: 'project', value: projectId, options: [['', t('All projects', 'Усі проєкти')], ...PROJECTS.map((p) => [p.id, p.name + (p.status === 'archived' ? ` (${t('archived', 'архівний')})` : '')])] }), 'col-span-2 sm:w-52')}
        ${labelled('goal', t('Goal', 'Ціль'), select({ id: 'goal', value: goalId, options: [['', t('All goals', 'Усі цілі')], ...goals.map((g) => [g.id, g.name + (g.archived ? ` (${t('archived', 'архівна')})` : '')])] }), 'col-span-2 sm:w-56')}
        ${hasFilter ? `<a href="${query({ state: 'default' })}" class="${ui.button('ghost', 'default', 'col-span-2 px-3 text-muted-foreground')}">${ui.icon('x')}${t('Clear filters', 'Скинути фільтри')}</a>` : ''}
      </div>
      ${rangeError ? `<p id="range-error" role="alert" class="-mt-3 text-sm text-destructive">${t("From can't be later than To.", '«Від» не може бути пізніше за «До».')}</p>` : ''}`;
    const summary = `
      <p class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
        <span>${inUrl ? '' : `<span class="font-medium">${t('This week', 'Цей тиждень')}</span> · `}<span class="text-muted-foreground">${from ? formatRange(lang, from, to) : t(`Up to ${formatDate(lang, to)}`, `До ${formatDate(lang, to)}`)}</span></span>
        ${rows.length ? `<span class="text-muted-foreground">${t('Total', 'Разом')}: <span class="numeric font-medium text-foreground">${formatDuration(t, total(rows))}</span></span>` : ''}
      </p>`;

    return `
      <div class="page-column">
        ${ui
          .pageHeader({
            title: t('Contributions', 'Внески'),
            subtitle: t('Time you invested in your goals.', 'Час, який ви вклали у свої цілі.'),
            actions: showAdd ? addButton('w-full sm:w-auto') : '',
          })
          .replace('<h1 class=', '<h1 id="page-title" class=')}
        ${showFilters ? filters + saved + summary : ''}
        ${body ?? `<div class="card data-table-card">${table({ t, lang, query, rows, restoring })}</div>`}
        ${after}
      </div>`;
  }

  /** The default list (the current week), drawn behind the dialogs of `/contributions`. */
  const currentWeek = () => {
    const [from, to] = weekOf(TODAY);
    return { from, to, rows: CONTRIBUTIONS.filter((c) => c.date >= from && c.date <= to) };
  };

  /** A Goal a new Contribution may be added to: Active, not archived, in an Active Project. */
  const isEligible = (goal) =>
    goal.status === 'active' && !goal.archived && projectOf(goal).status === 'active';

  /**
   * The form of Add Contribution and Edit Contribution, inside `ui.formDialog`.
   * values: { goalId, date, hours, minutes, note }; errors: { goalId, date, duration, note };
   * `goalLocked`: the Goal is text (Edit; Add from Goal Details); `notice`: markup above the
   * actions (the day-total warning, the cross-week notice, a failure).
   */
  function form({
    t,
    lang,
    mode,
    values = {},
    errors = {},
    goalLocked = mode === 'edit',
    notice = '',
    loading = false,
    dateOpen = false,
    cancelHref,
  }) {
    const note = values.note ?? '';
    const invalid = (key) => (errors[key] ? 'aria-invalid="true"' : '');
    const goal = GOALS.find((g) => g.id === values.goalId);
    const goalField = goalLocked
      ? `<div class="flex flex-col gap-1.5">
          <p id="goal-label" class="text-sm font-medium text-foreground">${t('Goal', 'Ціль')}</p>
          <p aria-labelledby="goal-label" class="flex min-h-10 items-start gap-2 rounded-md bg-muted px-3 py-2 text-sm">${ui.icon('target', 'mt-0.5 size-4 text-muted-foreground')}<span class="min-w-0"><span class="wrap-anywhere">${ui.escape(goal.name)}</span><span class="block text-xs wrap-anywhere text-muted-foreground">${ui.escape(projectOf(goal).name)}</span></span></p>
          ${mode === 'edit' ? `<p class="text-xs text-muted-foreground">${t("A contribution's goal can't be changed.", 'Ціль внеску змінити не можна.')}</p>` : ''}
        </div>`
      : ui.field({
          id: 'goal',
          label: t('Goal', 'Ціль'),
          required: true,
          error: errors.goalId,
          control: select({
            id: 'goal',
            value: values.goalId ?? '',
            placeholder: t('Select a goal', 'Оберіть ціль'),
            invalid: Boolean(errors.goalId),
            options: window.Goals.sorted(GOALS.filter(isEligible)).map((g) => [
              g.id,
              `${g.name} — ${projectOf(g).name}`,
            ]),
          }),
        });
    const number = (id, label, value, max) => `
      <div class="flex flex-col gap-1">
        <label for="${id}" class="text-xs text-muted-foreground">${label}</label>
        <input id="${id}" type="text" inputmode="numeric" autocomplete="off" maxlength="2" placeholder="0" value="${value ?? ''}" ${invalid('duration')} aria-describedby="duration-hint" data-max="${max}" class="${ui.input} numeric" />
      </div>`;

    return `
    <form novalidate onsubmit="return false" class="flex flex-col gap-5">
      ${goalField}
      ${ui.field({
        id: 'date',
        label: t('Date', 'Дата'),
        required: true,
        error: errors.date,
        control: ui.datePicker({
          id: 'date',
          lang,
          value: values.date ?? '',
          today: TODAY,
          max: TODAY,
          invalid: Boolean(errors.date),
          open: dateOpen,
          cls: 'xs:max-w-56',
        }),
      })}
      <fieldset class="flex flex-col gap-1.5">
        <legend class="mb-1.5 text-sm font-medium">${t('Duration', 'Тривалість')}<span aria-hidden="true" class="text-primary"> *</span></legend>
        <div class="grid grid-cols-2 gap-3 xs:max-w-56">
          ${number('hours', t('Hours', 'Години'), values.hours, 24)}
          ${number('minutes', t('Minutes', 'Хвилини'), values.minutes, 59)}
        </div>
        ${
          errors.duration
            ? `<p id="duration-hint" class="text-sm text-destructive">${errors.duration}</p>`
            : `<p id="duration-hint" class="text-xs text-muted-foreground">${t('From 1 minute to 24 hours.', 'Від 1 хвилини до 24 годин.')}</p>`
        }
      </fieldset>
      <div class="flex flex-col gap-1.5">
        ${ui.field({
          id: 'note',
          label: t('Note (optional)', "Нотатка (необов'язково)"),
          error: errors.note,
          control: `<textarea id="note" ${invalid('note')} placeholder="${t('What did you work on?', 'Над чим ви працювали?')}" class="${ui.textarea} min-h-20">${ui.escape(note)}</textarea>`,
        })}
        <p class="numeric text-right text-xs ${note.length > 500 ? 'text-destructive' : 'text-muted-foreground'}">${note.length} / 500</p>
      </div>
      ${notice}
      <div class="form-actions">
        <a href="${cancelHref}" role="button" ${loading ? 'aria-disabled="true"' : ''} class="${ui.button('outline')}">${t('Cancel', 'Скасувати')}</a>
        <button type="submit" ${loading ? 'aria-disabled="true" aria-busy="true"' : ''} class="${ui.button()}">
          ${loading ? ui.spinner() : ''}${mode === 'edit' ? t('Save Changes', 'Зберегти зміни') : t('Add Contribution', 'Додати внесок')}
        </button>
      </div>
    </form>`;
  }

  /** Texts of the rules the api refuses with (EPIC-04 §4: the meaning is approved, the copy may be polished). */
  const errorText = (t) => ({
    goal: t('Select a goal.', 'Оберіть ціль.'),
    date: t('Enter a date.', 'Вкажіть дату.'),
    future: t('Future dates are not allowed.', 'Дати в майбутньому не дозволені.'),
    weekFinalized: t(
      'The week of this date is finalized. Choose a date in an open week.',
      'Тиждень цієї дати фіналізовано. Оберіть дату у відкритому тижні.',
    ),
    goalNotActive: t('The goal was not active on this date.', 'Ціль не була активною цієї дати.'),
    duration: t(
      'Enter a duration from 1 minute to 24 hours.',
      'Вкажіть тривалість від 1 хвилини до 24 годин.',
    ),
    minutes: t('Minutes must be from 0 to 59.', 'Хвилини мають бути від 0 до 59.'),
    tooLong: t('This value is too long.', 'Значення задовге.'),
    goalUnavailable: t(
      'This goal can no longer receive contributions. Choose another goal.',
      'До цієї цілі більше не можна додавати внески. Оберіть іншу ціль.',
    ),
    unexpected: t(
      'Something went wrong. Please try again.',
      'Щось пішло не так. Спробуйте ще раз.',
    ),
  });

  /** The Unsaved Changes dialog over a dialog form (BRD FR-050, D35). */
  const unsaved = ({ t, stayHref, discardHref }) =>
    ui
      .unsavedChangesDialog({ t, stayHref, discardHref })
      .replace(
        t(
          'If you leave this page, they will be lost.',
          'Якщо ви залишите цю сторінку, їх буде втрачено.',
        ),
        t(
          'If you close this form, they will be lost.',
          'Якщо ви закриєте цю форму, їх буде втрачено.',
        ),
      );

  window.Contributions = {
    TODAY,
    CONTRIBUTIONS,
    goalOf,
    weekOf,
    formatRange,
    formatDuration,
    total,
    table,
    listPage,
    currentWeek,
    isEligible,
    form,
    errorText,
    unsaved,
  };
})();
