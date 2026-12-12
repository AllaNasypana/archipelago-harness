/*
 * Pieces the EPIC-05 mockup pages share: sample Progress Events, their formatting, the Progress
 * and Progress History sections, the Goal Details page and the Update Progress form.
 * Loaded after ../epic-02-projects/projects.js, ../epic-03-goals/goals.js and
 * ../epic-04-contributions/contributions.js.
 */
(() => {
  const { ui } = window.Mockup;
  const { PROJECTS, HINTS, priorityBadge } = window.Projects;
  const {
    GOALS,
    formatDate,
    formatPercent,
    formatPlural,
    statusBadge,
    archivedBadge,
    projectArchivedBadge,
    loadMore,
  } = window.Goals;
  const { CONTRIBUTIONS, formatDuration, total, weekOf } = window.Contributions;

  const goal = GOALS[0];
  const PAGE_SIZE = 10;
  // The sample data of EPIC-04: today is Saturday 2026-11-28 and the week of Nov 9 – 15 is the one
  // that can be finalized (EPIC-08 delivers Finalize; until then no Event has the marker).
  const FINALIZED_WEEK = '2026-11-09';

  // Newest first. `at` is the server's save time, already in the timezone of the Event's week
  // (ADR-014, ADR-020). Illustrative data only (design README).
  const EVENTS = [
    {
      at: '2026-11-27T18:42',
      from: 65,
      to: 72,
      note: [
        'Deployed the preview build and fixed the mobile menu.',
        'Розгорнула попередню збірку й полагодила мобільне меню.',
      ],
    },
    {
      at: '2026-11-25T09:15',
      from: 70,
      to: 65,
      note: [
        'Correction: the contact form is not done yet.',
        'Виправлення: контактна форма ще не готова.',
      ],
    },
    { at: '2026-11-24T20:03', from: 60, to: 70 },
    {
      at: '2026-11-21T17:30',
      from: 55,
      to: 60,
      note: ['Case study pages are laid out.', 'Сторінки кейсів зверстано.'],
    },
    { at: '2026-11-19T08:47', from: 50, to: 55 },
    {
      at: '2026-11-17T19:12',
      from: 45,
      to: 50,
      note: ['Hero section and navigation.', 'Головний блок і навігація.'],
    },
    // The week of Nov 9 – 15.
    {
      at: '2026-11-14T16:20',
      from: 40,
      to: 45,
      note: [
        'Compared three hosting options and chose one. The domain is connected and the first empty page is online.',
        'Порівняла три варіанти хостингу й обрала один. Домен підключено, перша порожня сторінка вже онлайн.',
      ],
    },
    { at: '2026-11-12T21:05', from: 30, to: 40 },
    {
      at: '2026-11-10T10:30',
      from: 35,
      to: 30,
      note: ['Added a blog section to the scope.', 'Додала до обсягу розділ блогу.'],
    },
    { at: '2026-11-06T13:10', from: 25, to: 35 },
    // Older than the first 10: loaded by Load More.
    { at: '2026-11-04T09:00', from: 20, to: 25 },
    {
      at: '2026-10-30T18:25',
      from: 10,
      to: 20,
      note: ['Wireframes are ready.', 'Вайрфрейми готові.'],
    },
    { at: '2026-10-27T11:40', from: 5, to: 10 },
    {
      at: '2026-10-22T15:05',
      from: 0,
      to: 5,
      note: ['Started: bought the domain.', 'Початок: купила домен.'],
    },
  ];
  /** The Event a save of the sample dialog adds (state 15). */
  const SAVED_EVENT = {
    at: '2026-11-28T10:24',
    from: 72,
    to: 80,
    note: ['The contact form works.', 'Контактна форма працює.'],
  };

  // --- ADR-020: named styles only ---------------------------------------------------------------
  const TAG = { en: 'en-US', uk: 'uk-UA' };
  /** A date with time: "Nov 27, 2026, 6:42 PM" / "27 лист. 2026 р., 18:42". */
  const formatDateTime = (lang, at) =>
    new Intl.DateTimeFormat(TAG[lang], {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'UTC',
    }).format(new Date(`${at}:00Z`));
  /** The signed change of an Event: "+7%", "-5%". */
  const formatChange = (lang, delta) =>
    new Intl.NumberFormat(TAG[lang], { style: 'percent', signDisplay: 'exceptZero' }).format(
      delta / 100,
    );
  const isFinalized = (event) => weekOf(event.at.slice(0, 10))[0] === FINALIZED_WEEK;

  const text = (t) => ({
    update: t('Update Progress', 'Оновити прогрес'),
    save: t('Save Progress', 'Зберегти прогрес'),
    reload: t('Reload Current Progress', 'Завантажити поточний прогрес'),
    invalid: t('Enter a whole number from 0 to 100.', 'Введіть ціле число від 0 до 100.'),
    tooLong: t('This value is too long.', 'Значення задовге.'),
  });

  /** A Goal whose progress can be updated: Active, not archived, in an Active Project. */
  const canUpdate = (view) =>
    view.status === 'active' && !view.archived && !view.parentArchived && !view.loading;

  const updateButton = ({ t, href, variant = 'outline' }) =>
    `<a href="${href}" role="button" class="${ui.button(variant, 'default', 'w-full xs:w-auto')}">${ui.icon('sliders-horizontal')}${text(t).update}</a>`;

  /** components/ui/progress-bar: decorative; the percentage beside it carries the value. */
  const progressBar = (value) =>
    `<progress max="100" value="${value}" aria-hidden="true" class="progress-bar"></progress>`;

  /** The Progress section of Goal Details (features/goals GoalProgress) with Update Progress. */
  function progressSection({ t, lang, view, updateHref }) {
    const percent = formatPercent(lang, view.progress);
    const hint =
      view.status === 'completed'
        ? `<p class="hint-line">${ui.icon('lock', 'mt-0.5 size-4')}<span>${t('Progress is locked while the goal is completed. Reopen the goal to change it.', 'Прогрес заблоковано, доки ціль виконана. Відкрийте ціль знову, щоб змінити його.')}</span></p>`
        : view.progress === 100
          ? `<p class="text-sm text-muted-foreground">${t(`The goal is at ${percent}. It stays active until you mark it as completed.`, `Ціль досягла ${percent}. Вона залишається активною, доки ви не позначите її виконаною.`)}</p>`
          : '';
    return `
      <section aria-labelledby="progress-title" class="card p-6">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <h2 id="progress-title" class="section-title">${t('Progress', 'Прогрес')}</h2>
          ${canUpdate(view) ? updateButton({ t, href: updateHref }) : ''}
        </div>
        <div class="mt-4 flex flex-col gap-2">
          <p class="numeric text-2xl font-semibold">${percent}</p>
          ${progressBar(view.progress)}
          ${hint}
        </div>
      </section>`;
  }

  /**
   * The Progress History table. What a narrow width hides is a muted line in the cells left:
   *   below sm: Date and time (the row header; the Note under it), Progress (the Change under it)
   *   from sm:  + Change        from lg: + Note
   * `finalized`: Events of a finalized week carry the marker (EPIC-08 delivers Finalize).
   */
  function historyTable({ t, lang, events, finalized = false, busy = false }) {
    const th = (label, cls) => `<th scope="col" class="${cls}">${label}</th>`;
    const row = (event) => {
      const change = formatChange(lang, event.to - event.from);
      const note = event.note ? ui.escape(t(...event.note)) : '';
      return `
      <tr class="group data-table-row align-top">
        <th scope="row" class="px-4 py-3 text-left font-normal">
          <time datetime="${event.at}" class="numeric">${formatDateTime(lang, event.at)}</time>
          ${note ? `<p class="data-table-meta lg:hidden">${note}</p>` : ''}
          ${finalized && isFinalized(event) ? `<p class="data-table-tags mt-1.5"><span class="badge badge-neutral whitespace-nowrap">${ui.icon('lock', 'size-3')}${t('Finalized', 'Фіналізовано')}</span></p>` : ''}
        </th>
        <td class="numeric py-3 pr-4 text-right whitespace-nowrap sm:pl-4 sm:text-left">
          <span class="inline-flex items-center gap-1.5"><span class="sr-only">${t('from', 'з')}</span><span class="text-muted-foreground group-hover:text-foreground">${formatPercent(lang, event.from)}</span>${ui.icon('arrow-right', 'size-3.5 text-muted-foreground')}<span class="sr-only">${t('to', 'до')}</span><span class="font-medium">${formatPercent(lang, event.to)}</span></span>
          <p class="data-table-meta sm:hidden"><span class="sr-only">${t('Change', 'Зміна')}: </span>${change}</p>
        </td>
        <td class="numeric hidden px-4 py-3 whitespace-nowrap sm:table-cell">${change}</td>
        <td class="hidden px-4 py-3 lg:table-cell">${note ? `<span class="wrap-anywhere">${note}</span>` : `<span class="text-muted-foreground" aria-hidden="true">—</span>`}</td>
      </tr>`;
    };
    const skeletonRow = (width) => `
      <tr class="data-table-skeleton-row">
        <td class="px-4 py-4">${ui.skeleton(`h-4 ${width}`)}</td>
        <td class="py-4 pr-4 sm:pl-4">${ui.skeleton('ml-auto h-4 w-20 sm:ml-0')}</td>
        <td class="hidden px-4 py-4 sm:table-cell">${ui.skeleton('h-4 w-10')}</td>
        <td class="hidden px-4 py-4 lg:table-cell">${ui.skeleton('h-4 w-56')}</td>
      </tr>`;
    return `
      <table class="data-table" aria-labelledby="history-title" ${busy ? 'aria-busy="true"' : ''}>
        <thead>
          <tr class="data-table-head">
            ${th(t('Date and time', 'Дата й час'), 'px-4 sm:w-56')}
            ${th(t('Progress', 'Прогрес'), 'w-28 pr-4 text-right sm:w-36 sm:pl-4 sm:text-left')}
            ${th(t('Change', 'Зміна'), 'hidden w-24 px-4 sm:table-cell')}
            ${th(t('Note', 'Нотатка'), 'hidden px-4 lg:table-cell')}
          </tr>
        </thead>
        <tbody>${busy ? ['w-24 sm:w-36', 'w-28 sm:w-40', 'w-20 sm:w-32'].map(skeletonRow).join('') : events.map(row).join('')}</tbody>
      </table>`;
  }

  /**
   * The Progress History section: a card of Goal Details, never a tab or a page (§2.2).
   * view: { events, shown, total, finalized, history: 'loading' | 'error', more }.
   */
  function historySection({ t, lang, view, updateHref }) {
    const events = view.events ?? EVENTS;
    const shown = events.slice(0, view.shown ?? PAGE_SIZE);
    const totalCount = view.total ?? events.length;
    let body;
    if (view.history === 'loading') {
      body = `${historyTable({ t, lang, busy: true })}<p role="status" class="sr-only">${t('Loading…', 'Завантаження…')}</p>`;
    } else if (view.history === 'error') {
      body = ui.stateBlock({
        inline: true,
        icon: 'circle-alert',
        tone: 'bg-muted text-destructive',
        title: t("Couldn't load the progress history", 'Не вдалося завантажити історію прогресу'),
        text: t('Check your connection and try again.', 'Перевірте зʼєднання та спробуйте ще раз.'),
        action: `<button type="button" class="${ui.button('outline')}">${ui.icon('refresh-cw')}${t('Try again', 'Спробувати ще раз')}</button>`,
      });
    } else if (!shown.length) {
      body = ui.stateBlock({
        inline: true,
        icon: 'history',
        title: t('No progress updates yet', 'Оновлень прогресу ще немає'),
        text: t(
          'Each time you update the progress of this goal, the change is recorded here.',
          'Щоразу, коли ви оновлюєте прогрес цієї цілі, зміна записується тут.',
        ),
        action: canUpdate(view) ? updateButton({ t, href: updateHref, variant: 'default' }) : '',
      });
    } else {
      body =
        historyTable({ t, lang, events: shown, finalized: view.finalized }) +
        loadMore({
          t,
          state: shown.length < totalCount ? (view.more ?? 'more') : '',
          kind: ['progress updates', 'оновлень прогресу'],
        });
    }
    return `
      <section aria-labelledby="history-title" class="card section-card">
        <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="history-title" class="section-title">${t('Progress History', 'Історія прогресу')}</h2>
          ${shown.length && !view.history ? `<p role="status" class="numeric text-sm text-muted-foreground">${t(`Showing ${shown.length} of ${totalCount}`, `Показано ${shown.length} з ${totalCount}`)}</p>` : ''}
        </div>
        ${body}
      </section>`;
  }

  // --- the rest of Goal Details, as built by EPIC-03 and EPIC-04, in short -----------------------
  const CONTRIBUTION_COUNT = {
    en: { one: '{count} contribution', other: '{count} contributions' },
    uk: {
      one: '{count} внесок',
      few: '{count} внески',
      many: '{count} внесків',
      other: '{count} внеску',
    },
  };
  function contributionsSection({ t, lang, view }) {
    const entries = CONTRIBUTIONS.filter((c) => c.goalId === goal.id);
    const row = (c) => `
      <tr class="group data-table-row align-top">
        <th scope="row" class="numeric px-4 py-3 text-left font-normal"><span class="block whitespace-nowrap">${formatDate(lang, c.date)}</span>${c.note ? `<p class="data-table-meta line-clamp-2 sm:hidden">${ui.escape(t(...c.note))}</p>` : ''}</th>
        <td class="numeric px-4 py-3 whitespace-nowrap">${formatDuration(t, c.minutes)}</td>
        <td class="hidden px-4 py-3 sm:table-cell">${c.note ? `<span class="line-clamp-2 wrap-anywhere">${ui.escape(t(...c.note))}</span>` : `<span class="text-muted-foreground" aria-hidden="true">—</span>`}</td>
      </tr>`;
    return `
      <section aria-labelledby="contributions-title" class="card section-card">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <h2 id="contributions-title" class="section-title">${t('Contributions', 'Внески')}</h2>
          ${canUpdate(view) ? `<a href="#" role="button" class="${ui.button('outline', 'default', 'w-full xs:w-auto')}">${ui.icon('plus')}${t('Add Contribution', 'Додати внесок')}</a>` : ''}
        </div>
        ${view.status === 'completed' && !view.archived && !view.parentArchived ? `<p class="hint-line">${ui.icon('lock', 'mt-0.5 size-4')}<span>${t('A completed goal takes no new contributions. Reopen the goal to add one.', 'До виконаної цілі не можна додавати нові внески. Відкрийте ціль знову, щоб додати внесок.')}</span></p>` : ''}
        <p class="text-sm text-muted-foreground">${t('Total time', 'Усього часу')}: <span class="numeric font-medium text-foreground">${formatDuration(t, total(entries))}</span> · ${formatPlural(lang, entries.length, CONTRIBUTION_COUNT)}</p>
        <table class="data-table" aria-labelledby="contributions-title">
          <thead>
            <tr class="data-table-head">
              <th scope="col" class="w-32 px-4">${t('Date', 'Дата')}</th>
              <th scope="col" class="w-28 px-4">${t('Duration', 'Тривалість')}</th>
              <th scope="col" class="hidden px-4 sm:table-cell">${t('Note', 'Нотатка')}</th>
            </tr>
          </thead>
          <tbody>${entries.slice(0, 5).map(row).join('')}</tbody>
        </table>
        <p class="text-sm"><a href="#" class="link inline-flex items-center gap-1">${t('View all in Contributions', 'Переглянути всі у Внесках')}${ui.icon('arrow-right')}</a></p>
      </section>`;
  }

  function banner({ t, view, project }) {
    const projectLink = `<a href="#" class="link inline-flex items-center gap-1">${t('Go to the project', 'Перейти до проєкту')}${ui.icon('arrow-right')}</a>`;
    if (view.archived && view.parentArchived) {
      return ui.banner({
        id: 'state-banner',
        tone: 'warning',
        action: projectLink,
        title: t('This goal and its project are archived', 'Ця ціль і її проєкт в архіві'),
        description: t(
          `Restore the project “${project.name}” first, then restore the goal.`,
          `Спочатку відновіть проєкт «${project.name}», а потім — ціль.`,
        ),
      });
    }
    if (view.parentArchived) {
      return ui.banner({
        id: 'state-banner',
        tone: 'warning',
        action: projectLink,
        title: t(`The project “${project.name}” is archived`, `Проєкт «${project.name}» в архіві`),
        description: t(
          'This goal is read-only until the project is restored. Restore the project first.',
          'Ця ціль доступна лише для перегляду, доки проєкт не відновлено. Спочатку відновіть проєкт.',
        ),
      });
    }
    return view.archived
      ? ui.banner({
          title: t('This goal is archived', 'Ця ціль в архіві'),
          description: t(
            "It is read-only: you can't edit it, add contributions or update its progress. Restore it to make changes.",
            'Вона доступна лише для перегляду: її не можна редагувати, додавати до неї внески чи оновлювати прогрес. Відновіть її, щоб вносити зміни.',
          ),
        })
      : '';
  }

  /**
   * Goal Details with the two sections of this epic.
   * view: { status, progress, archived, parentArchived } and what `historySection` reads.
   */
  function page({ t, lang, query, view, updateHref }) {
    const project = view.parentArchived ? PROJECTS[3] : PROJECTS[0];
    const isCompleted = view.status === 'completed';
    const outline = (icon, label) =>
      `<a href="#" role="button" class="${ui.button('outline')}">${ui.icon(icon)}${label}</a>`;
    let actions = '';
    if (view.archived) {
      actions = `<button type="button" ${view.parentArchived ? 'aria-disabled="true" aria-describedby="state-banner"' : ''} class="${ui.button()}">${ui.icon('archive-restore')}${t('Restore Goal', 'Відновити ціль')}</button>`;
    } else if (!view.parentArchived) {
      actions =
        (isCompleted
          ? outline('rotate-ccw', t('Reopen Goal', 'Відкрити знову'))
          : view.progress === 100
            ? `<a href="#" role="button" class="${ui.button()}">${ui.icon('circle-check')}${t('Mark as Completed', 'Позначити виконаною')}</a>`
            : '') +
        outline('pencil', t('Edit', 'Редагувати')) +
        outline('archive', t('Archive', 'Архівувати'));
    }
    const row = (label, value) => `
      <div class="flex flex-col gap-1 sm:flex-row sm:gap-6">
        <dt class="shrink-0 text-sm text-muted-foreground sm:w-32">${label}</dt>
        <dd class="min-w-0 text-sm">${value}</dd>
      </div>`;
    const badges =
      priorityBadge(goal.priority) +
      statusBadge(t, view.status) +
      (view.archived ? archivedBadge(t) : '');

    return `
      <div class="page-column">
        ${ui.pageHeader({
          back: {
            href: `../epic-03-goals/01-goals-list.html${query({ state: 'default' })}`,
            label: t('Goals', 'Цілі'),
          },
          title: ui.escape(goal.name),
          badges,
          actions: actions ? `<div class="flex flex-wrap gap-2">${actions}</div>` : '',
        })}
        ${banner({ t, view, project })}
        <section aria-labelledby="details-title" class="card p-6">
          <h2 id="details-title" class="section-title">${t('Details', 'Деталі')}</h2>
          <dl class="mt-4 flex flex-col gap-4">
            ${row(t('Project', 'Проєкт'), `<span class="inline-row"><a href="#" class="link wrap-anywhere">${ui.escape(project.name)}</a>${view.parentArchived ? projectArchivedBadge(t) : ''}</span>`)}
            ${row(t('Priority', 'Пріоритет'), `${goal.priority} · ${t(...HINTS[goal.priority])}`)}
            ${row(t('Status', 'Статус'), `<span class="inline-row">${statusBadge(t, view.status)}${view.archived ? archivedBadge(t) : ''}</span>`)}
            ${row(t('Deadline', 'Дедлайн'), formatDate(lang, goal.deadline))}
          </dl>
        </section>
        ${progressSection({ t, lang, view, updateHref })}
        ${historySection({ t, lang, view, updateHref })}
        ${contributionsSection({ t, lang, view })}
      </div>`;
  }

  /**
   * The form of Update Progress, inside `ui.formDialog`.
   * `current`: the Goal's progress the dialog read; `value`: the numeric field as typed;
   * `slider`: the last valid value (the slider never leaves 0–100); `outdated`: the current value
   * is known to be stale; `frozen`: New progress cannot be changed (conflict); `locked`: nothing
   * can be changed and Close is the only action; `notice`: markup above the actions.
   * The slider, the field, the counter and Save Progress are live (`Progress.sync`).
   */
  function form({
    t,
    lang,
    current,
    value = String(current),
    slider = current,
    note = '',
    outdated = false,
    frozen = false,
    locked = false,
    failed = false,
    loading = false,
    notice = '',
    cancelHref,
  }) {
    const copy = text(t);
    const valid = /^\d{1,3}$/.test(value) && Number(value) <= 100;
    const same = valid && Number(value) === current;
    const noteLong = note.length > 500;
    const blocked = !valid || same || noteLong || frozen;
    const off = frozen || locked ? 'disabled' : '';
    const project = PROJECTS.find((p) => p.id === goal.projectId);

    return `
    <form novalidate onsubmit="return false" data-current="${current}" data-frozen="${frozen || locked}" class="flex flex-col gap-5">
      <div class="flex flex-col gap-1.5">
        <p id="goal-label" class="text-sm font-medium text-foreground">${t('Goal', 'Ціль')}</p>
        <p aria-labelledby="goal-label" class="readonly-field items-start">${ui.icon('target', 'mt-0.5 size-4 text-muted-foreground')}<span class="min-w-0"><span class="wrap-anywhere">${ui.escape(goal.name)}</span><span class="block text-xs wrap-anywhere text-muted-foreground">${ui.escape(project.name)}</span></span></p>
        <p class="inline-row text-sm"><span class="text-muted-foreground">${t('Current progress', 'Поточний прогрес')}:</span><span class="numeric font-medium ${outdated ? 'text-muted-foreground line-through' : ''}">${formatPercent(lang, current)}</span>${outdated ? `<span class="badge badge-warning">${t('Outdated', 'Застаріле')}</span>` : ''}</p>
      </div>
      <fieldset class="field-group">
        <legend id="progress-legend" class="field-group-legend">${t('New progress', 'Новий прогрес')}<span aria-hidden="true" class="text-primary"> *</span></legend>
        <div class="flex items-start gap-3">
          <div class="min-w-0 flex-1 pt-2.5">
            <input id="slider" type="range" min="0" max="100" step="1" value="${slider}" ${off} aria-labelledby="progress-legend" oninput="Progress.sync(this.form, this)" class="focus-ring block h-5 w-full cursor-pointer rounded-full accent-primary disabled:cursor-not-allowed disabled:opacity-60" />
            <p aria-hidden="true" class="numeric mt-1 flex justify-between text-xs text-muted-foreground"><span>${formatPercent(lang, 0)}</span><span>${formatPercent(lang, 100)}</span></p>
          </div>
          <div class="relative w-24 shrink-0">
            <input id="percent" type="text" inputmode="numeric" autocomplete="off" value="${ui.escape(value)}" ${off} ${valid ? '' : 'aria-invalid="true"'} aria-label="${t('New progress, percent', 'Новий прогрес, відсотки')}" aria-describedby="percent-hint percent-error" oninput="Progress.sync(this.form, this)" class="${ui.input} numeric pr-8" />
            <span aria-hidden="true" class="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted-foreground">%</span>
          </div>
        </div>
        <p id="percent-error" role="alert" ${valid ? 'hidden' : ''} class="text-sm text-destructive">${copy.invalid}</p>
        <p id="percent-hint" ${same && !frozen && !locked ? '' : 'hidden'} class="hint-line text-xs">${ui.icon('info', 'size-3.5')}<span>${t('This is the current progress. Choose another value to save.', 'Це поточний прогрес. Оберіть інше значення, щоб зберегти.')}</span></p>
      </fieldset>
      <div class="flex flex-col gap-1.5">
        ${ui.field({
          id: 'note',
          label: t('Note (optional)', "Нотатка (необов'язково)"),
          control: `<textarea id="note" ${locked ? 'disabled' : ''} ${noteLong ? 'aria-invalid="true"' : ''} aria-describedby="note-error" oninput="Progress.sync(this.form, this)" placeholder="${t('What changed?', 'Що змінилося?')}" class="${ui.textarea} min-h-20">${ui.escape(note)}</textarea>`,
        })}
        <p id="note-error" role="alert" ${noteLong ? '' : 'hidden'} class="text-sm text-destructive">${copy.tooLong}</p>
        <p id="note-count" class="numeric text-right text-xs ${noteLong ? 'text-destructive' : 'text-muted-foreground'}">${note.length} / 500</p>
      </div>
      ${notice}
      ${failed ? ui.banner({ tone: 'destructive', title: t("Couldn't save the progress. Try again.", 'Не вдалося зберегти прогрес. Спробуйте ще раз.') }) : ''}
      <div class="form-actions">
        ${
          locked
            ? `<a href="${cancelHref}" role="button" class="${ui.button('outline')}">${t('Close', 'Закрити')}</a>`
            : `<a href="${cancelHref}" role="button" ${loading ? 'aria-disabled="true"' : ''} class="${ui.button('outline')}">${t('Cancel', 'Скасувати')}</a>
        <button type="submit" id="save" ${loading ? 'aria-disabled="true" aria-busy="true"' : blocked ? 'aria-disabled="true" aria-describedby="percent-hint"' : ''} class="${ui.button()}">
          ${loading ? ui.spinner() : ''}${copy.save}
        </button>`
        }
      </div>
    </form>`;
  }

  /**
   * Keeps the mockup form live: the slider and the field follow each other for a valid value,
   * an invalid one shows the error and leaves the slider where it was, and Save Progress is
   * enabled only for a valid value other than the current one (§3.2).
   */
  function sync(formElement, source) {
    const frozen = formElement.dataset.frozen === 'true';
    const { slider, percent, note, save } = formElement.elements;
    if (source === slider) percent.value = slider.value;
    const valid = /^\d{1,3}$/.test(percent.value) && Number(percent.value) <= 100;
    if (valid && source === percent) slider.value = percent.value;
    const same = valid && Number(percent.value) === Number(formElement.dataset.current);
    const noteLong = note.value.length > 500;
    const find = (id) => formElement.querySelector(`#${id}`);
    const flag = (element, name, on) =>
      on ? element.setAttribute(name, 'true') : element.removeAttribute(name);
    flag(percent, 'aria-invalid', !valid);
    find('percent-error').hidden = valid;
    find('percent-hint').hidden = !same || frozen;
    flag(note, 'aria-invalid', noteLong);
    find('note-error').hidden = !noteLong;
    const count = find('note-count');
    count.textContent = `${note.value.length} / 500`;
    count.classList.toggle('text-destructive', noteLong);
    count.classList.toggle('text-muted-foreground', !noteLong);
    if (save && !save.hasAttribute('aria-busy')) {
      flag(save, 'aria-disabled', !valid || same || noteLong || frozen);
    }
  }

  window.Progress = {
    EVENTS,
    SAVED_EVENT,
    PAGE_SIZE,
    goal,
    formatDateTime,
    formatChange,
    text,
    page,
    form,
    sync,
  };
})();
