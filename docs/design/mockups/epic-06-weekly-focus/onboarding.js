/*
 * The onboarding wizard EPIC-06 carries over from EPIC-01 (D-01-01, D-01-09): the frame every
 * step shares — logo, Skip Setup, the progress indicator, the step heading — around the create
 * form of EPIC-02, EPIC-03 or EPIC-06. No sidebar (EPIC-01 UI-AC-06).
 * Loaded after weekly-focus.js.
 */
(() => {
  const { ui } = window.Mockup;

  const STEPS = [
    ['Project', 'Проєкт'],
    ['Goal', 'Ціль'],
    ['Weekly Focus', 'Тижневий фокус'],
  ];

  /** components/layout LogoMark, as in the app shell. */
  const logo = `
    <span class="inline-flex items-center gap-2 text-xl font-semibold">
      <svg aria-hidden="true" viewBox="0 0 32 24" fill="currentColor" class="h-6 w-8 text-accent-bright"><path d="M0 24 11 4l6 10 3-5 12 15z" /></svg>
      <span>Archipelago</span>
    </span>`;

  /** The LocaleToggle of AuthLayout. */
  const localeToggle = ({ lang, state }) => {
    const link = (code, label) =>
      `<a href="?state=${state}&lang=${code}" ${code === lang ? 'aria-current="true"' : ''} class="focus-ring rounded-sm px-1 text-sm ${code === lang ? 'font-semibold text-foreground underline underline-offset-4' : 'text-muted-foreground hover:text-foreground'}">${label}</a>`;
    return `<div class="flex items-center gap-2">${link('en', 'EN')}${link('uk', 'УКР')}</div>`;
  };

  /** The shared progress indicator (EPIC-01 UI-AC-08): done, current and coming steps. */
  function progress({ t, step }) {
    const item = ([en, uk], index) => {
      const number = index + 1;
      const done = number < step;
      const current = number === step;
      const dot = done
        ? `<span class="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">${ui.icon('check', 'size-4')}</span>`
        : `<span aria-hidden="true" class="numeric flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-medium ${current ? 'bg-primary text-primary-foreground' : 'border border-input text-muted-foreground'}">${number}</span>`;
      const status = done
        ? t('completed', 'виконано')
        : current
          ? t('current step', 'поточний крок')
          : t('not started', 'не розпочато');
      return `
        <li ${current ? 'aria-current="step"' : ''} class="flex min-w-0 items-center gap-2">
          ${dot}
          <span class="text-sm ${current ? 'font-medium text-foreground' : 'hidden text-muted-foreground xs:inline'}">${t(en, uk)}</span>
          <span class="sr-only">(${t(`step ${number} of 3`, `крок ${number} з 3`)}, ${status})</span>
        </li>
        ${number < 3 ? `<li aria-hidden="true" class="h-px min-w-3 flex-1 ${done ? 'bg-primary' : 'bg-border'}"></li>` : ''}`;
    };
    return `<ol aria-label="${t('Setup steps', 'Кроки налаштування')}" class="flex items-center gap-2">${STEPS.map(item).join('')}</ol>`;
  }

  /**
   * One wizard page. `step`: 1–3; `content`: the form; `skipHref`: where Skip Setup leads in the
   * mockup (the Dashboard, or the Unsaved Changes state of a changed form);
   * `after`: toast or dialog drawn over the page.
   */
  function frame({
    t,
    lang,
    state,
    step,
    titleId = 'step-title',
    title,
    subtitle,
    content,
    skipHref,
    after = '',
  }) {
    return `
      <div class="relative min-h-dvh bg-background px-4 py-6">
        <div class="mx-auto flex w-full max-w-2xl justify-end">${localeToggle({ lang, state })}</div>
        <main class="mx-auto w-full max-w-2xl pt-8">
          <div class="card flex w-full flex-col gap-6 p-4 xs:p-6 sm:p-8">
            <div class="flex items-center justify-between gap-4">
              ${logo.replace('<span>Archipelago</span>', '<span class="sr-only xs:not-sr-only">Archipelago</span>')}
              <a href="${skipHref}" class="${ui.button('ghost', 'default', '-mr-2 h-auto min-h-9 text-right text-muted-foreground')}">${t('Skip Setup', 'Пропустити налаштування')}</a>
            </div>
            ${progress({ t, step })}
            <div>
              <h1 id="${titleId}" class="page-title">${title}</h1>
              <p class="page-subtitle">${subtitle}</p>
            </div>
            ${content}
          </div>
        </main>
        ${after}
      </div>`;
  }

  /** Welcome (EPIC-01 UI-05) in AuthFrame, with the Create First Project button EPIC-06 adds. */
  function welcome({ t, lang, state, startHref }) {
    const feature = (icon, title, description) => `
      <li class="flex items-start gap-4 text-left">
        <span class="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary">${ui.icon(icon, 'size-5')}</span>
        <div><p class="font-medium">${title}</p><p class="text-sm text-muted-foreground">${description}</p></div>
      </li>`;
    return `
      <div class="min-h-dvh bg-background px-4 py-6">
        <div class="mx-auto flex w-full max-w-md justify-end">${localeToggle({ lang, state })}</div>
        <main class="mx-auto w-full max-w-md pt-8">
          <div class="card flex w-full flex-col gap-6">
            <div class="flex justify-center">${logo}</div>
            <div class="text-center">
              <h1 class="page-title">${t('Welcome to Archipelago', 'Вітаємо в Archipelago')}</h1>
              <p class="page-subtitle">${t('A simple space to focus on what truly matters.', 'Простір, щоб зосередитися на справді важливому.')}</p>
            </div>
            <ul class="space-y-6">
              ${feature('target', t('Turn your priorities into projects', 'Перетворіть пріоритети на проєкти'), t('Choose what really matters right now.', 'Оберіть те, що справді важливо зараз.'))}
              ${feature('trending-up', t('Set meaningful goals', 'Ставте значущі цілі'), t('Break big ambitions into clear steps.', 'Розбийте великі амбіції на зрозумілі кроки.'))}
              ${feature('calendar-check', t('Keep a weekly focus', 'Тримайте тижневий фокус'), t('Stay aligned and make consistent progress.', 'Залишайтеся в узгодженості й рухайтеся послідовно.'))}
            </ul>
            <div class="flex flex-col justify-center gap-3 xs:flex-row">
              <a href="${startHref}" class="${ui.button()}">${t('Create First Project', 'Створити перший проєкт')}${ui.icon('arrow-right')}</a>
              <a href="#" class="${ui.button('outline')}">${t('Skip for Now', 'Пропустити поки що')}</a>
            </div>
          </div>
        </main>
      </div>`;
  }

  /** The Back action of a step: to Welcome from step 1, to the step before from steps 2 and 3. */
  const back = ({ t, href }) =>
    `<a href="${href}" class="${ui.button('outline', 'default', 'sm:mr-auto')}">${ui.icon('arrow-left')}${t('Back', 'Назад')}</a>`;

  /** A form of another epic inside the wizard: its own Cancel gives way to the wizard's Back. */
  const CANCEL = '#wizard-cancel';
  const withBack = (html, action) =>
    html.replace(new RegExp(`<a href="${CANCEL}"[^>]*>[^<]*</a>`), back(action));

  const NOTES = {
    frame:
      'The wizard frame (EPIC-01 UI-AC-06, UI-AC-08): no sidebar; the logo, Skip Setup, the progress indicator of three steps (done = check, current = filled and aria-current="step", coming = outlined; below 360 px only the current step shows its name) and the step heading, around the same form the product uses elsewhere (D-01-09). The card is wider than AuthFrame (max-w-2xl against max-w-md) because the forms have three Priority cards in a row; the illustrations of the PNG board are not drawn (no such assets exist). The steps of the indicator are not links: the wizard moves by its button, Back and Skip Setup.',
    back: "Owner, 2026-12-15: Back opens the step before in edit mode. A step whose record is not saved yet is the create form; a step whose record is saved is the edit form of the same record, so going back never creates a second Project or Goal (ONB-03: each save is its own committed operation). Back replaces the form's own Cancel, at the left of the actions (first on a narrow screen); browser Back does the same. On step 1 Back returns to Welcome. Back with a changed form is leaving it, so Unsaved Changes asks first (BRD FR-050); with an untouched form it leaves at once.",
    edit: 'The step reopened by Back: the edit form of the record this wizard saved, filled with its saved values. The button reads Save and Continue: with a change it saves the record and opens the next step; with no change it sends nothing and only opens the next step (it is never disabled here). The next step opens as create or as edit, by whether its own record is saved. No success message (BRD FR-049). This extends D-01-09, which made the create forms reusable, to the edit forms of EPIC-02 and EPIC-03.',
    skip: 'Skip Setup is on every step and goes straight to the Dashboard, never to the next step (ONB-AC-18, ONB-AC-19); what was saved on earlier steps stays (ONB-AC-21, ONB-AC-22) and nothing is created for the skipped ones (ONB-AC-20).',
    routes:
      'The steps are /onboarding/project, /onboarding/goal and /onboarding/weekly-focus under the (onboarding) layout of Welcome; the ids of the records the wizard saved are in the URL, so Back, Forward and a reload keep the step and its mode. The onboarding is offered only right after registration and is not resumed once it was left (ONB-07): a step opened later redirects to the Dashboard.',
  };

  window.Onboarding = { frame, welcome, withBack, back, CANCEL, NOTES };
})();
