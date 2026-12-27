/*
 * Pieces the EPIC-08 mockup pages share: the overview of past weeks (/reflection) and the one
 * week page (/reflection?week=<Monday>) with its sections — Summary, Attention Comparison,
 * Goal Progress, Your Reflection — and the finalization. Summary and Attention Comparison are
 * the Dashboard's own (EPIC-08 §5.1: no competing formula). Loaded after
 * ../epic-02-projects/projects.js, ../epic-03-goals/goals.js,
 * ../epic-04-contributions/contributions.js, ../epic-06-weekly-focus/weekly-focus.js and
 * ../epic-07-alignment-dashboard/dashboard.js.
 */
(() => {
  const { ui } = window.Mockup;
  const { PROJECTS } = window.Projects;
  const { GOALS, formatDate, formatPercent, statusBadge, archivedBadge, loadMore } = window.Goals;
  const { formatDuration } = window.Contributions;
  const { WEEKS, weekLabel } = window.WeeklyFocus;
  const { model, summary, comparison } = window.Dashboard;

  // Today is Saturday 2026-11-28 (the EPIC-04 sample data): the current week is Nov 23 – 29 and
  // is never listed. The account was created on Wed, Oct 7, so the first week of use is Oct 5.
  const WEEK = WEEKS.past; // 2026-11-16, past and not finalized
  const FIRST_WEEK_ENDS = '2026-11-29';
  /** [Monday, the instant it was finalized in the timezone of the week, or null]. */
  const PAST_WEEKS = [
    ['2026-11-16', null],
    ['2026-11-09', '2026-11-17T18:24'],
    ['2026-11-02', null],
    ['2026-10-26', '2026-11-03T08:05'],
    ['2026-10-19', '2026-10-27T21:40'],
    ['2026-10-12', null],
    ['2026-10-05', '2026-10-12T09:15'],
  ];

  // The plan of the reviewed week: v1 is the Original, v2 the Current Plan.
  const V1 = {
    number: 1,
    rows: [
      ['g101', 60],
      ['g104', 30],
      ['g105', 10],
    ],
  };
  const V2 = {
    number: 2,
    rows: [
      ['g101', 50],
      ['g104', 30],
      ['g105', 10],
      ['g102', 10],
    ],
  };
  /** Contribution minutes of the reviewed week by Goal. */
  const MINUTES = { g101: 420, g104: 150, g102: 90 };
  /**
   * Historical progress by Goal: [the last Progress Event before the week start, the last one
   * before the week end]. g105 has no Event inside the week, so End carries Start (D30); g102
   * went down (D15). None of them is the Goal's progress today.
   */
  const PROGRESS = { g101: [80, 100], g104: [30, 45], g105: [20, 20], g102: [50, 40] };
  const ANSWERS = [
    [
      'The portfolio site went live on Thursday, two days earlier than I planned.',
      'Сайт-портфоліо запрацював у четвер, на два дні раніше, ніж я планувала.',
    ],
    [
      'I read nothing this week: the launch took every free evening.',
      'Цього тижня я нічого не прочитала: запуск забрав усі вільні вечори.',
    ],
    ['', ''],
  ];

  const goalOf = (id) => GOALS.find((goal) => goal.id === id);
  const projectOf = (goal) => PROJECTS.find((project) => project.id === goal.projectId);
  const TAG = { en: 'en-US', uk: 'uk-UA' };
  const formatDateTime = (lang, at) =>
    new Intl.DateTimeFormat(TAG[lang], {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'UTC',
    }).format(new Date(at + ':00Z'));
  const formatCount = (lang, value) => new Intl.NumberFormat(TAG[lang]).format(value);
  /** A change of progress in percentage points: "+15 pp", "−10 pp", "0 pp". */
  const formatChange = (t, lang, value) =>
    new Intl.NumberFormat(TAG[lang], { signDisplay: 'exceptZero' })
      .format(value)
      .replace('-', '−') +
    ' ' +
    t('pp', 'в. п.');

  const STATUS = {
    pending: ['badge-warning', 'hourglass', 'Pending Reflection', 'Очікує рефлексії'],
    finalized: ['badge-neutral', 'lock', 'Finalized', 'Фіналізовано'],
  };
  const statusOf = (finalizedAt) => (finalizedAt ? 'finalized' : 'pending');
  const weekStatus = (t, status) => {
    const [tone, icon, en, uk] = STATUS[status];
    return (
      '<span class="badge ' +
      tone +
      ' whitespace-nowrap">' +
      ui.icon(icon, 'size-3') +
      t(en, uk) +
      '</span>'
    );
  };
  const TITLE = ['Weekly Reflection', 'Тижнева рефлексія'];
  const retry = (t) =>
    '<a href="#" class="' +
    ui.button() +
    '">' +
    ui.icon('rotate-cw') +
    t('Try again', 'Спробувати знову') +
    '</a>';

  // --- 01, 16: the overview ----------------------------------------------------------------------
  /**
   * view: { weeks: number shown, more: 'more' | 'loading-more' | 'more-error',
   *         load: 'loading' | 'error', empty: true, weekHref(monday, status) }
   */
  function overview({ t, lang, view }) {
    const header = ui.pageHeader({
      title: t(...TITLE),
      subtitle: t(
        'Review a past week, write your reflection and finalize it.',
        'Перегляньте минулий тиждень, запишіть рефлексію та фіналізуйте його.',
      ),
    });
    const wrap = (body) => '<div class="page-column">' + header + body + '</div>';
    if (view.load === 'error')
      return wrap(
        ui.stateBlock({
          icon: 'circle-alert',
          tone: 'bg-muted text-destructive',
          title: t('The weeks could not be loaded', 'Не вдалося завантажити тижні'),
          text: t(
            'Check your connection and try again.',
            'Перевірте з’єднання та спробуйте знову.',
          ),
          action: retry(t),
        }),
      );
    if (view.empty)
      return wrap(
        ui.stateBlock({
          icon: 'calendar-clock',
          title: t('No week to reflect on yet', 'Ще немає тижня для рефлексії'),
          text: t(
            'Your first week ends on ' +
              formatDate('en', FIRST_WEEK_ENDS) +
              '. Its reflection will appear here after that.',
            'Ваш перший тиждень завершується ' +
              formatDate('uk', FIRST_WEEK_ENDS) +
              ', після чого тут з’явиться його рефлексія.',
          ),
        }),
      );
    const head =
      '<thead><tr class="data-table-head"><th scope="col" class="px-4">' +
      t('Week', 'Тиждень') +
      '</th><th scope="col" class="hidden w-48 px-4 sm:table-cell">' +
      t('Status', 'Статус') +
      '</th><th scope="col" class="hidden w-56 px-4 md:table-cell">' +
      t('Finalized', 'Фіналізовано') +
      '</th></tr></thead>';
    const skeletonRow =
      '<tr class="data-table-skeleton-row"><td class="px-4 py-3">' +
      ui.skeleton('h-4 w-36') +
      '</td><td class="hidden px-4 py-3 sm:table-cell">' +
      ui.skeleton('h-5 w-32') +
      '</td><td class="hidden px-4 py-3 md:table-cell">' +
      ui.skeleton('h-4 w-40') +
      '</td></tr>';
    const row = ([monday, finalizedAt]) => {
      const status = statusOf(finalizedAt);
      const at = finalizedAt ? formatDateTime(lang, finalizedAt) : '';
      return (
        '<tr class="group data-table-row align-top"><th scope="row" class="px-4 py-3 text-left font-normal"><a href="' +
        view.weekHref(monday, status) +
        '" class="link numeric font-medium">' +
        weekLabel(lang, monday) +
        '</a><p class="mt-1 sm:hidden">' +
        weekStatus(t, status) +
        '</p>' +
        (at ? '<p class="data-table-meta numeric md:hidden">' + at + '</p>' : '') +
        '</th><td class="hidden px-4 py-3 sm:table-cell">' +
        weekStatus(t, status) +
        '</td><td class="numeric hidden px-4 py-3 text-muted-foreground md:table-cell">' +
        (at ||
          '<span aria-hidden="true">—</span><span class="sr-only">' +
            t('Not finalized', 'Не фіналізовано') +
            '</span>') +
        '</td></tr>'
      );
    };
    const loading = view.load === 'loading';
    return wrap(
      (loading
        ? '<p role="status" class="sr-only">' +
          t('Loading the weeks', 'Завантаження тижнів') +
          '</p>'
        : '<p class="hint-line">' +
          ui.icon('info', 'line-icon') +
          t(
            'Weeks can be finalized in any order. A pending week does not block your current week.',
            'Тижні можна фіналізувати в будь-якому порядку. Тиждень, що очікує рефлексії, не блокує поточний.',
          ) +
          '</p>') +
        '<div class="card data-table-card"><table class="data-table" aria-label="' +
        t('Past weeks', 'Минулі тижні') +
        '">' +
        head +
        '<tbody>' +
        (loading
          ? [1, 2, 3, 4].map(() => skeletonRow).join('')
          : PAST_WEEKS.slice(0, view.weeks ?? PAST_WEEKS.length)
              .map(row)
              .join('')) +
        '</tbody></table></div>' +
        (loading ? '' : loadMore({ t, state: view.more, kind: ['weeks', 'тижнів'] })),
    );
  }

  // --- Weekly Attention: recorded time by day and Goal (owner, 2026-12-25) -----------------------
  // The product draws the chart with Recharts; the mockup draws the same marks in plain HTML.
  // Categorical colours in a fixed order, validated for colour-vision deficiency on the card
  // surface; a ninth Goal is not given a generated colour (the note of the state).
  const SERIES = [
    '#257de0',
    '#f47230',
    '#00b894',
    '#f2a600',
    '#ee7fac',
    '#008a17',
    '#6a4ce2',
    '#ec4647',
  ];
  /** One hue, light to dark: [background, text class] for a cell by its share of the largest. */
  const HEAT = [
    ['#cce3fd', 'text-foreground'],
    ['#9dc8f7', 'text-foreground'],
    ['#6aabf1', 'text-foreground'],
    ['#2370cd', 'text-white'],
    ['#0f4a96', 'text-white'],
  ];
  /** How a Goal's minutes of the week fall on Monday…Sunday in the sample data. */
  const DAY_PATTERN = {
    g101: [6, 4, 8, 3, 5, 2, 0],
    g104: [2, 0, 3, 2, 3, 0, 0],
    g102: [0, 1, 0, 0, 0, 1, 1],
  };
  const byDay = (id, total) => {
    const pattern = DAY_PATTERN[id];
    const sum = pattern.reduce((a, b) => a + b, 0);
    const days = pattern.map((weight) => Math.round((total * weight) / sum / 5) * 5);
    const largest = days.indexOf(Math.max(...days));
    days[largest] += total - days.reduce((a, b) => a + b, 0);
    return days;
  };
  const weekdays = (lang) =>
    [0, 1, 2, 3, 4, 5, 6].map((offset) => {
      const date = new Date(WEEK + 'T00:00:00Z');
      date.setUTCDate(date.getUTCDate() + offset);
      const format = (weekday) =>
        new Intl.DateTimeFormat(TAG[lang], { weekday, timeZone: 'UTC' }).format(date);
      return { short: format('short'), long: format('long') };
    });

  /** view.attention: 'goal' (By goal) | otherwise By day; view.hidden: Goal ids filtered out. */
  function weeklyAttention({ t, lang, view, data }) {
    if (!data.tracked) return '';
    // The colour belongs to the Goal: the order is the plan's, then the Goals outside it.
    const ids = [...data.rows.map((row) => row.id), ...data.outside.map((item) => item.id)].filter(
      (id) => data.minutes[id],
    );
    const series = ids.map((id, index) => ({
      id,
      name: goalOf(id).name,
      color: SERIES[index],
      days: byDay(id, data.minutes[id]),
      shown: !(view.hidden ?? []).includes(id),
    }));
    const shown = series.filter((item) => item.shown);
    const days = weekdays(lang);
    const grid = view.attention === 'goal';
    const hrefs = view.hrefs ?? {};
    const mode =
      '<div role="group" aria-label="' +
      t('View', 'Вигляд') +
      '" class="flex flex-wrap gap-2">' +
      ui.pill({ href: hrefs.byDay ?? '#', label: t('By day', 'За днями'), selected: !grid }) +
      ui.pill({ href: hrefs.byGoal ?? '#', label: t('By goal', 'За цілями'), selected: grid }) +
      '</div>';

    // By day: one stacked bar per day, a segment per Goal, a 2 px gap between segments.
    const HEIGHT = 208;
    const totals = days.map((_, day) => shown.reduce((sum, item) => sum + item.days[day], 0));
    const hours = Math.max(1, Math.ceil(Math.max(...totals) / 60));
    const step = Math.ceil(hours / 4);
    const top = Math.ceil(hours / step) * step;
    const ticks = Array.from({ length: top / step + 1 }, (_, index) => index * step);
    const px = (minutes) => (minutes / (top * 60)) * HEIGHT;
    const tick = (hour) =>
      '<span class="absolute right-0 left-0 flex items-center" style="bottom:' +
      px(hour * 60) +
      'px"><span class="numeric w-11 shrink-0 translate-y-1/2 pr-2 text-right text-xs whitespace-nowrap text-muted-foreground">' +
      (hour ? formatDuration(t, hour * 60) : '0') +
      '</span><span class="h-px flex-1 ' +
      (hour ? 'bg-border' : 'bg-input') +
      '"></span></span>';
    const tip = (day) =>
      '<span role="tooltip" class="absolute top-0 z-20 flex w-48 flex-col gap-1 sm:w-56 ' +
      (day < 4 ? 'right-0' : 'left-11') +
      '  rounded-md border border-border bg-card p-3 text-left text-xs shadow-md"><span class="text-sm font-medium">' +
      days[day].long +
      '</span>' +
      shown
        .filter((item) => item.days[day])
        .map(
          (item) =>
            '<span class="flex items-start gap-2"><span aria-hidden="true" class="mt-1 size-2 shrink-0 rounded-full" style="background:' +
            item.color +
            '"></span><span class="min-w-0 flex-1 wrap-anywhere">' +
            ui.escape(item.name) +
            '</span><span class="numeric whitespace-nowrap">' +
            formatDuration(t, item.days[day]) +
            '</span></span>',
        )
        .join('') +
      '<span class="mt-1 flex justify-between border-t border-border pt-1 font-medium"><span>' +
      t('Total', 'Усього') +
      '</span><span class="numeric">' +
      formatDuration(t, totals[day]) +
      '</span></span></span>';
    const bar = (_, day) => {
      const parts = shown.filter((item) => item.days[day]);
      return (
        '<li class="relative flex flex-1 flex-col items-center justify-end"><span class="sr-only">' +
        days[day].long +
        ': ' +
        formatDuration(t, totals[day]) +
        '</span><span aria-hidden="true" class="flex w-6 flex-col-reverse gap-0.5 overflow-hidden rounded-t-sm sm:w-7">' +
        parts
          .map(
            (item) =>
              '<span style="height:' +
              Math.max(px(item.days[day]) - 2, 2) +
              'px;background:' +
              item.color +
              '"></span>',
          )
          .join('') +
        '</span>' +
        '</li>'
      );
    };
    const chart =
      '<div><div class="relative" style="height:' +
      (HEIGHT + 12) +
      'px">' +
      ticks.map(tick).join('') +
      '<ul class="absolute inset-y-0 right-0 left-11 flex items-end" style="top:12px">' +
      days.map(bar).join('') +
      '</ul>' +
      (view.tooltip == null ? '' : tip(view.tooltip)) +
      '</div><ul aria-hidden="true" class="mt-2 flex pl-11 text-xs text-muted-foreground">' +
      days.map((day) => '<li class="flex-1 text-center">' + day.short + '</li>').join('') +
      '</ul></div>';

    // By goal: a grid of Goals and days, the minutes of a cell also as a step of one hue.
    const largest = Math.max(...shown.flatMap((item) => item.days), 1);
    const cell = (item) => (minutes, day) => {
      const [background, ink] =
        HEAT[Math.min(HEAT.length - 1, Math.floor((minutes / largest) * HEAT.length))];
      return (
        '<span role="cell" aria-label="' +
        days[day].long +
        ': ' +
        formatDuration(t, minutes) +
        '" class="numeric flex h-9 items-center justify-center rounded-md text-sm ' +
        (minutes ? 'font-medium ' + ink : 'bg-muted text-muted-foreground') +
        '"' +
        (minutes ? ' style="background:' + background + '"' : '') +
        '>' +
        (minutes || '–') +
        '</span>'
      );
    };
    const ROW =
      'grid grid-cols-7 items-center gap-1 sm:grid-cols-[minmax(0,1fr)_repeat(7,2.75rem)]';
    const heat =
      '<div role="table" aria-label="' +
      t('Minutes recorded by goal and day', 'Хвилини, записані за цілями та днями') +
      '" class="flex flex-col gap-3 sm:gap-1"><div role="row" class="' +
      ROW +
      ' text-xs text-muted-foreground"><span role="columnheader" class="sr-only sm:not-sr-only">' +
      t('Goal', 'Ціль') +
      '</span>' +
      days
        .map(
          (day) =>
            '<span role="columnheader" aria-label="' +
            day.long +
            '" class="text-center">' +
            day.short +
            '</span>',
        )
        .join('') +
      '</div>' +
      shown
        .map(
          (item) =>
            '<div role="row" class="' +
            ROW +
            '"><span role="rowheader" class="col-span-7 flex items-start gap-2 text-sm font-medium sm:col-span-1 sm:pr-3"><span aria-hidden="true" class="mt-1.5 size-2 shrink-0 rounded-full" style="background:' +
            item.color +
            '"></span><span class="min-w-0 wrap-anywhere">' +
            ui.escape(item.name) +
            '</span></span>' +
            item.days.map(cell(item)).join('') +
            '</div>',
        )
        .join('') +
      '</div><p class="flex flex-wrap items-center justify-end gap-2 text-xs text-muted-foreground"><span class="numeric">' +
      formatDuration(t, 0) +
      '</span><span aria-hidden="true" class="flex gap-0.5"><span class="size-4 rounded-sm bg-muted"></span>' +
      HEAT.map(
        ([background]) =>
          '<span class="size-4 rounded-sm" style="background:' + background + '"></span>',
      ).join('') +
      '</span><span class="numeric">' +
      formatDuration(t, largest) +
      '</span></p>';

    const chip = (item) =>
      '<button type="button" aria-pressed="' +
      item.shown +
      '" class="focus-ring inline-flex min-h-8 max-w-full cursor-pointer items-center gap-2 rounded-full border px-3 py-1 text-left text-sm transition-colors hover:bg-muted active:bg-pressed ' +
      (item.shown
        ? 'border-input bg-card text-foreground'
        : 'border-dashed border-input bg-card text-muted-foreground line-through') +
      '"><span aria-hidden="true" class="size-2.5 shrink-0 rounded-full ' +
      (item.shown ? '' : 'border border-input') +
      '"' +
      (item.shown ? ' style="background:' + item.color + '"' : '') +
      '></span><span class="min-w-0 wrap-anywhere">' +
      ui.escape(item.name) +
      '</span></button>';
    const all = shown.length === series.length;
    const filter =
      '<div class="flex flex-col gap-3 border-t border-border pt-4"><div class="section-heading-row"><h3 id="attention-filter" class="text-sm text-muted-foreground">' +
      t('Goals shown', 'Показані цілі') +
      '</h3><button type="button" ' +
      (all ? 'disabled ' : '') +
      'class="' +
      ui.button('ghost', 'sm') +
      '">' +
      t('Select all', 'Вибрати всі') +
      '</button></div><div role="group" aria-labelledby="attention-filter" class="flex flex-wrap gap-2">' +
      series.map(chip).join('') +
      '</div></div>';
    return (
      '<section aria-labelledby="attention-title" class="card section-card"><div class="section-heading-row"><h2 id="attention-title" class="section-title">' +
      t('Weekly Attention', 'Увага за тиждень') +
      '</h2>' +
      mode +
      '</div><p class="text-sm text-muted-foreground">' +
      (grid
        ? t(
            'The minutes recorded on each goal on each day of the week.',
            'Хвилини, записані на кожну ціль у кожен день тижня.',
          )
        : t(
            'The time recorded on each day of the week, by goal.',
            'Час, записаний у кожен день тижня, за цілями.',
          )) +
      '</p>' +
      (shown.length
        ? grid
          ? heat
          : chart
        : '<p class="hint-line">' +
          ui.icon('info', 'line-icon') +
          t('No goal is selected.', 'Не вибрано жодної цілі.') +
          '</p>') +
      filter +
      '</section>'
    );
  }

  // --- 04: Goal Progress -------------------------------------------------------------------------
  /** Goals of the union of both versions; with no plan, Goals with activity in the week (D16, D29). */
  function progressIds(data, view) {
    if (view.progressIds) return view.progressIds;
    const ids = data.versions.flatMap((version) => version.rows.map(([id]) => id));
    return [...new Set(ids)];
  }

  function goalProgress({ t, lang, view, data }) {
    const ids = progressIds(data, view);
    const title =
      '<h2 id="progress-title" class="section-title">' +
      t('Goal Progress', 'Прогрес цілей') +
      '</h2>';
    const open = '<section aria-labelledby="progress-title" class="card section-card">' + title;
    if (!ids.length)
      return (
        open +
        '<p class="hint-line">' +
        ui.icon('info', 'line-icon') +
        t(
          'No goal had time recorded or progress updated in this week.',
          'Цього тижня на жодну ціль не записано часу й не оновлено прогрес.',
        ) +
        '</p></section>'
      );
    const row = (id) => {
      const goal = goalOf(id);
      const [start, end] = PROGRESS[id];
      const change = formatChange(t, lang, end - start);
      const tags =
        (goal.status === 'completed' ? statusBadge(t, 'completed') : '') +
        (goal.archived ? archivedBadge(t) : '');
      return (
        '<tr class="group data-table-row align-top"><th scope="row" class="py-3 pr-2 pl-4 text-left font-normal sm:pr-4"><span class="data-table-tags"><a href="../epic-05-progress/01-goal-details.html?lang=' +
        lang +
        '" class="link font-medium wrap-anywhere">' +
        ui.escape(goal.name) +
        '</a>' +
        tags +
        '</span><p class="data-table-meta">' +
        ui.escape(projectOf(goal).name) +
        '</p><p class="data-table-figures mt-0.5 sm:hidden">' +
        formatPercent(lang, start) +
        ' → ' +
        formatPercent(lang, end) +
        '</p></th><td class="numeric hidden px-4 py-3 text-right sm:table-cell">' +
        formatPercent(lang, start) +
        '</td><td class="numeric hidden px-4 py-3 text-right sm:table-cell">' +
        formatPercent(lang, end) +
        '</td><td class="numeric py-3 pr-4 pl-2 text-right font-medium whitespace-nowrap sm:pl-4 ' +
        (end > start
          ? 'text-info'
          : end < start
            ? 'text-warning-text'
            : 'font-normal text-muted-foreground') +
        '">' +
        change +
        '</td></tr>'
      );
    };
    return (
      open +
      '<p class="text-sm text-muted-foreground">' +
      (data.version
        ? t(
            'The goals of the Original and the Current Plan. Start and End are the progress recorded before the week began and before it ended, not the progress of the goal today.',
            'Цілі початкового та поточного планів. Початок і кінець — це прогрес, записаний до початку тижня і до його завершення, а не прогрес цілі сьогодні.',
          )
        : t(
            'The goals with time recorded or progress updated in this week. Start and End are the progress recorded before the week began and before it ended, not the progress of the goal today.',
            'Цілі, на які цього тижня записано час або оновлено прогрес. Початок і кінець — це прогрес, записаний до початку тижня і до його завершення, а не прогрес цілі сьогодні.',
          )) +
      '</p><div class="overflow-hidden rounded-lg border border-border"><table class="data-table" aria-labelledby="progress-title"><thead><tr class="data-table-head"><th scope="col" class="px-4">' +
      t('Goal', 'Ціль') +
      '</th><th scope="col" class="hidden w-28 px-4 text-right sm:table-cell">' +
      t('Start', 'Початок') +
      '</th><th scope="col" class="hidden w-28 px-4 text-right sm:table-cell">' +
      t('End', 'Кінець') +
      '</th><th scope="col" class="w-24 pr-4 pl-2 text-right sm:w-28 sm:pl-4">' +
      t('Change', 'Зміна') +
      '</th></tr></thead><tbody>' +
      ids.map(row).join('') +
      '</tbody></table></div></section>'
    );
  }

  // --- 05–07: Your Reflection --------------------------------------------------------------------
  const QUESTIONS = [
    ['went-well', 'What went well?', 'Що вдалося?'],
    ['not-as-planned', "What didn't go as planned?", 'Що пішло не за планом?'],
    ['change', 'What will I change next week?', 'Що я зміню наступного тижня?'],
  ];
  const LIMIT = 2000;

  /** save: undefined (nothing changed since the page opened) | 'saving' | 'saved' | 'failed' | 'conflict'. */
  function saveStatus(t, save) {
    const line = (icon, tone, text, action = '') =>
      '<p role="status" class="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm ' +
      tone +
      '">' +
      icon +
      '<span>' +
      text +
      '</span>' +
      action +
      '</p>';
    if (save === 'saving')
      return line(ui.spinner(), 'text-muted-foreground', t('Saving…', 'Збереження…'));
    if (save === 'saved')
      return line(
        ui.icon('circle-check', 'size-4 text-success'),
        'text-foreground',
        t('Saved', 'Збережено'),
      );
    if (save === 'failed')
      return line(
        ui.icon('circle-alert', 'size-4'),
        'text-destructive',
        t('Save Failed', 'Не вдалося зберегти'),
        '<button type="button" class="' +
          ui.button('outline', 'sm', 'px-3 text-foreground') +
          '">' +
          ui.icon('rotate-cw') +
          t('Retry', 'Повторити') +
          '</button>',
      );
    return '';
  }

  function reflection({ t, lang, view }) {
    const answers = view.answers ?? ANSWERS;
    const finalized = view.status === 'finalized';
    const title =
      '<h2 id="reflection-title" class="section-title">' +
      t('Your Reflection', 'Ваша рефлексія') +
      '</h2>';
    const field = ([id, en, uk], index) => {
      const value = t(...answers[index]);
      const label = t(en, uk);
      if (finalized)
        return (
          '<div class="field-group"><h3 class="text-sm font-medium">' +
          label +
          '</h3>' +
          (value
            ? '<p class="readonly-field whitespace-pre-line wrap-anywhere">' +
              ui.escape(value) +
              '</p>'
            : '<p class="text-sm text-muted-foreground">' +
              t('No answer.', 'Без відповіді.') +
              '</p>') +
          '</div>'
        );
      const full = value.length >= LIMIT;
      return (
        '<div class="field-group"><label for="' +
        id +
        '" class="text-sm font-medium">' +
        label +
        '</label><textarea id="' +
        id +
        '" rows="3" maxlength="' +
        LIMIT +
        '" aria-describedby="' +
        id +
        '-count" ' +
        (view.save === 'conflict' ? 'readonly ' : '') +
        'class="' +
        ui.textarea +
        '">' +
        ui.escape(value) +
        '</textarea><p id="' +
        id +
        '-count" class="numeric text-right text-xs ' +
        (full ? 'font-medium text-foreground' : 'text-muted-foreground') +
        '">' +
        formatCount(lang, value.length) +
        ' / ' +
        formatCount(lang, LIMIT) +
        (full ? ' · ' + t('The limit is reached.', 'Ліміт досягнуто.') : '') +
        '</p></div>'
      );
    };
    const conflict =
      view.save === 'conflict'
        ? ui.banner({
            tone: 'warning',
            title: t(
              'These answers were changed somewhere else',
              'Ці відповіді змінено в іншому місці',
            ),
            description: t(
              'Your last change was not saved, because a newer version of the answers exists (another tab or device). Load it to go on; the text typed here since then is replaced.',
              'Вашу останню зміну не збережено, бо існує новіша версія відповідей (інша вкладка чи пристрій). Завантажте її, щоб продовжити; текст, набраний тут після цього, буде замінено.',
            ),
            action:
              '<button type="button" class="' +
              ui.button('outline') +
              '">' +
              ui.icon('refresh-cw') +
              t('Load the latest answers', 'Завантажити останні відповіді') +
              '</button>',
          })
        : '';
    return (
      '<section aria-labelledby="reflection-title" class="card section-card"><div class="section-heading-row">' +
      title +
      (finalized ? '' : saveStatus(t, view.save)) +
      '</div>' +
      (finalized
        ? ''
        : '<p class="text-sm text-muted-foreground">' +
          t(
            'Every answer is optional and is saved as you type. You can leave and come back to it.',
            'Кожна відповідь необов’язкова й зберігається, поки ви пишете. Можна піти й повернутися до неї пізніше.',
          ) +
          '</p>') +
      conflict +
      '<div class="flex flex-col gap-5">' +
      QUESTIONS.map(field).join('') +
      '</div></section>'
    );
  }

  // --- 09, 13, 14: the finalization --------------------------------------------------------------
  const LOCKED = (t) => [
    t('The contributions of this week', 'Внески цього тижня'),
    t('The progress updates of this week', 'Оновлення прогресу цього тижня'),
    t('The weekly plan and its versions', 'Тижневий план і його версії'),
    t('Your reflection answers', 'Ваші відповіді рефлексії'),
  ];

  function finalizeRow({ t, view }) {
    const unsaved = ['saving', 'failed', 'conflict'].includes(view.save);
    const failed = view.finalize === 'error';
    const reason = unsaved
      ? {
          saving: t(
            'Finalize Week is available when your answers are saved.',
            'Фіналізувати тиждень можна, коли відповіді збережено.',
          ),
          failed: t(
            'Your last change is not saved. Retry the save to finalize the week.',
            'Вашу останню зміну не збережено. Повторіть збереження, щоб фіналізувати тиждень.',
          ),
          conflict: t(
            'Load the latest answers to finalize the week.',
            'Завантажте останні відповіді, щоб фіналізувати тиждень.',
          ),
        }[view.save]
      : t(
          'Finalizing locks this week for good: its contributions, progress updates, plan versions and your answers. It cannot be undone.',
          'Фіналізація блокує цей тиждень назавжди: його внески, оновлення прогресу, версії плану та ваші відповіді. Її не можна скасувати.',
        );
    return (
      '<section aria-label="' +
      t('Finalization', 'Фіналізація') +
      '" class="card flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><p id="finalize-hint" class="hint-line">' +
      ui.icon(unsaved ? 'info' : 'lock', 'line-icon') +
      '<span>' +
      reason +
      '</span></p><a href="' +
      (unsaved ? '#' : (view.hrefs?.finalize ?? '#')) +
      '" role="button" aria-describedby="finalize-hint" ' +
      (unsaved ? 'aria-disabled="true" ' : '') +
      'class="' +
      ui.button('default', 'default', 'w-full shrink-0 whitespace-nowrap sm:w-auto') +
      '">' +
      ui.icon(failed ? 'rotate-cw' : 'lock') +
      (failed
        ? t('Retry Finalization', 'Повторити фіналізацію')
        : t('Finalize Week', 'Фіналізувати тиждень')) +
      '</a></section>'
    );
  }

  /** 10: the confirmation; view.dialog: 'confirm' | 'finalizing'. */
  function finalizeDialog({ t, lang, view }) {
    const pending = view.dialog === 'finalizing';
    return ui.dialog({
      title: t('Finalize this week?', 'Фіналізувати цей тиждень?'),
      description: t(
        'The week of ' +
          weekLabel('en', WEEK) +
          ' will be locked for good. A finalized week cannot be reopened.',
        'Тиждень ' +
          weekLabel('uk', WEEK) +
          ' буде заблоковано назавжди. Фіналізований тиждень не можна відкрити знову.',
      ),
      body:
        '<div class="flex flex-col gap-2"><p class="text-sm font-medium">' +
        t('These can no longer be changed:', 'Це більше не можна буде змінити:') +
        '</p><ul class="consequence-list">' +
        LOCKED(t)
          .map((item) => '<li>' + item + '</li>')
          .join('') +
        '</ul></div>' +
        (pending
          ? '<p role="status" class="sr-only">' + t('Finalizing…', 'Фіналізація…') + '</p>'
          : ''),
      actions:
        '<a href="' +
        (view.hrefs?.cancel ?? '#') +
        '" ' +
        (pending ? 'aria-disabled="true" ' : '') +
        'class="' +
        ui.button('outline') +
        '">' +
        t('Cancel', 'Скасувати') +
        '</a><a href="' +
        (view.hrefs?.confirm ?? '#') +
        '" role="button" ' +
        (pending ? 'aria-disabled="true" ' : '') +
        'class="' +
        ui.button() +
        '">' +
        (pending ? ui.spinner() : ui.icon('lock')) +
        t('Finalize Week', 'Фіналізувати тиждень') +
        '</a>',
    });
  }

  function weekBanner({ t, lang, view }) {
    if (view.status === 'finalized')
      return ui.banner({
        title: t('This week is finalized', 'Цей тиждень фіналізовано'),
        description: t(
          'Finalized on ' +
            formatDateTime('en', view.finalizedAt) +
            '. Its contributions, progress updates, plan versions and answers are read-only.',
          'Фіналізовано ' +
            formatDateTime('uk', view.finalizedAt) +
            '. Його внески, оновлення прогресу, версії плану та відповіді доступні лише для перегляду.',
        ),
      });
    if (view.finalize === 'conflict')
      return ui.banner({
        tone: 'warning',
        title: t(
          'The week was not finalized: its data changed',
          'Тиждень не фіналізовано: його дані змінилися',
        ),
        description: t(
          'Contributions, progress, the plan or your answers changed after you opened the confirmation. The review below shows the latest data. Check it and finalize the week again.',
          'Внески, прогрес, план або ваші відповіді змінилися після того, як ви відкрили підтвердження. Огляд нижче показує останні дані. Перевірте його та фіналізуйте тиждень ще раз.',
        ),
      });
    if (view.finalize === 'error')
      return ui.banner({
        tone: 'destructive',
        title: t('The week could not be finalized', 'Не вдалося фіналізувати тиждень'),
        description: t(
          'Something went wrong on our side. The week is still pending and your answers are saved.',
          'Щось пішло не так на нашому боці. Тиждень досі очікує рефлексії, а ваші відповіді збережено.',
        ),
      });
    return '';
  }

  const skeletonPage = () =>
    '<div aria-hidden="true" class="grid gap-4 md:grid-cols-3">' +
    [1, 2, 3]
      .map(
        () =>
          '<div class="card flex flex-col gap-2">' +
          ui.skeleton('h-4 w-24') +
          ui.skeleton('h-7 w-28') +
          ui.skeleton('h-3 w-40') +
          '</div>',
      )
      .join('') +
    '</div>' +
    [1, 2, 3]
      .map(
        () =>
          '<div aria-hidden="true" class="card section-card">' +
          ui.skeleton('h-5 w-44') +
          [1, 2, 3].map(() => ui.skeleton('h-9 w-full')).join('') +
          '</div>',
      )
      .join('');

  /**
   * view: { status: 'pending' | 'finalized', finalizedAt, versions, minutes, compare: 'original',
   *         attention: 'goal', hidden: Goal ids, tooltip: day index,
   *         progressIds, answers, save, finalize: 'conflict' | 'error',
   *         dialog: 'confirm' | 'finalizing', load: 'loading' | 'error',
   *         hrefs: { back, byDay, byGoal, compare, compareOriginal, finalize, cancel, confirm } }
   */
  function weekPage({ t, lang, query, view }) {
    const full = {
      status: 'pending',
      period: 'previous',
      versions: [V1, V2],
      minutes: MINUTES,
      ...view,
    };
    full.kind = full.status === 'finalized' ? 'finalized' : 'past';
    const data = model(full);
    const args = { t, lang, query, view: full, data };
    const header = ui.pageHeader({
      back: { href: full.hrefs?.back ?? '#', label: t(...TITLE) },
      title: '<span class="numeric">' + weekLabel(lang, WEEK) + '</span>',
      badges: full.load ? '' : weekStatus(t, full.status),
      subtitle:
        full.status === 'finalized'
          ? t(
              'The review of this week and your answers, as they were when it was finalized.',
              'Огляд цього тижня та ваші відповіді — такими, якими вони були на момент фіналізації.',
            )
          : t(
              'Compare the plan with the recorded time, look at the progress of the goals and write your reflection.',
              'Порівняйте план із записаним часом, перегляньте прогрес цілей і запишіть рефлексію.',
            ),
    });
    const body =
      full.load === 'loading'
        ? '<p role="status" class="sr-only">' +
          t('Loading the week', 'Завантаження тижня') +
          '</p>' +
          skeletonPage()
        : full.load === 'error'
          ? ui.stateBlock({
              icon: 'circle-alert',
              tone: 'bg-muted text-destructive',
              title: t('The week could not be loaded', 'Не вдалося завантажити тиждень'),
              text: t(
                'Nothing is shown, so that no outdated value is taken for a current one.',
                'Нічого не показано, щоб застаріле значення не було сприйняте як поточне.',
              ),
              action: retry(t),
            })
          : weekBanner(args) +
            summary(args) +
            weeklyAttention(args) +
            comparison(args) +
            goalProgress(args) +
            reflection(args) +
            (full.status === 'finalized' ? '' : finalizeRow(args));
    return (
      '<div class="page-column">' +
      header +
      body +
      '</div>' +
      (full.dialog ? finalizeDialog(args) : '')
    );
  }

  window.Reflection = { overview, weekPage, WEEK, PAST_WEEKS, ANSWERS };
})();
