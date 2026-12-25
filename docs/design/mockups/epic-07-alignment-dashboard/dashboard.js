/*
 * Pieces the EPIC-07 mockup pages share: the one Alignment Dashboard page (/dashboard) with its
 * four sections — Summary Cards, Attention Comparison, Focus Goals, Insights — and the
 * calculations of EPIC-07 §4 and §5 (Insights Rules), so that every state is consistent with
 * its sample data. Loaded after ../epic-02-projects/projects.js, ../epic-03-goals/goals.js,
 * ../epic-04-contributions/contributions.js and ../epic-06-weekly-focus/weekly-focus.js.
 */
(() => {
  const { ui } = window.Mockup;
  const { PROJECTS, priorityBadge } = window.Projects;
  const { GOALS, formatPercent, formatPlural, statusBadge, archivedBadge } = window.Goals;
  const { formatDuration } = window.Contributions;
  const { WEEKS, V1, V2, MINUTES, weekLabel } = window.WeeklyFocus;

  // The weeks of the EPIC-06 sample data: today is Saturday 2026-11-28.
  const WEEK = { current: WEEKS.current, previous: WEEKS.past };
  // A Goal of the EPIC-06 data that no plan version holds: its time is Unplanned Attention.
  const ALL_GOALS = [
    ...GOALS,
    { id: 'g109', name: 'Sleep 8 hours a night', projectId: 'c8a2', priority: 'P2', progress: 55 },
  ];
  // All the time recorded on a Goal, in every week (the total of Goal Details), in minutes.
  const TOTAL = {
    g101: 2460,
    g102: 780,
    g103: 1500,
    g104: 1110,
    g105: 540,
    g107: 900,
    g109: 315,
  };
  const goalOf = (id) => ALL_GOALS.find((goal) => goal.id === id);
  const projectOf = (goal) => PROJECTS.find((project) => project.id === goal.projectId);

  // --- ADR-020, BR-026 ----------------------------------------------------------------------------
  const TAG = { en: 'en-US', uk: 'uk-UA' };
  const formatShare = (lang, value) =>
    new Intl.NumberFormat(TAG[lang], {
      style: 'percent',
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }).format(value / 100);
  /** A share that is not zero and rounds to 0.0% reads "<0.1%" (BR-026). */
  const shownShare = (lang, value, minutes) =>
    minutes > 0 && value < 0.05 ? '&lt;' + formatShare(lang, 0.1) : formatShare(lang, value);
  /** A signed deviation in percentage points: "+15.0 pp", "−10.0 pp", "0.0 pp". */
  const formatPoints = (t, lang, value) =>
    new Intl.NumberFormat(TAG[lang], {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
      signDisplay: 'exceptZero',
    })
      .format(value)
      .replace('-', '−') +
    ' ' +
    t('pp', 'в. п.');
  const PROJECTS_COUNT = {
    en: { one: '{count} project', other: '{count} projects' },
    uk: {
      one: '{count} проєкт',
      few: '{count} проєкти',
      many: '{count} проєктів',
      other: '{count} проєкту',
    },
  };

  // --- calculations (EPIC-07 §4, §5 Insights Rules) -------------------------------------------------
  /**
   * view: { period, kind, versions, minutes, compare } → everything the sections show.
   * No version: Focus and Unplanned are undefined. No tracked time: Actual is unavailable.
   */
  function model(view) {
    const minutes = view.minutes ?? MINUTES;
    const versions = view.versions ?? [V1, V2];
    const version = versions.length
      ? view.compare === 'original'
        ? versions[0]
        : versions.at(-1)
      : null;
    const tracked = Object.values(minutes).reduce((sum, value) => sum + value, 0);
    if (!version)
      return { versions, version, minutes, tracked, rows: [], outside: [], insights: [] };
    const exact = (value) => (tracked ? (value / tracked) * 100 : null);
    const rows = version.rows.map(([id, planned]) => {
      const spent = minutes[id] ?? 0;
      const actual = exact(spent);
      return { id, planned, spent, actual, deviation: actual == null ? null : actual - planned };
    });
    const outside = Object.keys(minutes)
      .filter((id) => !rows.some((row) => row.id === id))
      .map((id) => ({ id, spent: minutes[id], actual: exact(minutes[id]) }));
    const focusMinutes = rows.reduce((sum, row) => sum + row.spent, 0);
    const unplannedMinutes = tracked - focusMinutes;
    const plannedTotal = rows.reduce((sum, row) => sum + row.planned, 0);
    // Rule 6 (BRD D55): absolute deviation descending, then Goal ID ascending.
    const deviations = rows
      .filter((row) => row.deviation != null && Math.abs(row.deviation) >= 10)
      .sort((a, b) => Math.abs(b.deviation) - Math.abs(a.deviation) || a.id.localeCompare(b.id));
    const insights = [
      ...(tracked === 0 ? [{ kind: 'missing' }] : []),
      ...(plannedTotal < 100 ? [{ kind: 'under', unallocated: 100 - plannedTotal }] : []),
      ...(tracked > 0 && unplannedMinutes > 0 ? [{ kind: 'unplanned' }] : []),
      ...deviations.map((row) => ({ kind: 'deviation', row })),
    ];
    return {
      versions,
      version,
      minutes,
      tracked,
      rows,
      outside,
      focusMinutes,
      unplannedMinutes,
      focus: exact(focusMinutes),
      unplanned: exact(unplannedMinutes),
      plannedTotal,
      insights: insights.slice(0, 4),
    };
  }

  // --- pieces -------------------------------------------------------------------------------------
  const WEEK_KIND = {
    current: ['badge-success', '', 'Current week', 'Поточний тиждень'],
    past: ['badge-neutral', '', 'Past week · Not finalized', 'Минулий тиждень · Не фіналізовано'],
    finalized: ['badge-neutral', 'lock', 'Past week · Finalized', 'Минулий тиждень · Фіналізовано'],
    before: ['badge-neutral', '', 'Past week', 'Минулий тиждень'],
  };
  const weekBadge = (t, kind) => {
    const [tone, icon, en, uk] = WEEK_KIND[kind];
    return (
      '<span class="badge ' +
      tone +
      ' whitespace-nowrap">' +
      (icon ? ui.icon(icon, 'size-3') : '') +
      t(en, uk) +
      '</span>'
    );
  };
  const dash = (label) =>
    '<span aria-hidden="true">—</span><span class="sr-only">' + label + '</span>';
  const WEEKLY_FOCUS = '../epic-06-weekly-focus/';

  function header({ t, lang, view, data }) {
    const past = view.period === 'previous';
    const planHref =
      WEEKLY_FOCUS +
      (past ? '11-history-comparison.html?state=past' : '08-plan-confirmed.html?state=confirmed') +
      '&lang=' +
      lang;
    const actions = [
      data.version
        ? '<a href="' +
          planHref +
          '" class="' +
          ui.button('outline', 'default', 'w-full whitespace-nowrap sm:w-auto') +
          '">' +
          ui.icon(past ? 'eye' : 'pencil') +
          (past ? t('View Plan', 'Переглянути план') : t('Edit Plan', 'Редагувати план')) +
          '</a>'
        : '',
      view.kind === 'past'
        ? '<a href="../epic-08-weekly-reflection/02-reflection-week.html?state=review&lang=' +
          lang +
          '" class="' +
          ui.button('outline', 'default', 'w-full whitespace-nowrap sm:w-auto') +
          '">' +
          ui.icon('notebook-pen') +
          t('Review Week', 'Рефлексія тижня') +
          '</a>'
        : '',
    ].join('');
    return ui.pageHeader({
      title: t('Alignment Dashboard', 'Дашборд узгодженості'),
      badges: weekBadge(t, view.kind),
      subtitle: '<span class="numeric">' + weekLabel(lang, WEEK[view.period]) + '</span>',
      actions: actions ? '<div class="flex flex-col gap-2 sm:flex-row">' + actions + '</div>' : '',
    });
  }

  /** The period is in the URL (decision 32): two pill links, Foundations → Filters in the URL. */
  const periodPills = ({ t, view }) =>
    '<nav aria-label="' +
    t('Period', 'Період') +
    '" class="flex flex-wrap gap-2">' +
    ui.pill({
      href: view.hrefs.current,
      label: t('Current Week', 'Поточний тиждень'),
      selected: view.period === 'current',
    }) +
    ui.pill({
      href: view.hrefs.previous,
      label: t('Previous Week', 'Попередній тиждень'),
      selected: view.period === 'previous',
    }) +
    '</nav>';

  const updatedNotice = (t) =>
    '<p role="status" class="notice-line border-success bg-success-soft">' +
    ui.icon('circle-check', 'line-icon text-success') +
    '<span><span class="font-medium">' +
    t('Updated.', 'Оновлено.') +
    '</span> ' +
    t('The values include your latest changes.', 'Значення враховують ваші останні зміни.') +
    '</span></p>';

  const pastBanner = ({ t, view }) =>
    view.kind === 'past'
      ? ui.banner({
          title: t('This week is not finalized', 'Цей тиждень не фіналізовано'),
          description: t(
            'The plan is read-only. Contributions of this week can still change, and the values here change with them.',
            'План доступний лише для перегляду. Внески цього тижня ще можна змінювати, і значення тут зміняться разом із ними.',
          ),
        })
      : view.kind === 'finalized'
        ? ui.banner({
            title: t('This week is finalized', 'Цей тиждень фіналізовано'),
            description: t(
              'Its plan and recorded time are locked.',
              'Його план і записаний час заблоковано.',
            ),
          })
        : '';

  function summary({ t, lang, data }) {
    const noPlan = !data.version;
    const noActual = !noPlan && data.tracked === 0;
    const reason = noPlan
      ? t('No confirmed plan', 'Немає підтвердженого плану')
      : t('No actual data', 'Немає фактичних даних');
    // The icon is decoration: the label names the card.
    const card = ([icon, tone], label, value, line) =>
      '<div class="card flex items-start justify-between gap-3"><div class="flex min-w-0 flex-col gap-1"><dt class="text-sm text-muted-foreground">' +
      label +
      '</dt><dd class="numeric text-2xl font-semibold">' +
      value +
      '</dd><dd class="text-xs text-muted-foreground">' +
      line +
      '</dd></div><span aria-hidden="true" class="flex size-10 shrink-0 items-center justify-center rounded-full ' +
      tone +
      '">' +
      ui.icon(icon, 'size-5') +
      '</span></div>';
    const share = (icon, label, value, spent, line) =>
      noPlan || noActual
        ? card(icon, label, dash(reason), reason)
        : card(icon, label, shownShare(lang, value, spent), line);
    return (
      '<section aria-label="' +
      t('Summary', 'Підсумок') +
      '"><dl class="grid gap-4 md:grid-cols-3">' +
      card(
        ['clock', 'bg-primary-soft text-accent-foreground'],
        t('Tracked Time', 'Записаний час'),
        formatDuration(t, data.tracked),
        t(
          'All time recorded this week, planned or not',
          'Увесь час, записаний цього тижня, запланований чи ні',
        ),
      ) +
      share(
        ['target', 'bg-info-soft text-info'],
        t('Focus Attention', 'Увага на фокусі'),
        data.focus,
        data.focusMinutes,
        formatDuration(t, data.focusMinutes ?? 0) +
          ' ' +
          t('on the goals of the plan', 'на цілі плану'),
      ) +
      share(
        ['zap', 'bg-muted text-muted-foreground'],
        t('Unplanned Attention', 'Незапланована увага'),
        data.unplanned,
        data.unplannedMinutes,
        formatDuration(t, data.unplannedMinutes ?? 0) + ' ' + t('outside the plan', 'поза планом'),
      ) +
      '</dl></section>'
    );
  }

  const createPlan = (t, lang) =>
    '<a href="' +
    WEEKLY_FOCUS +
    '01-plan-draft.html?state=draft-empty&lang=' +
    lang +
    '" class="' +
    ui.button() +
    '">' +
    ui.icon('plus') +
    t('Create Weekly Plan', 'Створити тижневий план') +
    '</a>';

  function comparison({ t, lang, view, data, query }) {
    const { version, versions, tracked } = data;
    const title =
      '<h2 id="compare-title" class="section-title">' +
      t('Attention Comparison', 'Порівняння уваги') +
      '</h2>';
    const original = view.compare === 'original';
    const pill = (label, selected, href) =>
      version
        ? ui.pill({ href, label, selected })
        : '<span aria-disabled="true" class="inline-flex h-8 items-center rounded-full border border-input bg-card px-3 text-sm text-muted-foreground opacity-60">' +
          label +
          '</span>';
    const pills =
      versions.length === 1
        ? ''
        : '<div role="group" aria-label="' +
          t('Plan version to compare', 'Версія плану для порівняння') +
          '" class="flex flex-wrap gap-2">' +
          pill(
            t('Current Plan', 'Поточний план') + (version ? ' v' + versions.at(-1).number : ''),
            !original,
            view.hrefs.compare ?? query({ state: 'default' }),
          ) +
          pill(
            t('Original Plan', 'Початковий план') + (version ? ' v1' : ''),
            original,
            view.hrefs.compareOriginal ?? query({ state: 'original' }),
          ) +
          '</div>';
    if (!version) {
      const current = view.period === 'current';
      return (
        '<section aria-labelledby="compare-title" class="card section-card"><div class="section-heading-row">' +
        title +
        pills +
        '</div>' +
        ui.stateBlock({
          inline: true,
          icon: 'calendar-x',
          title: current
            ? t('No weekly plan', 'Немає тижневого плану')
            : t('No confirmed plan', 'Немає підтвердженого плану'),
          text: current
            ? t(
                'Time is recorded this week, but there is no confirmed plan to compare it with.',
                'Цього тижня записано час, але немає підтвердженого плану, з яким його порівняти.',
              )
            : t(
                'This week ended without a confirmed plan. A plan cannot be added afterwards.',
                'Цей тиждень завершився без підтвердженого плану. Додати план пізніше не можна.',
              ),
          action:
            (current && view.setup !== 'no-eligible' ? createPlan(t, lang) : '') +
            (tracked
              ? '<p class="mt-4"><a href="#" class="icon-link">' +
                t('View the contributions of this week', 'Переглянути внески цього тижня') +
                ui.icon('arrow-right') +
                '</a></p>'
              : ''),
        }) +
        '</section>'
      );
    }
    const noData = t('No actual data', 'Немає фактичних даних');
    // Above the plan and below it differ in colour; the sign carries the same meaning as text.
    const tone = (value) =>
      value >= 0.05 ? 'text-info' : value <= -0.05 ? 'text-warning-text' : 'text-muted-foreground';
    const actualCell = (value, spent) =>
      value == null
        ? '<td class="py-3 pr-4 pl-2 text-right text-muted-foreground sm:pl-4">' +
          dash(noData) +
          '</td>'
        : '<td class="py-3 pr-4 pl-2 text-right sm:pl-4"><span class="numeric font-medium whitespace-nowrap">' +
          shownShare(lang, value, spent) +
          '</span><p class="data-table-figures">' +
          formatDuration(t, spent) +
          '</p></td>';
    const points = (value) =>
      value == null
        ? dash(noData)
        : '<span class="numeric font-medium whitespace-nowrap ' +
          tone(value) +
          '">' +
          formatPoints(t, lang, value) +
          '</span>';
    const under = (row) =>
      '<p class="data-table-figures mt-0.5 sm:hidden">' +
      t('Planned', 'Заплановано') +
      ': ' +
      formatPercent(lang, row.planned) +
      (row.deviation == null
        ? ''
        : ' · <span class="font-medium whitespace-nowrap ' +
          tone(row.deviation) +
          '">Δ ' +
          formatPoints(t, lang, row.deviation) +
          '</span>') +
      '</p>';
    const tags = (goal) =>
      (goal.status === 'completed' ? statusBadge(t, 'completed') : '') +
      (goal.archived ? archivedBadge(t) : '');
    const row = (item) => {
      const goal = goalOf(item.id);
      return (
        '<tr class="group data-table-row align-top"><th scope="row" class="py-3 pr-2 pl-4 text-left font-normal sm:pr-4"><span class="data-table-tags"><a href="#" class="link font-medium wrap-anywhere">' +
        ui.escape(goal.name) +
        '</a>' +
        tags(goal) +
        '</span><p class="data-table-meta">' +
        ui.escape(projectOf(goal).name) +
        '</p>' +
        under(item) +
        '</th>' +
        '<td class="numeric hidden px-4 py-3 text-right sm:table-cell">' +
        formatPercent(lang, item.planned) +
        '</td>' +
        actualCell(item.actual, item.spent) +
        '<td class="hidden px-4 py-3 text-right sm:table-cell ' +
        (item.deviation == null ? 'text-muted-foreground' : '') +
        '">' +
        points(item.deviation) +
        '</td></tr>'
      );
    };
    const notPlanned = t('Not planned', 'Не заплановано');
    const notCompared = t('Not compared', 'Не порівнюється');
    const unplannedRow =
      '<tr class="group data-table-row align-top"><th scope="row" class="py-3 pr-2 pl-4 text-left font-normal sm:pr-4"><span class="flex items-start gap-1.5 font-medium">' +
      ui.icon('zap', 'mt-0.5 size-4 text-muted-foreground') +
      '<span class="min-w-0 wrap-anywhere">' +
      t('Unplanned Attention', 'Незапланована увага') +
      '</span></span>' +
      (tracked === 0
        ? ''
        : data.outside.length
          ? '<ul class="mt-1 flex flex-col gap-0.5">' +
            data.outside
              .map(
                (item) =>
                  '<li class="data-table-meta"><a href="#" class="link">' +
                  ui.escape(goalOf(item.id).name) +
                  '</a> · <span class="numeric">' +
                  shownShare(lang, item.actual, item.spent) +
                  ' · ' +
                  formatDuration(t, item.spent) +
                  '</span></li>',
              )
              .join('') +
            '</ul>'
          : '<p class="data-table-meta">' +
            t(
              'All recorded time went to the goals of this plan.',
              'Увесь записаний час пішов на цілі цього плану.',
            ) +
            '</p>') +
      '</th><td class="hidden px-4 py-3 text-right text-muted-foreground sm:table-cell">' +
      dash(notPlanned) +
      '</td>' +
      actualCell(data.unplanned, data.unplannedMinutes) +
      '<td class="hidden px-4 py-3 text-right text-muted-foreground sm:table-cell">' +
      dash(notCompared) +
      '</td></tr>';
    const needsReview =
      data.plannedTotal < 100
        ? '<span class="badge badge-warning">' +
          ui.icon('triangle-alert', 'size-3') +
          t('Needs Review', 'Потребує перегляду') +
          '</span>'
        : '';
    const tip = t(
      'Percentages are rounded for display; totals are calculated from exact tracked minutes.',
      'Відсотки округлено для показу; підсумки обчислено з точних записаних хвилин.',
    );
    const total =
      tracked === 0
        ? '<td class="py-2.5 pr-4 pl-2 text-right text-muted-foreground sm:pl-4">' +
          dash(noData) +
          '</td>'
        : '<td class="py-2.5 pr-4 pl-2 text-right sm:pl-4"><span class="relative inline-flex items-center justify-end gap-1"><button type="button" aria-label="' +
          t('About rounding', 'Про округлення') +
          '" ' +
          (view.tooltip ? 'aria-describedby="rounding-tip"' : '') +
          ' class="' +
          ui.button('ghost', 'iconSm', 'text-muted-foreground') +
          '">' +
          ui.icon('info', 'size-4') +
          '</button><span class="numeric font-semibold">' +
          formatShare(lang, 100) +
          '</span>' +
          (view.tooltip
            ? '<span id="rounding-tip" role="tooltip" class="absolute right-0 bottom-full z-20 mb-1 w-56 rounded-md bg-foreground px-3 py-2 text-left text-xs font-normal text-background shadow-md">' +
              tip +
              '</span>'
            : '') +
          '</span><p class="data-table-figures">' +
          formatDuration(t, tracked) +
          '</p></td>';
    return (
      '<section aria-labelledby="compare-title" class="card section-card"><div class="section-heading-row">' +
      title +
      pills +
      '</div>' +
      '<p class="text-sm text-muted-foreground">' +
      (tracked
        ? t(
            "Actual is each goal's share of all the time recorded this week; Δ is Actual minus Planned, in percentage points.",
            'Фактична увага — це частка кожної цілі в усьому часі, записаному цього тижня; Δ — це фактична мінус запланована, у відсоткових пунктах.',
          )
        : t(
            'No time is recorded for this week yet, so only the plan is shown.',
            'За цей тиждень ще не записано часу, тож показано лише план.',
          )) +
      '</p><div class="overflow-hidden rounded-lg border border-border"><table class="data-table" aria-labelledby="compare-title"><thead><tr class="data-table-head">' +
      '<th scope="col" class="px-4">' +
      t('Focus Goal', 'Фокусна ціль') +
      '</th>' +
      '<th scope="col" class="hidden w-28 px-4 text-right whitespace-nowrap sm:table-cell">' +
      t('Planned', 'Заплановано') +
      ' <span class="numeric">(v' +
      version.number +
      ')</span></th>' +
      '<th scope="col" class="w-24 pr-4 pl-2 text-right sm:w-28 sm:pl-4">' +
      t('Actual', 'Фактична') +
      '</th>' +
      '<th scope="col" class="hidden w-28 px-4 text-right sm:table-cell"><abbr title="' +
      t('Deviation: Actual minus Planned', 'Відхилення: фактична мінус запланована') +
      '" class="no-underline">Δ</abbr></th>' +
      '</tr></thead><tbody>' +
      data.rows.map(row).join('') +
      unplannedRow +
      '</tbody><tfoot><tr class="bg-muted">' +
      '<th scope="row" class="py-2.5 pr-2 pl-4 text-left font-medium sm:pr-4"><span class="data-table-tags">' +
      t('Total', 'Усього') +
      needsReview +
      '</span><p class="data-table-figures font-normal sm:hidden">' +
      t('Planned', 'Заплановано') +
      ': ' +
      formatPercent(lang, data.plannedTotal) +
      '</p></th>' +
      '<td class="numeric hidden px-4 py-2.5 text-right font-semibold sm:table-cell">' +
      formatPercent(lang, data.plannedTotal) +
      '</td>' +
      total +
      '<td class="hidden sm:table-cell"></td></tr></tfoot></table></div></section>'
    );
  }

  function focusGoals({ t, lang, view, data }) {
    const weekTime =
      view.period === 'current' ? t('This week', 'Цього тижня') : t('That week', 'Того тижня');
    const allTime = t('All time', 'За весь час');
    const row = ({ id, spent }) => {
      const goal = goalOf(id);
      const week = formatDuration(t, spent);
      const total = formatDuration(t, TOTAL[id]);
      const tags =
        (goal.status === 'completed' ? statusBadge(t, 'completed') : '') +
        (goal.archived ? archivedBadge(t) : '');
      return (
        '<tr class="group data-table-row align-top"><th scope="row" class="px-4 py-3 text-left font-normal"><span class="data-table-tags"><a href="../epic-05-progress/01-goal-details.html?lang=' +
        lang +
        '" class="link font-medium wrap-anywhere">' +
        ui.escape(goal.name) +
        '</a>' +
        tags +
        '</span><p class="data-table-meta xl:hidden">' +
        ui.escape(projectOf(goal).name) +
        '</p><p class="data-table-figures mt-0.5 sm:hidden">' +
        weekTime +
        ': ' +
        week +
        '</p><p class="data-table-figures sm:hidden">' +
        allTime +
        ': ' +
        total +
        '</p></th>' +
        '<td class="hidden px-4 py-3 wrap-anywhere xl:table-cell">' +
        ui.escape(projectOf(goal).name) +
        '</td>' +
        '<td class="hidden px-4 py-3 md:table-cell">' +
        priorityBadge(goal.priority) +
        '</td>' +
        '<td class="numeric hidden px-4 py-3 text-right whitespace-nowrap sm:table-cell">' +
        week +
        '</td>' +
        '<td class="numeric hidden px-4 py-3 text-right whitespace-nowrap sm:table-cell">' +
        total +
        '</td>' +
        '<td class="px-4 py-3"><span class="flex items-center justify-end gap-2"><progress max="100" value="' +
        goal.progress +
        '" aria-hidden="true" class="progress-bar progress-bar-sm hidden md:block"></progress><span class="numeric w-10 text-right">' +
        formatPercent(lang, goal.progress) +
        '</span></span></td></tr>'
      );
    };
    return (
      '<section aria-labelledby="goals-title" class="card section-card"><h2 id="goals-title" class="section-title">' +
      t('Focus Goals', 'Фокусні цілі') +
      ' <span class="numeric text-sm font-normal text-muted-foreground">(v' +
      data.version.number +
      ')</span></h2>' +
      '<p class="text-sm text-muted-foreground">' +
      t(
        'The goals of the compared plan version, with the time recorded on each in this week and in all weeks. Progress is set by hand on each goal and is not part of Actual attention.',
        'Цілі порівнюваної версії плану з часом, записаним на кожну за цей тиждень і за всі тижні. Прогрес задається вручну для кожної цілі й не входить до фактичної уваги.',
      ) +
      '</p>' +
      '<div class="overflow-hidden rounded-lg border border-border"><table class="data-table" aria-labelledby="goals-title"><thead><tr class="data-table-head">' +
      '<th scope="col" class="px-4">' +
      t('Goal', 'Ціль') +
      '</th><th scope="col" class="hidden w-1/5 px-4 xl:table-cell">' +
      t('Project', 'Проєкт') +
      '</th><th scope="col" class="hidden w-24 px-4 md:table-cell">' +
      t('Priority', 'Пріоритет') +
      '</th><th scope="col" class="hidden w-28 px-4 text-right whitespace-nowrap sm:table-cell">' +
      weekTime +
      '</th><th scope="col" class="hidden w-28 px-4 text-right whitespace-nowrap sm:table-cell">' +
      allTime +
      '</th><th scope="col" class="w-20 px-4 text-right md:w-40">' +
      t('Progress', 'Прогрес') +
      '</th>' +
      '</tr></thead><tbody>' +
      data.rows.map(row).join('') +
      '</tbody></table></div></section>'
    );
  }

  function insights({ t, lang, view, data }) {
    const current = view.period === 'current';
    const link = (label, href = '#') =>
      '<a href="' + href + '" class="icon-link mt-1">' + label + ui.icon('arrow-right') + '</a>';
    const item = (icon, tone, title, text, action = '') =>
      '<li class="flex items-start gap-3"><span class="flex size-9 shrink-0 items-center justify-center rounded-full ' +
      tone +
      '">' +
      ui.icon(icon) +
      '</span><div class="min-w-0"><p class="text-sm font-medium wrap-anywhere">' +
      title +
      '</p><p class="text-sm text-muted-foreground wrap-anywhere">' +
      text +
      '</p>' +
      action +
      '</div></li>';
    const draw = (insight) => {
      if (insight.kind === 'missing')
        return item(
          'calendar-clock',
          'bg-info-soft text-info',
          t('Missing activity', 'Немає активності'),
          t(
            'The week has a confirmed plan, but no time is recorded yet.',
            'Тиждень має підтверджений план, але часу ще не записано.',
          ),
          current
            ? link(t('Add Contribution', 'Додати внесок'), '../epic-04-contributions/index.html')
            : '',
        );
      if (insight.kind === 'under')
        return item(
          'triangle-alert',
          'bg-warning-soft text-warning-text',
          t('Underallocated plan', 'План розподілено не повністю'),
          t(
            formatPercent(lang, insight.unallocated) +
              ' of Planned Attention is not allocated to any goal.',
            formatPercent(lang, insight.unallocated) +
              ' запланованої уваги не розподілено на жодну ціль.',
          ),
          current
            ? link(
                t('Edit Plan', 'Редагувати план'),
                WEEKLY_FOCUS + '08-plan-confirmed.html?state=edit&lang=' + lang,
              )
            : '',
        );
      if (insight.kind === 'unplanned')
        return item(
          'zap',
          'bg-muted text-muted-foreground',
          t('Unplanned attention', 'Незапланована увага'),
          t(
            shownShare(lang, data.unplanned, data.unplannedMinutes) +
              ' of the tracked time (' +
              formatDuration(t, data.unplannedMinutes) +
              ') went to goals outside the plan.',
            shownShare(lang, data.unplanned, data.unplannedMinutes) +
              ' записаного часу (' +
              formatDuration(t, data.unplannedMinutes) +
              ') пішло на цілі поза планом.',
          ),
        );
      const { row } = insight;
      const above = row.deviation > 0;
      const name = ui.escape(goalOf(row.id).name);
      return item(
        above ? 'trending-up' : 'trending-down',
        'bg-primary-soft text-accent-foreground',
        (above
          ? t('Above the plan', 'Більше, ніж у плані')
          : t('Below the plan', 'Менше, ніж у плані')) +
          ': ' +
          name,
        t('Actual ', 'Фактична ') +
          shownShare(lang, row.actual, row.spent) +
          t(', Planned ', ', запланована ') +
          formatPercent(lang, row.planned) +
          ' (' +
          formatPoints(t, lang, row.deviation) +
          ').',
      );
    };
    return (
      '<section aria-labelledby="insights-title" class="card section-card"><h2 id="insights-title" class="section-title">' +
      t('Insights', 'Спостереження') +
      '</h2>' +
      (data.insights.length
        ? '<ul class="flex flex-col gap-4">' + data.insights.map(draw).join('') + '</ul>'
        : '<p class="hint-line">' +
          ui.icon('circle-check', 'line-icon') +
          t(
            'Nothing stands out this week: the recorded time follows the plan.',
            'Цього тижня нічого не вирізняється: записаний час відповідає плану.',
          ) +
          '</p>') +
      '</section>'
    );
  }

  /** State 06: neither a plan nor Contributions; view.setup says what the Workspace has. */
  function emptyDashboard({ t, lang, view }) {
    const first = PROJECTS[0];
    const primary = (label) =>
      '<a href="#" class="' + ui.button() + '">' + ui.icon('plus') + label + '</a>';
    const actions = (html) =>
      '<div class="flex flex-col justify-center gap-3 sm:flex-row">' + html + '</div>';
    const block = {
      ready: {
        icon: 'compass',
        title: t(
          'Nothing is planned or recorded this week',
          'Цього тижня нічого не заплановано й не записано',
        ),
        text: t(
          'Choose the goals to focus on this week, or record the time you have already spent.',
          'Оберіть цілі, на яких зосередитеся цього тижня, або запишіть час, який уже витратили.',
        ),
        action: actions(
          createPlan(t, lang) +
            '<a href="../epic-04-contributions/index.html" class="' +
            ui.button('outline') +
            '">' +
            ui.icon('clock') +
            t('Add Contribution', 'Додати внесок') +
            '</a>',
        ),
      },
      'no-project': {
        icon: 'layers',
        title: t('Start with your first project', 'Почніть із першого проєкту'),
        text: t(
          'A project groups your goals. Create one, then add a goal and plan your week.',
          'Проєкт об’єднує ваші цілі. Створіть його, потім додайте ціль і сплануйте тиждень.',
        ),
        action: actions(primary(t('Create First Project', 'Створити перший проєкт'))),
      },
      'one-project': {
        icon: 'target',
        title: t(
          '“' + ui.escape(first.name) + '” has no goals yet',
          '«' + ui.escape(first.name) + '» ще не має цілей',
        ),
        text: t(
          'Add a goal to this project to plan your week and record time.',
          'Додайте ціль до цього проєкту, щоб спланувати тиждень і записувати час.',
        ),
        action: actions(primary(t('Create First Goal', 'Створити першу ціль'))),
      },
      projects: {
        icon: 'target',
        title: t(
          'Your ' + formatPlural('en', 3, PROJECTS_COUNT) + ' have no goals yet',
          'Ваші ' + formatPlural('uk', 3, PROJECTS_COUNT) + ' ще не мають цілей',
        ),
        text: t(
          'Add a goal to one of them to plan your week and record time.',
          'Додайте ціль до одного з них, щоб спланувати тиждень і записувати час.',
        ),
        action: actions(primary(t('Create First Goal', 'Створити першу ціль'))),
      },
      'no-eligible': {
        icon: 'target',
        title: t('No active goals', 'Немає активних цілей'),
        text: t(
          'Every goal is completed or archived. Create a goal, or reopen or restore one, to plan your week.',
          'Усі цілі виконано або заархівовано. Створіть нову ціль, відкрийте знову або відновіть наявну, щоб спланувати тиждень.',
        ),
        action: actions(
          '<a href="#" class="' +
            ui.button('outline') +
            '">' +
            t('Go to Goals', 'Перейти до Цілей') +
            ui.icon('arrow-right') +
            '</a>',
        ),
      },
    }[view.setup ?? 'ready'];
    return ui.stateBlock(block);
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
    [1, 2]
      .map(
        () =>
          '<div aria-hidden="true" class="card section-card">' +
          ui.skeleton('h-5 w-44') +
          [1, 2, 3].map(() => ui.skeleton('h-9 w-full')).join('') +
          '</div>',
      )
      .join('');

  /**
   * view: { period: 'current' | 'previous', kind: 'current' | 'past' | 'finalized' | 'before',
   *         versions, minutes, compare: 'original', setup, updated, tooltip, unverified,
   *         load: 'loading' | 'error', hrefs: { current, previous, compare, compareOriginal } }
   */
  function page({ t, lang, query, view }) {
    const data = model(view);
    const args = { t, lang, view, data, query };
    const empty = !data.version && data.tracked === 0 && view.period === 'current';
    const unverified = view.unverified
      ? ui.banner({
          tone: 'warning',
          title: t('Verify your email', 'Підтвердьте електронну пошту'),
          description: t(
            'Confirm your email address to keep your account secure.',
            'Підтвердьте адресу електронної пошти, щоб захистити акаунт.',
          ),
          action: '<a href="#" class="link">' + t('Go to Account', 'Перейти до акаунта') + '</a>',
        })
      : '';
    const before =
      view.kind === 'before'
        ? '<p class="hint-line">' +
          ui.icon('info', 'line-icon') +
          t(
            'This week is before your first week in Archipelago, so it has no review.',
            'Цей тиждень передує вашому першому тижню в Archipelago, тож рефлексії для нього немає.',
          ) +
          '</p>'
        : '';
    const body =
      view.load === 'loading'
        ? '<p role="status" class="sr-only">' +
          t('Loading the dashboard', 'Завантаження дашборду') +
          '</p>' +
          skeletonPage()
        : view.load === 'error'
          ? ui.stateBlock({
              icon: 'circle-alert',
              tone: 'bg-muted text-destructive',
              title: t('The dashboard could not be loaded', 'Не вдалося завантажити дашборд'),
              text: t(
                'Nothing is shown, so that no outdated value is taken for a current one.',
                'Нічого не показано, щоб застаріле значення не було сприйняте як поточне.',
              ),
              action:
                '<a href="#" class="' +
                ui.button() +
                '">' +
                ui.icon('rotate-cw') +
                t('Try again', 'Спробувати знову') +
                '</a>',
            })
          : summary(args) +
            (empty
              ? emptyDashboard(args)
              : comparison(args) + (data.version ? focusGoals(args) + insights(args) : ''));
    const head = view.load ? { ...args, data: { version: null } } : args;
    return (
      '<div class="page-column">' +
      unverified +
      header(head) +
      periodPills(args) +
      (view.updated ? updatedNotice(t) : '') +
      (view.load ? '' : pastBanner(args) + before) +
      body +
      '</div>'
    );
  }

  // model, summary and comparison are also drawn by the EPIC-08 Reflection review (EPIC-08 §5.1).
  window.Dashboard = { page, WEEK, model, summary, comparison };
})();
