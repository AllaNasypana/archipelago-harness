/*
 * Pieces the EPIC-06 mockup pages share: sample weeks, plans, versions and Contribution time,
 * the Expected and Actual calculations, the plan form (also the last step of the onboarding
 * wizard), and the one Weekly Focus page with its three tabs (Plan, Comparison, History).
 * Loaded after ../epic-02-projects/projects.js, ../epic-03-goals/goals.js and
 * ../epic-04-contributions/contributions.js.
 */
(() => {
  const { ui } = window.Mockup;
  const { PROJECTS } = window.Projects;
  const { GOALS, formatPercent, formatPlural, statusBadge, archivedBadge, select } = window.Goals;
  const { TODAY, formatRange, formatDuration } = window.Contributions;

  // The sample data of EPIC-04: today is Saturday 2026-11-28, so the current week is Nov 23 – 29.
  // EPIC-06 §7 draws its inventory around the week of Nov 9; the dates are illustrative (design
  // README), and here they follow the "today" every other mockup uses.
  const WEEKS = {
    finalized: '2026-11-09', // past, finalized (the one finalized week of the EPIC-04 data)
    past: '2026-11-16', // past, not finalized
    current: '2026-11-23',
    next: '2026-11-30',
    future: '2026-12-07',
    last: '2026-12-21', // the last week that can be planned: the current week + 4 (owner, 2026-12-15)
    beyond: '2026-12-28',
  };
  const KIND = {
    [WEEKS.finalized]: 'finalized',
    [WEEKS.past]: 'past',
    [WEEKS.current]: 'current',
    [WEEKS.next]: 'future',
    [WEEKS.future]: 'future',
    [WEEKS.last]: 'future',
    [WEEKS.beyond]: 'beyond',
  };

  // Two more eligible Goals than EPIC-03 has, so that a plan of several Goals can be drawn.
  const FOCUS_GOALS = [
    ...GOALS,
    {
      id: 'g109',
      name: 'Sleep 8 hours a night',
      projectId: 'c8a2',
      priority: 'P2',
      status: 'active',
    },
    {
      id: 'g110',
      name: 'Publish two blog posts',
      projectId: 'b3f1',
      priority: 'P3',
      status: 'active',
    },
  ];
  const goalOf = (id) => FOCUS_GOALS.find((g) => g.id === id);
  const projectOf = (goal) => PROJECTS.find((p) => p.id === goal.projectId);
  /** Why a Goal cannot be newly added (BR-022), or '' when it can. */
  const ineligible = (goal) =>
    projectOf(goal).status === 'archived'
      ? 'project-archived'
      : goal.archived
        ? 'archived'
        : goal.status === 'completed'
          ? 'completed'
          : '';

  // Versions of the current week's plan. `at` is the server's confirmation time, already in the
  // timezone of the week (ADR-014, ADR-020).
  const V1 = {
    number: 1,
    at: '2026-11-23T09:12',
    rows: [
      ['g101', 50],
      ['g104', 30],
      ['g105', 20],
    ],
  };
  const V2 = {
    number: 2,
    at: '2026-11-25T19:40',
    rows: [
      ['g101', 40],
      ['g104', 30],
      ['g105', 20],
      ['g102', 10],
    ],
  };
  /** Contribution minutes of the current week by Goal (EPIC-04 owns the entries). */
  const MINUTES = { g101: 300, g104: 195, g105: 90, g102: 120, g109: 45 };

  // --- ADR-020 ----------------------------------------------------------------------------------
  const TAG = { en: 'en-US', uk: 'uk-UA' };
  const formatDateTime = (lang, at) =>
    new Intl.DateTimeFormat(TAG[lang], {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'UTC',
    }).format(new Date(`${at}:00Z`));
  const sundayOf = (monday) => {
    const date = new Date(`${monday}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + 6);
    return date.toISOString().slice(0, 10);
  };
  const weekLabel = (lang, monday) => formatRange(lang, monday, sundayOf(monday));
  const GOALS_COUNT = {
    en: { one: '{count} goal', other: '{count} goals' },
    uk: { one: '{count} ціль', few: '{count} цілі', many: '{count} цілей', other: '{count} цілі' },
  };

  // --- calculations -----------------------------------------------------------------------------
  /** Whole percentages that sum to exactly 100: largest remainder, ties by order (BR-023). */
  const shares = (weights) => {
    const sum = weights.reduce((a, b) => a + b, 0);
    if (!sum) return weights.map(() => 0);
    const raw = weights.map((w) => (w / sum) * 100);
    const floor = raw.map(Math.floor);
    const order = raw
      .map((value, index) => [value - floor[index], index])
      .sort((a, b) => b[0] - a[0] || a[1] - b[1]);
    for (let left = 100 - floor.reduce((a, b) => a + b, 0), i = 0; left > 0; left--, i++) {
      floor[order[i][1]] += 1;
    }
    return floor;
  };
  const WEIGHT = { P1: 3, P2: 2, P3: 1 };
  /** Expected Attention of the selected Goals, from the current priorities (BR-023). */
  const expected = (goalIds) =>
    shares(
      goalIds.map((id) => {
        const goal = goalOf(id);
        return 0.4 * WEIGHT[projectOf(goal).priority] + 0.6 * WEIGHT[goal.priority];
      }),
    );
  const totalOf = (rows) => rows.reduce((sum, [, value]) => sum + (Number(value) || 0), 0);
  const isValidValue = (value) => /^\d+$/.test(String(value)) && value >= 1 && value <= 100;

  // --- small pieces -----------------------------------------------------------------------------
  const text = (t) => ({
    confirm: t('Confirm Weekly Plan', 'Підтвердити тижневий план'),
    save: t('Save Changes', 'Зберегти зміни'),
    create: t('Create Weekly Plan', 'Створити тижневий план'),
    edit: t('Edit Plan', 'Редагувати план'),
    cancel: t('Cancel', 'Скасувати'),
    planned: t('Planned Attention', 'Запланована увага'),
    expected: t('Expected', 'Очікувана'),
    actual: t('Actual', 'Фактична'),
    goal: t('Focus Goal', 'Фокусна ціль'),
    total: t('Total', 'Усього'),
    invalid: t('Enter a whole number from 1 to 100.', 'Введіть ціле число від 1 до 100.'),
    needsReview: t('Needs Review', 'Потребує перегляду'),
    original: t('Original', 'Початковий'),
    current: t('Current', 'Поточний'),
  });
  const needsReviewBadge = (t) =>
    `<span class="badge badge-warning">${ui.icon('triangle-alert', 'size-3')}${text(t).needsReview}</span>`;
  const reasonBadge = (t, reason) =>
    reason === 'completed'
      ? statusBadge(t, 'completed')
      : reason === 'archived'
        ? archivedBadge(t)
        : `<span class="badge badge-neutral">${t('Project archived', 'Проєкт в архіві')}</span>`;
  const WEEK_KIND = {
    current: ['badge-success', '', 'Current week', 'Поточний тиждень'],
    future: ['badge-info', '', 'Future week', 'Майбутній тиждень'],
    past: ['badge-neutral', '', 'Past week · Not finalized', 'Минулий тиждень · Не фіналізовано'],
    finalized: ['badge-neutral', 'lock', 'Past week · Finalized', 'Минулий тиждень · Фіналізовано'],
    beyond: ['badge-neutral', '', 'Not open for planning yet', 'Ще не відкрито для планування'],
  };
  const weekBadge = (t, kind) => {
    const [tone, icon, en, uk] = WEEK_KIND[kind];
    return `<span class="badge ${tone} whitespace-nowrap">${icon ? ui.icon(icon, 'size-3') : ''}${t(en, uk)}</span>`;
  };

  /**
   * The calendar of the week control: a month of weeks (Monday first, BR-018). A day chooses its
   * whole week; the week in the URL is filled, today has a ring. The caption has a month and a
   * year Select, as the shared DatePicker with `jump`.
   */
  function weekCalendar({ t, lang, week }) {
    const utc = (iso) => new Date(`${iso}T00:00:00Z`);
    const format = (options, date) =>
      new Intl.DateTimeFormat(TAG[lang], { timeZone: 'UTC', ...options }).format(date);
    const shown = utc(`${week.slice(0, 7)}-01`);
    const first = new Date(shown);
    first.setUTCDate(1 - ((shown.getUTCDay() + 6) % 7));
    const weeks = [];
    for (const day = new Date(first); weeks.length < 6;) {
      const row = [];
      for (let i = 0; i < 7; i++, day.setUTCDate(day.getUTCDate() + 1)) {
        row.push(day.toISOString().slice(0, 10));
      }
      if (weeks.length && row[0].slice(0, 7) > week.slice(0, 7)) break;
      weeks.push(row);
    }
    const weekdays = Array.from({ length: 7 }, (_, i) => new Date(Date.UTC(2024, 0, 1 + i)));
    const step = (icon, label) =>
      `<button type="button" aria-label="${label}" class="${ui.button('ghost', 'iconSm')}">${ui.icon(icon)}</button>`;
    const pick = (label, value) =>
      `<button type="button" role="combobox" aria-label="${label}" aria-expanded="false" class="focus-ring inline-flex h-8 cursor-pointer items-center gap-1 rounded-md border border-input bg-card px-2 text-sm font-medium first-letter:uppercase">${value}${ui.icon('chevron-down', 'size-3.5 text-muted-foreground')}</button>`;
    const row = (days) => {
      const selected = days[0] === week;
      const off = days[0] > WEEKS.last; // later than four weeks ahead
      const cell = (iso, index) => {
        const outside = iso.slice(0, 7) !== week.slice(0, 7);
        const tone = selected
          ? 'bg-primary font-medium text-primary-foreground'
          : off
            ? 'cursor-not-allowed text-muted-foreground opacity-50'
            : `cursor-pointer group-hover/week:bg-muted ${iso === TODAY ? 'font-semibold text-primary ring-1 ring-inset ring-primary' : outside ? 'text-muted-foreground' : ''}`;
        const round = index === 0 ? 'rounded-l-md' : index === 6 ? 'rounded-r-md' : '';
        return `<td class="p-0 text-center"><button type="button" tabindex="${selected && index === 0 ? 0 : -1}" ${iso === TODAY ? 'aria-current="date"' : ''} ${off ? 'aria-disabled="true"' : ''} aria-label="${format({ dateStyle: 'full' }, utc(iso))}" class="focus-ring numeric inline-flex size-9 items-center justify-center text-sm ${round} ${tone}">${Number(iso.slice(8))}</button></td>`;
      };
      return `<tr class="group/week" ${selected ? 'aria-selected="true"' : ''}>${days.map(cell).join('')}</tr>`;
    };
    return `
      <div role="dialog" aria-label="${t('Choose a week', 'Вибір тижня')}" class="absolute top-full right-0 z-50 mt-1 w-72 rounded-lg border border-border bg-card p-2 text-card-foreground shadow-md">
        <div class="flex items-center justify-between gap-1 pb-2">
          ${step('chevron-left', t('Previous month', 'Попередній місяць'))}
          <div class="flex items-center gap-1">${pick(t('Month', 'Місяць'), format({ month: 'long' }, shown))}${pick(t('Year', 'Рік'), shown.getUTCFullYear())}</div>
          ${step('chevron-right', t('Next month', 'Наступний місяць'))}
        </div>
        <table role="grid" aria-label="${format({ month: 'long', year: 'numeric' }, shown)}" class="mx-auto border-collapse">
          <thead><tr>${weekdays.map((d) => `<th scope="col" abbr="${format({ weekday: 'long' }, d)}" class="size-9 text-center text-xs font-normal text-muted-foreground">${format({ weekday: 'short' }, d)}</th>`).join('')}</tr></thead>
          <tbody>${weeks.map(row).join('')}</tbody>
        </table>
        <div class="mt-2 flex items-center justify-between gap-3 border-t border-border pt-2"><p class="min-w-0 flex-1 text-xs text-muted-foreground">${t('You can plan up to 4 weeks ahead.', 'Планувати можна до 4 тижнів наперед.')}</p><button type="button" class="${ui.button('ghost', 'sm')}">${t('This week', 'Цей тиждень')}</button></div>
      </div>`;
  }

  /**
   * The week control of the page header: Previous week, the range of the week in the URL (a button
   * that opens the calendar to jump to any week), Next week, and a link back to the current week.
   * Every choice is a navigation to `?week=<Monday>`.
   */
  function weekNav({ t, lang, week, kind, open = false }) {
    const step = (icon, label) =>
      `<a href="#" aria-label="${label}" class="${ui.button('outline', 'icon', 'shrink-0')}">${ui.icon(icon)}</a>`;
    return `
      <div class="flex w-full flex-col gap-2 sm:w-auto sm:items-end">
        <div role="group" aria-label="${t('Week', 'Тиждень')}" class="relative flex items-center gap-2">
          ${step('chevron-left', t('Previous week', 'Попередній тиждень'))}
          <button type="button" aria-haspopup="dialog" aria-expanded="${open}" aria-label="${t('Choose a week', 'Вибір тижня')}: ${weekLabel(lang, week)}" class="focus-ring numeric flex h-9 min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 rounded-md border border-input bg-card px-2 text-sm font-medium whitespace-nowrap hover:bg-muted active:bg-pressed xs:px-3 sm:flex-none">${ui.icon('calendar', 'hidden size-4 text-muted-foreground xs:block')}${weekLabel(lang, week)}</button>
          ${
            week >= WEEKS.last
              ? `<a role="link" aria-disabled="true" aria-label="${t('Next week', 'Наступний тиждень')}" aria-describedby="week-limit" class="${ui.button('outline', 'icon', 'shrink-0')}">${ui.icon('chevron-right')}</a><span id="week-limit" class="sr-only">${t('You can plan up to 4 weeks ahead.', 'Планувати можна до 4 тижнів наперед.')}</span>`
              : step('chevron-right', t('Next week', 'Наступний тиждень'))
          }
          ${open ? weekCalendar({ t, lang, week }) : ''}
        </div>
        ${kind === 'current' ? '' : `<a href="#" class="link inline-flex items-center gap-1 text-sm">${ui.icon('calendar-check')}${t('Go to the current week', 'Перейти до поточного тижня')}</a>`}
      </div>`;
  }

  /** A name cell: the Goal, its Project under it, and the badge of a Goal that is not eligible. */
  const goalCell = ({ t, goal, link = false, extra = '', cls = '' }) => {
    const reason = ineligible(goal);
    const name = ui.escape(goal.name);
    return `
      <th scope="row" class="px-4 py-3 text-left font-normal ${cls}">
        <span class="data-table-tags">${link ? `<a href="#" class="link font-medium wrap-anywhere">${name}</a>` : `<span class="font-medium wrap-anywhere">${name}</span>`}${reason ? reasonBadge(t, reason) : ''}</span>
        <p class="data-table-meta">${ui.escape(projectOf(goal).name)}</p>
        ${extra}
      </th>`;
  };

  // --- the plan form (Create, Carry Forward Draft, Edit) ------------------------------------------
  /**
   * form: { rows: [[goalId, value]], kind: 'create' | 'carried' | 'edit', retained: [goalId],
   *         errors: { [goalId]: true }, busy, conflict }
   * `retained`: Goals already in the confirmed plan; an ineligible one of them may stay (BR-022).
   */
  function planForm({ t, lang, form, cancelHref }) {
    const tx = text(t);
    const { rows, kind = 'create', retained = [], errors = {}, busy = false } = form;
    const ids = rows.map(([id]) => id);
    const recommended = expected(ids);
    const total = totalOf(rows);
    const allFilled = rows.every(([, value]) => isValidValue(value));
    const blocked = rows.filter(([id]) => ineligible(goalOf(id)) && !retained.includes(id));
    const over = total > 100;
    const canSubmit =
      rows.length > 0 && allFilled && !over && !blocked.length && !form.unchanged && !form.conflict;

    const row = ([id, value], index) => {
      const goal = goalOf(id);
      const reason = ineligible(goal);
      const isRetained = retained.includes(id);
      const invalid = errors[id] || (value !== '' && !isValidValue(value));
      const warning = !reason
        ? ''
        : `<p class="mt-1 flex items-start gap-1.5 text-sm text-warning-text">${ui.icon('triangle-alert', 'mt-0.5 size-4')}<span>${
            isRetained
              ? t(
                  'No longer active. It can stay in the plan because it was already confirmed.',
                  'Більше не активна. Може залишитися в плані, бо вже була підтверджена.',
                )
              : t(
                  'No longer active. Remove it or replace it to confirm the plan.',
                  'Більше не активна. Вилучіть або замініть її, щоб підтвердити план.',
                )
          }</span></p>`;
      const extra = `
        <p class="data-table-figures mt-0.5 sm:hidden">${tx.expected}: ${formatPercent(lang, recommended[index])}</p>
        ${warning}
        ${invalid ? `<p id="planned-${id}-error" class="mt-1 text-sm text-destructive">${tx.invalid}</p>` : ''}`;
      const dragging = form.dragging === id;
      const handle = `<td class="py-3 pl-2 max-sm:col-start-1 max-sm:row-start-1"><button type="button" aria-label="${t('Reorder', 'Змінити порядок')}: ${ui.escape(goal.name)}" aria-describedby="reorder-help" ${dragging ? 'aria-pressed="true"' : ''} ${rows.length < 2 || form.conflict ? 'disabled' : ''} class="${ui.button('ghost', 'icon', `mt-0.5 touch-none text-muted-foreground ${dragging ? 'cursor-grabbing bg-muted ring-2 ring-ring' : 'cursor-grab'}`)}">${ui.icon('grip-vertical')}</button></td>`;
      return `
      <tr class="data-table-skeleton-row align-top max-sm:grid max-sm:grid-cols-[2.75rem_minmax(0,1fr)_2.75rem] ${dragging ? 'bg-primary-soft shadow-md' : reason && !isRetained ? 'bg-warning-soft' : ''}">
        ${handle}
        ${goalCell({ t, goal, extra, cls: 'max-sm:col-start-2 max-sm:row-start-1 max-sm:px-2 max-sm:pb-2' })}
        <td class="numeric hidden px-4 py-3 pt-5 text-muted-foreground sm:table-cell">${formatPercent(lang, recommended[index])}</td>
        <td class="py-3 pr-2 max-sm:col-start-2 max-sm:row-start-2 max-sm:flex max-sm:items-center max-sm:gap-3 max-sm:px-2 max-sm:pt-0">
          <span aria-hidden="true" class="text-xs text-muted-foreground sm:hidden">${t('Planned', 'Заплановано')}</span>
          <span class="relative block w-20">
            <input id="planned-${id}" type="text" inputmode="numeric" autocomplete="off" value="${value}" aria-label="${tx.planned}: ${ui.escape(goal.name)}" ${invalid ? `aria-invalid="true" aria-describedby="planned-${id}-error"` : ''} ${form.conflict ? 'disabled' : ''} class="${ui.input} numeric pr-7 text-right" />
            <span aria-hidden="true" class="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted-foreground">%</span>
          </span>
        </td>
        <td class="py-3 pr-2 max-sm:col-start-3 max-sm:row-start-1"><button type="button" aria-label="${t('Remove', 'Вилучити')}: ${ui.escape(goal.name)}" ${form.conflict ? 'disabled' : ''} class="${ui.button('ghost', 'icon', 'mt-0.5 text-muted-foreground')}">${ui.icon('x')}</button></td>
      </tr>`;
    };

    const pool = form.pool ? FOCUS_GOALS.filter((g) => form.pool.includes(g.id)) : FOCUS_GOALS;
    const options = pool
      .filter((g) => !ineligible(g) && !ids.includes(g.id))
      .map((g) => [g.id, `${g.name} — ${projectOf(g).name}`]);
    const addGoal =
      rows.length >= 100
        ? `<p class="hint-line">${ui.icon('info', 'mt-0.5 size-4')}<span>${t('This plan cannot take more goals. Remove one to add another.', 'До цього плану більше не можна додати цілей. Вилучіть одну, щоб додати іншу.')}</span></p>`
        : !options.length
          ? `<p class="hint-line">${ui.icon('info', 'mt-0.5 size-4')}<span>${form.noMoreHint ?? t('All your active goals are in the plan.', 'Усі ваші активні цілі вже в плані.')}</span></p>`
          : `<div class="flex w-full flex-col gap-1.5 sm:max-w-sm">
            <label for="add-goal" class="text-sm font-medium">${t('Add a goal', 'Додати ціль')}</label>
            ${select({ id: 'add-goal', options, placeholder: t('Choose an active goal', 'Оберіть активну ціль') })}
            <p class="text-xs text-muted-foreground">${t(`Goals selected: ${rows.length}. Only active goals of active projects are listed.`, `Обрано цілей: ${rows.length}. У списку лише активні цілі активних проєктів.`)}</p>
          </div>`;

    const status = !rows.length
      ? `<p class="hint-line">${ui.icon('info', 'mt-0.5 size-4')}<span>${t('Choose one or more goals and give each a share of your attention, from 1% to 100%.', 'Оберіть одну чи кілька цілей і призначте кожній частку уваги від 1% до 100%.')}</span></p>`
      : over
        ? `<p role="alert" class="notice-line border-destructive bg-card text-destructive">${ui.icon('circle-alert', 'mt-0.5 size-4')}<span>${t(`The total is ${formatPercent(lang, total)}. Reduce it to 100% or less to ${kind === 'edit' ? 'save' : 'confirm'} the plan.`, `Разом ${formatPercent(lang, total)}. Зменште до 100% або менше, щоб ${kind === 'edit' ? 'зберегти' : 'підтвердити'} план.`)}</span></p>`
        : blocked.length
          ? `<p role="alert" class="notice-line border-warning bg-warning-soft">${ui.icon('triangle-alert', 'mt-0.5 size-4 text-warning')}<span>${t(`${formatPlural('en', blocked.length, GOALS_COUNT)} can no longer be planned. Remove or replace ${blocked.length === 1 ? 'it' : 'them'} to confirm the plan.`, `${formatPlural('uk', blocked.length, GOALS_COUNT)} більше не можна планувати. Вилучіть або замініть, щоб підтвердити план.`)}</span></p>`
          : !allFilled
            ? `<p class="hint-line">${ui.icon('info', 'mt-0.5 size-4')}<span>${t('Enter the planned attention of every goal.', 'Введіть заплановану увагу для кожної цілі.')}</span></p>`
            : total < 100
              ? `<p role="status" class="notice-line border-warning bg-warning-soft">${ui.icon('triangle-alert', 'mt-0.5 size-4 text-warning')}<span>${t(`${formatPercent(lang, 100 - total)} of your attention is not allocated. You can ${kind === 'edit' ? 'save' : 'confirm'} the plan; it will be marked Needs Review.`, `${formatPercent(lang, 100 - total)} уваги не розподілено. План можна ${kind === 'edit' ? 'зберегти' : 'підтвердити'}; він матиме позначку «Потребує перегляду».`)}</span></p>`
              : `<p role="status" class="notice-line border-success bg-success-soft">${ui.icon('circle-check', 'mt-0.5 size-4 text-success')}<span>${t('Your attention is fully allocated.', 'Увагу розподілено повністю.')}</span></p>`;

    const conflict = form.conflict
      ? `<div role="alert" class="notice-line border-warning bg-warning-soft">${ui.icon('triangle-alert', 'mt-0.5 size-4 text-warning')}
          <div class="flex min-w-0 flex-1 flex-col gap-2"><p>${t('This plan was changed somewhere else and now has a newer version. Your changes were not saved.', 'Цей план змінено в іншому місці, і він має новішу версію. Ваші зміни не збережено.')}</p>
          <p><button type="button" class="${ui.button('outline', 'sm', 'px-3')}">${ui.icon('refresh-cw')}${t('Reload Current Plan', 'Завантажити поточний план')}</button></p></div></div>`
      : '';

    const submit = form.submitLabel ?? (kind === 'edit' ? tx.save : tx.confirm);
    const hint = (message) =>
      `<p class="hint-line sm:mr-auto sm:self-center">${ui.icon('info', 'mt-0.5 size-4')}<span>${message}</span></p>`;
    const unchangedHint = form.unchanged
      ? hint(t('Nothing has changed yet.', 'Ще нічого не змінено.'))
      : form.orderOnly
        ? hint(
            t(
              'Only the order changed. Saving it does not create a new version.',
              'Змінено лише порядок. Його збереження не створює нової версії.',
            ),
          )
        : '';
    return `
      <form novalidate class="flex flex-col gap-4">
        ${
          rows.length
            ? `<div class="overflow-hidden rounded-lg border border-border">
          <table class="data-table max-sm:block" aria-labelledby="plan-title">
            <thead class="max-sm:sr-only"><tr class="data-table-head">
              <th scope="col" class="w-11 pl-2"><span class="sr-only">${t('Order', 'Порядок')}</span></th>
              <th scope="col" class="px-4">${tx.goal}</th>
              <th scope="col" class="hidden w-28 px-4 sm:table-cell">${tx.expected}</th>
              <th scope="col" class="w-22 pr-2">${t('Planned', 'Заплановано')}</th>
              <th scope="col" class="w-11 pr-2"><span class="sr-only">${t('Actions', 'Дії')}</span></th>
            </tr></thead>
            <tbody class="max-sm:block">${rows.map(row).join('')}</tbody>
          </table>
        </div>
        <p id="reorder-help" class="sr-only">${t('Press Space or Enter to pick the goal up, the arrow keys to move it, Space or Enter to drop it, Escape to cancel.', 'Натисніть пробіл або Enter, щоб узяти ціль, стрілки — щоб перемістити, пробіл або Enter — щоб відпустити, Escape — щоб скасувати.')}</p>
        ${
          form.dragging
            ? `<p role="status" class="notice-line border-border bg-muted">${ui.icon('grip-vertical', 'mt-0.5 size-4')}<span>${t(`Moving "${ui.escape(goalOf(form.dragging).name)}": position ${ids.indexOf(form.dragging) + 1} of ${rows.length}. Use the arrow keys to move it, Space or Enter to drop it, Esc to cancel.`, `Переміщення «${ui.escape(goalOf(form.dragging).name)}»: позиція ${ids.indexOf(form.dragging) + 1} з ${rows.length}. Стрілки переміщують, пробіл або Enter відпускає, Esc скасовує.`)}</span></p>`
            : ''
        }`
            : ''
        }
        <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          ${addGoal}
          ${rows.length ? `<p role="status" class="text-sm whitespace-nowrap sm:pt-7 sm:text-right">${tx.total}: <span class="numeric text-base font-semibold ${over ? 'text-destructive' : ''}">${formatPercent(lang, total)}</span></p>` : ''}
        </div>
        ${status}
        ${rows.length ? `<p class="hint-line">${ui.icon('lightbulb', 'mt-0.5 size-4')}<span>${t('Expected is a recommendation from the priorities of the goals and their projects. It never changes your numbers.', 'Очікувана увага — це рекомендація за пріоритетами цілей та їхніх проєктів. Вона ніколи не змінює ваші числа.')}</span></p>` : ''}
        ${conflict}
        <div class="form-actions">
          ${form.backAction ?? ''}
          ${unchangedHint}
          ${cancelHref ? `<a href="${cancelHref}" class="${ui.button('outline')}">${tx.cancel}</a>` : ''}
          <button type="submit" ${canSubmit && !busy ? '' : 'aria-disabled="true"'} class="${ui.button()}">${busy ? ui.spinner() : ui.icon(kind === 'edit' ? 'save' : 'check')}${submit}</button>
        </div>
      </form>`;
  }

  /** A read-only snapshot: the Goals of a version with their Planned Attention and the total. */
  function snapshotTable({ t, lang, version, labelledby, link = true }) {
    const tx = text(t);
    const total = totalOf(version.rows);
    return `
      <div class="overflow-hidden rounded-lg border border-border">
        <table class="data-table" aria-labelledby="${labelledby}">
          <thead><tr class="data-table-head">
            <th scope="col" class="px-4">${tx.goal}</th>
            <th scope="col" class="w-24 px-4 text-right whitespace-nowrap sm:w-44"><span class="sm:hidden">${t('Planned', 'План')}</span><span class="hidden sm:inline">${tx.planned}</span></th>
          </tr></thead>
          <tbody>${version.rows
            .map(
              ([id, value]) => `
            <tr class="group data-table-row align-top">${goalCell({ t, goal: goalOf(id), link })}
              <td class="numeric px-4 py-3 text-right font-medium">${formatPercent(lang, value)}</td></tr>`,
            )
            .join('')}
          </tbody>
          <tfoot><tr class="bg-muted">
            <th scope="row" class="px-4 py-2.5 text-left font-medium">${tx.total}${total < 100 ? `<p class="data-table-figures font-normal">${t('Not allocated', 'Не розподілено')}: ${formatPercent(lang, 100 - total)}</p>` : ''}</th>
            <td class="numeric px-4 py-2.5 text-right font-semibold">${formatPercent(lang, total)}</td>
          </tr></tfoot>
        </table>
      </div>`;
  }

  // --- section: Weekly Plan ---------------------------------------------------------------------
  function planSection({ t, lang, view, query }) {
    const tx = text(t);
    const { versions = [] } = view;
    const current = versions.at(-1);
    const readOnly = view.kind === 'past' || view.kind === 'finalized';
    const heading = (badges = '', action = '') => `
      <div class="section-heading-row">
        <h2 id="plan-title" class="section-title flex flex-wrap items-center gap-x-3 gap-y-2">${t('Weekly Plan', 'Тижневий план')}${badges}</h2>
        ${action}
      </div>`;
    const draftBadge = `<span class="badge badge-neutral">${t('Draft · not saved', 'Чернетка · не збережено')}</span>`;

    if (view.mode === 'loading') {
      return `<section aria-labelledby="plan-title" aria-busy="true" class="card section-card">${heading()}
        <div class="flex flex-col gap-3">${['w-2/3', 'w-1/2', 'w-3/5'].map((w) => ui.skeleton(`h-10 ${w}`)).join('')}</div>
        <p role="status" class="sr-only">${t('Loading…', 'Завантаження…')}</p></section>`;
    }
    if (view.mode === 'error') {
      return `<section aria-labelledby="plan-title" class="card section-card">${heading()}${ui.stateBlock(
        {
          inline: true,
          icon: 'circle-alert',
          tone: 'bg-muted text-destructive',
          title: t("Couldn't load the weekly plan", 'Не вдалося завантажити тижневий план'),
          text: t(
            'Check your connection and try again.',
            'Перевірте зʼєднання та спробуйте ще раз.',
          ),
          action: `<button type="button" class="${ui.button('outline')}">${ui.icon('refresh-cw')}${t('Try again', 'Спробувати ще раз')}</button>`,
        },
      )}</section>`;
    }
    if (view.kind === 'beyond') {
      return `<section aria-labelledby="plan-title" class="card section-card">${heading()}${ui.stateBlock(
        {
          inline: true,
          icon: 'calendar-clock',
          title: t(
            'This week is not open for planning yet',
            'Цей тиждень ще не відкрито для планування',
          ),
          text: t(
            'You can plan the current week and up to 4 weeks ahead.',
            'Планувати можна поточний тиждень і до 4 тижнів наперед.',
          ),
          action: `<a href="#" class="${ui.button('outline')}">${ui.icon('calendar-check')}${t('Go to the current week', 'Перейти до поточного тижня')}</a>`,
        },
      )}</section>`;
    }
    if (view.mode === 'empty') {
      return `<section aria-labelledby="plan-title" class="card section-card">${heading()}${
        readOnly
          ? ui.stateBlock({
              inline: true,
              icon: 'calendar-x',
              title: t('No confirmed plan', 'Немає підтвердженого плану'),
              text: t(
                'No weekly plan was confirmed for this week. A plan cannot be added to a past week.',
                'Для цього тижня тижневий план не підтверджено. До минулого тижня план додати не можна.',
              ),
            })
          : ui.stateBlock({
              inline: true,
              icon: 'alarm-clock-check',
              title: t('No weekly plan yet', 'Тижневого плану ще немає'),
              text: t(
                'Choose one or more goals for this week and decide how much of your attention each one gets.',
                'Оберіть одну чи кілька цілей на цей тиждень і визначте, скільки уваги отримає кожна.',
              ),
              action: `<div class="-mx-6 flex flex-col justify-center gap-3 whitespace-nowrap xs:mx-0 xs:flex-row"><a href="${query({ state: view.createTo ?? 'draft-empty' })}" role="button" class="${ui.button()}">${ui.icon('plus')}${tx.create}</a>${view.carryOffer ? `<a href="${query({ state: 'carried' })}" role="button" class="${ui.button('outline')}">${ui.icon('copy')}${t('Carry Forward Last Plan', 'Перенести останній план')}</a>` : ''}</div>`,
            })
      }</section>`;
    }
    if (view.mode === 'draft') {
      const carried = view.form.kind === 'carried';
      const startEmpty = carried
        ? `<a href="${query({ state: 'carried-cleared' })}" role="button" class="${ui.button('outline', 'default', 'w-full xs:w-auto')}">${ui.icon('eraser')}${t('Start from Empty Plan', 'Почати з порожнього плану')}</a>`
        : '';
      return `<section aria-labelledby="plan-title" class="card section-card">
        ${heading(draftBadge, startEmpty)}
        ${
          carried
            ? ui.banner({
                title: t(
                  `Carried forward from ${weekLabel('en', view.carriedFrom)} (v${view.carriedVersion})`,
                  `Перенесено з ${weekLabel('uk', view.carriedFrom)} (v${view.carriedVersion})`,
                ),
                description: t(
                  'The goals and numbers of your last plan are filled in. Nothing is saved until you confirm the plan.',
                  'Цілі й числа вашого останнього плану вже заповнено. Нічого не зберігається, доки ви не підтвердите план.',
                ),
              })
            : ''
        }
        ${planForm({ t, lang, form: view.form, cancelHref: query({ state: view.cancelTo ?? 'empty' }) })}
      </section>`;
    }
    if (view.mode === 'edit') {
      return `<section aria-labelledby="plan-title" class="card section-card">
        ${heading(`<span class="badge badge-neutral">${t(`Editing v${current.number}`, `Редагування v${current.number}`)}</span>`)}
        <p class="text-sm text-muted-foreground">${t(`Saving a change of goals or numbers creates version ${current.number + 1}; version ${current.number} and the Original Plan stay as they are. A new order alone is saved without a new version.`, `Збереження зміни цілей або чисел створить версію ${current.number + 1}; версія ${current.number} і початковий план залишаться без змін. Сам лише новий порядок зберігається без нової версії.`)}</p>
        ${planForm({ t, lang, form: { ...view.form, kind: 'edit' }, cancelHref: query({ state: view.cancelTo ?? 'confirmed' }) })}
      </section>`;
    }
    // confirmed
    const total = totalOf(current.rows);
    const sole = versions.length === 1;
    const badges = `<span class="badge badge-accent numeric">${sole ? t('Original · Current v1', 'Початковий · Поточний v1') : `${tx.current} v${current.number}`}</span>${total < 100 ? needsReviewBadge(t) : ''}`;
    const retainedWarning = current.rows.some(([id]) => ineligible(goalOf(id)))
      ? `<p class="hint-line">${ui.icon('triangle-alert', 'mt-0.5 size-4 text-warning')}<span>${t('A goal of this plan is no longer active. It stays in the plan as it was confirmed.', 'Одна з цілей цього плану більше не активна. Вона залишається в плані, як його було підтверджено.')}</span></p>`
      : '';
    return `<section aria-labelledby="plan-title" class="card section-card">
      ${heading(badges, readOnly ? '' : `<a href="${view.hrefs?.edit ?? query({ state: 'edit' })}" role="button" class="${ui.button('outline', 'default', 'w-full xs:w-auto')}">${ui.icon('pencil')}${tx.edit}</a>`)}
      <p class="text-sm text-muted-foreground">${t('Confirmed', 'Підтверджено')} <time datetime="${current.at}" class="numeric">${formatDateTime(lang, current.at)}</time>${sole ? '' : ` · ${t('Original Plan v1 is kept in Version History', 'Початковий план v1 збережено в історії версій')}`}</p>
      ${snapshotTable({ t, lang, version: current, labelledby: 'plan-title' })}
      ${retainedWarning}
    </section>`;
  }

  // --- section: Planned vs Actual ---------------------------------------------------------------
  /** view.compare: 'current' | 'original'; view.minutes: { goalId: minutes } or {} for no time. */
  function comparisonSection({ t, lang, view, query }) {
    const tx = text(t);
    const { versions } = view;
    const version = view.compare === 'original' ? versions[0] : versions.at(-1);
    const minutes = view.minutes ?? MINUTES;
    const tracked = Object.values(minutes).reduce((a, b) => a + b, 0);
    const title = `<h2 id="compare-title" class="section-title">${t('Planned vs Actual', 'Заплановано й фактично')}</h2>`;
    const pills =
      versions.length > 1
        ? `<div role="group" aria-label="${t('Plan version to compare', 'Версія плану для порівняння')}" class="flex flex-wrap gap-2">
            ${ui.pill({ href: view.hrefs?.compare ?? query({ state: 'compare' }), label: `${tx.current} v${versions.at(-1).number}`, selected: view.compare !== 'original' })}
            ${ui.pill({ href: view.hrefs?.compareOriginal ?? query({ state: 'compare-original' }), label: `${tx.original} v1`, selected: view.compare === 'original' })}
          </div>`
        : '';
    if (!tracked) {
      return `<section aria-labelledby="compare-title" class="card section-card">
        <div class="section-heading-row">${title}${pills}</div>
        ${ui.stateBlock({
          inline: true,
          icon: 'chart-no-axes-column',
          title: t('No actual data', 'Немає фактичних даних'),
          text: t(
            'No time is recorded for this week yet, so there is nothing to compare with the plan.',
            'За цей тиждень ще не записано часу, тож порівнювати з планом нічого.',
          ),
          action:
            view.kind === 'current'
              ? `<a href="#" class="link inline-flex items-center gap-1 text-sm">${t('Go to Contributions', 'Перейти до Внесків')}${ui.icon('arrow-right')}</a>`
              : '',
        })}
      </section>`;
    }
    const plannedIds = version.rows.map(([id]) => id);
    const outsideIds = Object.keys(minutes).filter((id) => !plannedIds.includes(id));
    const allIds = [...plannedIds, ...outsideIds];
    // BR-026: from exact minutes, shown to one decimal; no row is adjusted to reach 100.0%.
    const exact = (time) => (time / tracked) * 100;
    const share = (id) => exact(minutes[id] ?? 0);
    const unplanned = exact(outsideIds.reduce((sum, id) => sum + minutes[id], 0));
    const formatShare = (value) =>
      new Intl.NumberFormat(TAG[lang], {
        style: 'percent',
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      }).format(value / 100);
    const bar = (value) =>
      `<progress max="100" value="${value}" aria-hidden="true" class="progress-bar progress-bar-sm hidden w-24 md:block"></progress>`;
    /** Owner, 2026-12-15: a share that is not zero and rounds to 0.0% reads "<0.1%". */
    const shown = (value, time) =>
      time > 0 && value < 0.05 ? `&lt;${formatShare(0.1)}` : formatShare(value);
    const actualCell = (value, time) => `
      <td class="px-4 py-3 text-right">
        <span class="flex items-center justify-end gap-3">${bar(value)}<span class="numeric w-14 font-medium whitespace-nowrap">${shown(value, time)}</span></span>
        <p class="data-table-figures">${formatDuration(t, time)}</p>
      </td>`;
    /** Below sm the Planned column is this line under the Goal. */
    const plannedLine = (value) =>
      `<p class="data-table-figures mt-0.5 sm:hidden">${t('Planned', 'Заплановано')}: ${value}</p>`;
    const row = ([id, planned]) => `
      <tr class="group data-table-row align-top">${goalCell({ t, goal: goalOf(id), link: true, extra: plannedLine(formatPercent(lang, planned)) })}
        <td class="numeric hidden px-4 py-3 text-right sm:table-cell">${formatPercent(lang, planned)}</td>
        ${actualCell(share(id), minutes[id] ?? 0)}
      </tr>`;
    const outsideMinutes = outsideIds.reduce((sum, id) => sum + minutes[id], 0);
    const notPlanned = t('Not planned', 'Не заплановано');
    const unplannedRow = `
      <tr class="group data-table-row align-top">
        <th scope="row" class="px-4 py-3 text-left font-normal">
          <span class="flex items-start gap-1.5 font-medium">${ui.icon('zap', 'mt-0.5 size-4 text-muted-foreground')}<span class="min-w-0 wrap-anywhere">${t('Unplanned Attention', 'Незапланована увага')}</span></span>
          ${
            outsideIds.length
              ? `<ul class="mt-1 flex flex-col gap-0.5">${outsideIds
                  .map(
                    (id) =>
                      `<li class="data-table-meta"><a href="#" class="link">${ui.escape(goalOf(id).name)}</a> · <span class="numeric">${shown(share(id), minutes[id])} · ${formatDuration(t, minutes[id])}</span></li>`,
                  )
                  .join('')}</ul>`
              : `<p class="data-table-meta">${t('All recorded time went to the goals of this plan.', 'Увесь записаний час пішов на цілі цього плану.')}</p>`
          }
        </th>
        <td class="hidden px-4 py-3 text-right text-muted-foreground sm:table-cell"><span aria-hidden="true">—</span><span class="sr-only">${notPlanned}</span></td>
        ${actualCell(unplanned, outsideMinutes)}
      </tr>`;
    const plannedTotal = totalOf(version.rows);
    return `<section aria-labelledby="compare-title" class="card section-card">
      <div class="section-heading-row">${title}${pills}</div>
      <p class="text-sm text-muted-foreground">${t(`Actual attention is each goal's share of all the time recorded this week in Contributions, compared with version ${version.number} of the plan.`, `Фактична увага — це частка кожної цілі в усьому часі, записаному цього тижня у Внесках, порівняно з версією ${version.number} плану.`)}</p>
      <div class="overflow-hidden rounded-lg border border-border">
        <table class="data-table" aria-labelledby="compare-title">
          <thead><tr class="data-table-head">
            <th scope="col" class="px-4">${tx.goal}</th>
            <th scope="col" class="hidden w-32 px-4 text-right whitespace-nowrap sm:table-cell">${t('Planned', 'Заплановано')} <span class="numeric">(v${version.number})</span></th>
            <th scope="col" class="w-24 px-4 text-right sm:w-28 md:w-56">${tx.actual}</th>
          </tr></thead>
          <tbody>${version.rows.map(row).join('')}${unplannedRow}</tbody>
          <tfoot><tr class="bg-muted">
            <th scope="row" class="px-4 py-2.5 text-left font-medium">${tx.total}<p class="data-table-figures font-normal sm:hidden">${t('Planned', 'Заплановано')}: ${formatPercent(lang, plannedTotal)}</p></th>
            <td class="numeric hidden px-4 py-2.5 text-right font-semibold sm:table-cell">${formatPercent(lang, plannedTotal)}</td>
            <td class="px-4 py-2.5 text-right"><span class="relative inline-flex items-center justify-end gap-1"><button type="button" aria-label="${t('About rounding', 'Про округлення')}" aria-describedby="${view.tooltip ? 'rounding-tip' : ''}" class="${ui.button('ghost', 'iconSm', 'text-muted-foreground')}">${ui.icon('info', 'size-4')}</button><span class="numeric font-semibold">${formatShare(100)}</span>${view.tooltip ? `<span id="rounding-tip" role="tooltip" class="absolute right-0 bottom-full z-20 mb-1 w-56 rounded-md bg-foreground px-3 py-2 text-left text-xs font-normal text-background shadow-md">${t('Percentages are rounded for display; totals are calculated from exact tracked minutes.', 'Відсотки округлено для показу; підсумки обчислено з точних записаних хвилин.')}</span>` : ''}</span><p class="data-table-figures">${formatDuration(t, tracked)}</p></td>
          </tr></tfoot>
        </table>
      </div>
    </section>`;
  }

  // --- section: Version History -----------------------------------------------------------------
  function historySection({ t, lang, view, query }) {
    const tx = text(t);
    const { versions } = view;
    const last = versions.at(-1).number;
    const selected = versions.find((v) => v.number === view.selectedVersion);
    const labels = (v) =>
      `${v.number === 1 ? `<span class="badge badge-neutral">${tx.original}</span>` : ''}${v.number === last ? `<span class="badge badge-accent">${tx.current}</span>` : ''}`;
    const row = (v) => {
      const total = totalOf(v.rows);
      const isSelected = selected?.number === v.number;
      return `
      <tr class="group data-table-row align-top ${isSelected ? 'bg-muted' : ''}">
        <th scope="row" class="px-4 py-3 text-left font-normal">
          <span class="data-table-tags"><span class="numeric font-medium">${t('Version', 'Версія')} ${v.number}</span>${labels(v)}</span>
          <p class="data-table-meta sm:hidden"><time datetime="${v.at}" class="numeric">${formatDateTime(lang, v.at)}</time></p>
          <p class="data-table-figures md:hidden">${formatPlural(lang, v.rows.length, GOALS_COUNT)} · ${formatPercent(lang, total)}</p>
        </th>
        <td class="hidden px-4 py-3 whitespace-nowrap sm:table-cell"><time datetime="${v.at}" class="numeric">${formatDateTime(lang, v.at)}</time></td>
        <td class="numeric hidden px-4 py-3 md:table-cell">${v.rows.length}</td>
        <td class="hidden px-4 py-3 md:table-cell"><span class="data-table-tags"><span class="numeric">${formatPercent(lang, total)}</span>${total < 100 ? needsReviewBadge(t) : ''}</span></td>
        <td class="py-3 pr-4 text-right"><a href="${isSelected ? (view.hrefs?.history ?? query({ state: 'history' })) : (view.hrefs?.snapshot?.(v.number) ?? query({ state: `snapshot-v${v.number}` }))}" aria-expanded="${isSelected}" aria-controls="snapshot" class="link text-sm whitespace-nowrap">${isSelected ? t('Hide', 'Сховати') : t('View', 'Показати')}<span class="sr-only"> ${t('version', 'версію')} ${v.number}</span></a></td>
      </tr>`;
    };
    return `<section aria-labelledby="history-title" class="card section-card">
      <div class="split-row">
        <h2 id="history-title" class="section-title">${t('Version History', 'Історія версій')}</h2>
        <p class="numeric text-sm text-muted-foreground">${formatPlural(lang, versions.length, { en: { one: '{count} version', other: '{count} versions' }, uk: { one: '{count} версія', few: '{count} версії', many: '{count} версій', other: '{count} версії' } })}</p>
      </div>
      <div class="overflow-hidden rounded-lg border border-border">
        <table class="data-table" aria-labelledby="history-title">
          <thead><tr class="data-table-head">
            <th scope="col" class="px-4">${t('Version', 'Версія')}</th>
            <th scope="col" class="hidden px-4 sm:table-cell">${t('Confirmed', 'Підтверджено')}</th>
            <th scope="col" class="hidden w-20 px-4 md:table-cell">${t('Goals', 'Цілі')}</th>
            <th scope="col" class="hidden px-4 md:table-cell">${tx.total}</th>
            <th scope="col" class="w-24 pr-4"><span class="sr-only">${t('Actions', 'Дії')}</span></th>
          </tr></thead>
          <tbody>${[...versions].reverse().map(row).join('')}</tbody>
        </table>
      </div>
      ${
        selected
          ? `<div id="snapshot" class="flex flex-col gap-3 rounded-lg bg-muted p-4">
              <div class="split-row">
                <h3 id="snapshot-title" class="text-sm font-semibold">${t(`Version ${selected.number} — read-only snapshot`, `Версія ${selected.number} — знімок лише для перегляду`)}</h3>
                <p class="inline-flex items-center gap-1.5 text-sm text-muted-foreground">${ui.icon('lock', 'size-3.5')}<time datetime="${selected.at}" class="numeric">${formatDateTime(lang, selected.at)}</time></p>
              </div>
              <div class="rounded-lg bg-card">${snapshotTable({ t, lang, version: selected, labelledby: 'snapshot-title' })}</div>
            </div>`
          : ''
      }
    </section>`;
  }

  // --- the page ---------------------------------------------------------------------------------
  const TABS = [
    ['plan', 'Plan', 'План'],
    ['comparison', 'Comparison', 'Порівняння'],
    ['history', 'History', 'Історія'],
  ];
  /** Comparison or History of a week that has no confirmed plan. */
  const noPlanTab = ({ t, view, tab }) => {
    const past = view.kind === 'past' || view.kind === 'finalized';
    const id = `${tab}-title`;
    const title =
      tab === 'comparison'
        ? t('Planned vs Actual', 'Заплановано й фактично')
        : t('Version History', 'Історія версій');
    return `<section aria-labelledby="${id}" class="card section-card">
      <h2 id="${id}" class="section-title">${title}</h2>
      ${ui.stateBlock({
        inline: true,
        icon: tab === 'comparison' ? 'chart-no-axes-column' : 'history',
        title: t('No confirmed plan', 'Немає підтвердженого плану'),
        text: past
          ? t(
              'No weekly plan was confirmed for this week, so there is nothing to show here.',
              'Для цього тижня тижневий план не підтверджено, тож показати тут нічого.',
            )
          : tab === 'comparison'
            ? t(
                'Confirm a weekly plan to compare it with the time you record.',
                'Підтвердіть тижневий план, щоб порівняти його із записаним часом.',
              )
            : t(
                'Versions appear here after you confirm a weekly plan.',
                'Версії зʼявляться тут після підтвердження тижневого плану.',
              ),
        action: past
          ? ''
          : `<a href="${view.tabs?.plan ?? '#'}" class="link inline-flex items-center gap-1 text-sm">${t('Go to Plan', 'Перейти до плану')}${ui.icon('arrow-right')}</a>`,
      })}
    </section>`;
  };

  /**
   * view: { week, tab: 'plan' | 'comparison' | 'history', tabs: { plan, comparison, history } (hrefs),
   *         mode: 'loading' | 'error' | 'empty' | 'draft' | 'confirmed' | 'edit',
   *         form, versions, compare, minutes, selectedVersion, carriedFrom, carriedVersion,
   *         carryOffer, picker, toast, dialog: 'unsaved' }
   */
  function page({ t, lang, query, view }) {
    const kind = KIND[view.week];
    const tab = view.tab ?? 'plan';
    const full = { ...view, kind };
    const hasPlan = (view.versions ?? []).length > 0;
    const pastBanner =
      kind === 'finalized'
        ? ui.banner({
            title: t('This week is finalized', 'Цей тиждень фіналізовано'),
            description: t(
              'The weekly plan, its versions and the recorded time of this week are locked and cannot be changed.',
              'Тижневий план, його версії та записаний час цього тижня заблоковано, їх не можна змінити.',
            ),
          })
        : kind === 'past'
          ? ui.banner({
              title: t('This is a past week', 'Це минулий тиждень'),
              description: t(
                'The weekly plan is read-only. The week is not finalized yet, so its time can still be corrected in Contributions.',
                'Тижневий план доступний лише для перегляду. Тиждень ще не фіналізовано, тож його час можна виправити у Внесках.',
              ),
              // EPIC-08 §11: the link EPIC-06 left to Reflection.
              action: `<a href="../epic-08-weekly-reflection/02-reflection-week.html?state=review&lang=${lang}" class="link">${t('Review and finalize this week', 'Переглянути й фіналізувати цей тиждень')}</a>`,
            })
          : '';
    const tabLink = ([id, en, uk]) =>
      `<a href="${view.tabs?.[id] ?? '#'}" ${id === tab ? 'aria-current="page"' : ''} class="focus-ring -mb-px inline-flex h-10 items-center rounded-t-md border-b-2 px-3 text-sm whitespace-nowrap ${
        id === tab
          ? 'border-primary font-medium text-primary'
          : 'border-transparent text-muted-foreground hover:text-foreground'
      }">${t(en, uk)}</a>`;
    const content =
      tab === 'plan'
        ? planSection({ t, lang, view: full, query })
        : !hasPlan
          ? noPlanTab({ t, view: full, tab })
          : tab === 'comparison'
            ? comparisonSection({ t, lang, view: full, query })
            : historySection({ t, lang, view: full, query });
    return `
      <div class="page-column">
        ${ui.pageHeader({
          title: t('Weekly Focus', 'Тижневий фокус'),
          badges: weekBadge(t, kind),
          subtitle: t(
            'Choose where your attention goes this week and compare it with the time you record.',
            'Оберіть, куди піде ваша увага цього тижня, і порівняйте це із записаним часом.',
          ),
          actions: weekNav({ t, lang, week: view.week, kind, open: view.picker }),
        })}
        ${pastBanner}
        <nav aria-label="${t('Weekly Focus sections', 'Розділи тижневого фокусу')}" class="flex gap-1 border-b border-border">${TABS.map(tabLink).join('')}</nav>
        ${content}
      </div>
      ${view.toast ? ui.toast({ title: t("Couldn't save the weekly plan", 'Не вдалося зберегти тижневий план'), description: t('Your numbers are kept. Try again.', 'Ваші числа збережено у формі. Спробуйте ще раз.'), close: t('Close', 'Закрити') }) : ''}
      ${view.dialog === 'unsaved' ? ui.unsavedChangesDialog({ t, stayHref: query({ state: view.stayTo }), discardHref: query({ state: view.discardTo }) }) : ''}`;
  }

  window.WeeklyFocus = { WEEKS, V1, V2, MINUTES, page, planForm, weekLabel, expected };
})();
