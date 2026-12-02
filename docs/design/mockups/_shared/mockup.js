/*
 * Shared runtime of the HTML mockups (docs/design/README.md → "HTML mockups").
 *
 * A mockup page loads, in this order: apps/web/src/styles/theme.css (the real color tokens),
 * this file, the Tailwind browser build and lucide. It then calls `Mockup.page({...})`.
 * The class strings below are copies of apps/web (button-variants.ts, field-surface.ts,
 * utilities.css, components.css, components/ui, components/layout); when one of those changes,
 * change it here (docs/design/README.md → "Preparing an epic's mockups", step 1).
 * Nothing in this folder is application code and nothing in apps/ imports it.
 */
(() => {
  const TAILWIND = String.raw`
@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-primary-hover: var(--primary-hover);
  --color-primary-active: var(--primary-active);
  --color-primary-soft: var(--primary-soft);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-pressed: var(--pressed);
  --color-accent-bright: var(--accent-bright);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-destructive: var(--destructive);
  --color-destructive-active: var(--destructive-active);
  --color-success: var(--success);
  --color-success-soft: var(--success-soft);
  --color-warning: var(--warning);
  --color-warning-soft: var(--warning-soft);
  --color-info: var(--info);
  --color-info-soft: var(--info-soft);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);
  /* Approved 2026-11-28 (BRD FR-045, D34): 360 px, the width from which the header shows the EN / УКР toggle. */
  --breakpoint-xs: 22.5rem;
  --radius-sm: calc(var(--radius) - 4px);
  --radius-md: calc(var(--radius) - 2px);
  --radius-lg: var(--radius);
  /* theme.css takes the fonts from next/font; a mockup page loads Geist from Google Fonts. */
  --font-sans: 'Geist', ui-sans-serif, system-ui, sans-serif;
}

@utility focus-ring {
  @apply focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1;
}
@utility field-focus {
  @apply outline-none focus-visible:border-2 focus-visible:border-accent-bright focus-visible:pl-[calc(0.75rem-1px)] group-has-[button:focus-visible]:border-2 group-has-[button:focus-visible]:border-accent-bright group-has-[button:focus-visible]:pl-[calc(0.75rem-1px)] aria-invalid:focus-visible:border-destructive aria-invalid:group-has-[button:focus-visible]:border-destructive;
}
@utility link {
  @apply text-primary rounded-sm underline-offset-4 hover:underline active:text-primary-active focus-ring;
}

@layer components {
  .page-title { @apply text-2xl font-semibold tracking-tight text-foreground; }
  .page-subtitle { @apply mt-1 text-sm text-muted-foreground; }
  .card { @apply rounded-lg border border-border bg-card p-5 text-card-foreground; }
  .status-icon { @apply mx-auto mb-4 flex size-16 items-center justify-center rounded-full; }
  .state-block { @apply flex flex-col items-center text-center; }
  .state-block .status-icon > svg { @apply size-7; }
  .page-column { @apply mx-auto flex w-full max-w-6xl flex-col gap-6; }
  .section-title { @apply text-base font-semibold text-foreground; }
  .badge { @apply inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium; }
  .badge-neutral { @apply bg-muted text-muted-foreground; }
  .badge-accent { @apply bg-primary-soft text-accent-foreground; }
  .badge-success { @apply bg-success-soft text-success; }
  .badge-warning { @apply bg-warning-soft text-warning; }
  .badge-info { @apply bg-info-soft text-info; }
  .skeleton { @apply block animate-pulse rounded-sm bg-pressed; }
  .numeric { @apply tabular-nums; }
}

@layer base {
  * { @apply border-border outline-ring/50; }
  body { @apply bg-background font-sans text-foreground antialiased; }
}
`;
  document.write(`<style type="text/tailwindcss">${TAILWIND}</style>`);

  // --- copies of apps/web class strings ------------------------------------------------------
  const BUTTON =
    'focus-ring inline-flex cursor-pointer items-center justify-center gap-2 rounded-md text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-60 aria-disabled:pointer-events-none aria-disabled:opacity-60';
  const VARIANT = {
    default: 'bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active',
    outline:
      'border border-input bg-card text-foreground shadow-sm hover:bg-muted active:bg-pressed',
    ghost:
      'bg-transparent hover:bg-muted hover:text-foreground active:bg-pressed active:text-foreground',
    danger:
      'bg-transparent text-destructive underline-offset-4 hover:underline active:text-destructive-active',
  };
  const SIZE = {
    default: 'h-10 px-4',
    sm: 'h-8 px-2',
    icon: 'size-9',
    iconSm: 'size-6 rounded-sm',
  };
  const FIELD_SURFACE =
    'field-focus w-full rounded-md border border-input bg-card px-3 text-sm placeholder:text-muted-foreground aria-invalid:border-destructive disabled:cursor-not-allowed disabled:opacity-60';
  // components/ui/error-toast.tsx: a toast reports a failed action only (BRD FR-049).
  const TOAST_TONES = {
    destructive: {
      icon: 'circle-alert',
      box: 'border-destructive bg-card text-destructive',
      tint: '',
    },
    warning: {
      icon: 'clock',
      box: 'border-warning bg-warning-soft text-foreground',
      tint: 'text-warning',
    },
    info: { icon: 'info', box: 'border-info bg-info-soft text-foreground', tint: 'text-info' },
  };
  // components/ui/banner.tsx
  const BANNER_TONES = {
    info: { role: 'status', box: 'border-info bg-info-soft', icon: 'info', tint: 'text-info' },
    warning: {
      role: 'alert',
      box: 'border-warning bg-warning-soft',
      icon: 'triangle-alert',
      tint: 'text-warning',
    },
    destructive: {
      role: 'alert',
      box: 'border-destructive bg-card',
      icon: 'circle-alert',
      tint: 'text-destructive',
    },
  };

  const escape = (text) =>
    String(text).replace(
      /[&<>"]/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c],
    );

  const ui = {
    escape,
    /** buttonVariants({ variant, size }) + extra; like cn(), a class in `extra` replaces its group. */
    button: (variant = 'default', size = 'default', extra = '') => {
      const groups = [
        /^px-/,
        /^h-|^size-/,
        /^justify-/,
        /^(hidden|inline-flex)$/,
        /^text-(xs|sm|base|lg|xl)$/,
        /^gap-/,
        /^font-(medium|semibold)$/,
      ];
      const replaced = groups.filter((group) => extra.split(' ').some((c) => group.test(c)));
      const base = [
        BUTTON,
        VARIANT[variant],
        SIZE[size],
        variant === 'default' && size === 'default' ? 'shadow-sm' : '',
      ]
        .join(' ')
        .split(' ')
        .filter((c) => c && !replaced.some((group) => group.test(c)));
      return [...base, extra].filter(Boolean).join(' ');
    },
    input: `${FIELD_SURFACE} h-10 min-w-0`,
    textarea: `${FIELD_SURFACE} min-h-24 resize-y py-2 focus-visible:pt-[calc(0.5rem-1px)]`,
    icon: (name, cls = 'size-4') =>
      `<i data-lucide="${name}" class="${cls} shrink-0" aria-hidden="true"></i>`,
    spinner: () => ui.icon('loader-circle', 'size-4 animate-spin'),

    /** components/ui/field.tsx: label, control, hint, error. */
    field: ({ id, label, required, control, hint, error }) => `
      <div class="flex flex-col gap-1.5">
        <label for="${id}" class="text-sm font-medium text-foreground">${label}${
          required ? '<span aria-hidden="true" class="text-primary"> *</span>' : ''
        }</label>
        ${control}
        ${hint ? `<p id="${id}-hint" class="text-xs text-muted-foreground">${hint}</p>` : ''}
        ${error ? `<p id="${id}-error" class="text-sm text-destructive">${error}</p>` : ''}
      </div>`,

    /**
     * features/projects ProjectPageHeader: back link, title with badges, subtitle, page actions.
     * `actions` is the caller's markup, as in apps/web (a full-width button or a wrapping row).
     */
    pageHeader: ({ back, title, badges = '', subtitle, actions = '' }) => `
      <header class="flex flex-col gap-3">
        ${
          back
            ? `<a href="${back.href}" class="link inline-flex items-center gap-1 self-start text-sm">${ui.icon('arrow-left')}${back.label}</a>`
            : ''
        }
        <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div class="min-w-0">
            <h1 class="page-title flex flex-wrap items-center gap-x-3 gap-y-2 break-words" tabindex="-1">
              <span class="min-w-0 break-words">${title}</span>${badges}
            </h1>
            ${subtitle ? `<p class="page-subtitle">${subtitle}</p>` : ''}
          </div>
          ${actions}
        </div>
      </header>`,

    /**
     * components/ui/banner.tsx: a lasting state of the page; the role follows the tone.
     * `action` (a link under the text) and `id` are not in apps/web yet: EPIC-03 screen 16 adds them (approved 2026-11-28).
     */
    banner: ({ tone = 'info', title, description = '', action = '', id = '' }) => {
      const { role, box, icon, tint } = BANNER_TONES[tone];
      return `
      <div ${id ? `id="${id}"` : ''} role="${role}" class="flex items-start gap-3 rounded-lg border p-4 ${box}">
        ${ui.icon(icon, `size-5 ${tint}`)}
        <div class="min-w-0 flex-1">
          <h2 class="section-title">${title}</h2>
          ${description ? `<p class="mt-1 text-sm text-foreground">${description}</p>` : ''}
          ${action ? `<p class="mt-2 text-sm">${action}</p>` : ''}
        </div>
      </div>`;
    },

    /** components/ui/error-toast.tsx in the Toaster: top right, just below the header (D-02-14). */
    toast: ({ tone = 'destructive', title, description = '', close = 'Close' }) => {
      const { icon, box, tint } = TOAST_TONES[tone];
      return `
      <div class="pointer-events-none absolute right-4 top-16 z-30 flex justify-end">
        <div role="status" class="pointer-events-auto flex w-[min(calc(100vw-2rem),24rem)] items-start gap-2 rounded-md border p-3 text-sm shadow-sm ${box}">
          ${ui.icon(icon, `size-4 ${tint}`)}
          <div class="min-w-0 flex-1"><p class="font-medium">${title}</p>${
            description ? `<p>${description}</p>` : ''
          }</div>
          <button type="button" aria-label="${close}" class="${ui.button('ghost', 'iconSm', '-m-1')}">${ui.icon('x')}</button>
        </div>
      </div>`;
    },

    /** components/ui/confirm-dialog.tsx: title, one sentence, optional body, actions. */
    dialog: ({ title, description, body = '', actions }) => `
      <div class="fixed inset-0 z-40 bg-foreground/40"></div>
      <div role="dialog" aria-modal="true" aria-labelledby="dialog-title" aria-describedby="dialog-description" class="fixed left-1/2 top-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 flex-col gap-4 overflow-y-auto rounded-lg border bg-card p-6">
        <h2 id="dialog-title" class="section-title">${title}</h2>
        <p id="dialog-description" class="text-sm text-foreground">${description}</p>
        ${body}
        <div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">${actions}</div>
      </div>`,

    /**
     * components/ui/state-block.tsx: Empty, load Error and similar blocks.
     * `inline`: inside another card, with no surface of its own and no heading.
     */
    stateBlock: ({
      icon,
      tone = 'bg-muted text-muted-foreground',
      title,
      text,
      action = '',
      inline = false,
    }) => `
      <div class="state-block px-6 ${inline ? 'py-8' : 'card py-12'}">
        <span class="status-icon ${tone}">${ui.icon(icon, '')}</span>
        ${inline ? `<p class="text-sm font-medium">${title}</p>` : `<h2 class="section-title">${title}</h2>`}
        <p class="page-subtitle max-w-sm">${text}</p>
        ${action ? `<div class="mt-6">${action}</div>` : ''}
      </div>`,

    skeleton: (cls) => `<span class="skeleton ${cls}"></span>`,

    /** A filter that lives in the URL: one pill link of the row (design README → Filters). */
    pill: ({ href, label, selected }) =>
      `<a href="${href}" ${selected ? 'aria-current="page"' : ''} class="focus-ring inline-flex h-8 items-center rounded-full border px-3 text-sm transition-colors ${
        selected
          ? 'border-primary bg-primary-soft font-medium text-primary'
          : 'border-input bg-card text-foreground hover:bg-muted active:bg-pressed'
      }">${label}</a>`,

    /**
     * components/ui/unsaved-changes-dialog.tsx (BRD FR-050, D-02-24): shown when a changed create
     * or edit form is left by anything but Cancel. Stay on Page has the initial focus.
     */
    unsavedChangesDialog: ({ t, stayHref, discardHref }) =>
      ui.dialog({
        title: t('Unsaved changes', 'Незбережені зміни'),
        description: t(
          'You have changes that are not saved. If you leave this page, they will be lost.',
          'Ви маєте незбережені зміни. Якщо ви залишите цю сторінку, їх буде втрачено.',
        ),
        actions: `
          <a href="${stayHref}" class="${ui.button('outline')}">${t('Stay on Page', 'Залишитися на сторінці')}</a>
          <a href="${discardHref}" class="${ui.button()}">${t('Discard Changes', 'Відхилити зміни')}</a>`,
      }),
  };

  /** The notes every create and edit form mockup carries (BRD FR-050, FR-051). */
  const NOTES = {
    enter:
      'Enter (BRD FR-051): in a single-line field or the group of options it moves the focus to the next field and does not submit; in a multi-line field it is a new line; the form is submitted by its button or Ctrl/Cmd+Enter.',
    unsaved:
      "BRD FR-050, D-02-23…25: leaving the changed form by a link, the navigation, browser Back, the language control or Log out opens this dialog. Stay on Page (initial focus; also Esc and a click outside) keeps the edits; Discard Changes leaves. Cancel on the form, an unchanged form and a just-saved form leave without it. Closing or reloading the tab shows the browser's own confirmation.",
  };

  // --- app shell (components/layout) ---------------------------------------------------------
  const NAV = [
    ['dashboard', 'house', 'Dashboard', 'Дашборд', 'main'],
    ['projects', 'layers', 'Projects', 'Проєкти', 'main'],
    ['goals', 'target', 'Goals', 'Цілі', 'main'],
    ['contributions', 'calendar', 'Contributions', 'Внески', 'main'],
    ['weeklyFocus', 'alarm-clock-check', 'Weekly Focus', 'Тижневий фокус', 'main'],
    ['reflection', 'refresh-cw', 'Reflection', 'Рефлексія', 'main'],
    ['settings', 'settings', 'Settings', 'Налаштування', 'workspace'],
    ['account', 'user', 'Account', 'Акаунт', 'workspace'],
  ];

  function shell({ nav, t, query, content, menu }) {
    const item = ([key, icon, en, uk]) => `
      <li><a href="#" ${key === nav ? 'aria-current="page"' : ''} class="focus-ring flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors ${
        key === nav
          ? 'bg-primary-soft font-medium text-primary'
          : 'text-foreground hover:bg-muted active:bg-pressed'
      }">${ui.icon(icon, 'size-5')}<span>${t(en, uk)}</span></a></li>`;
    const group = (name) =>
      `<ul class="flex flex-col gap-1">${NAV.filter((n) => n[4] === name)
        .map(item)
        .join('')}</ul>`;
    const LOCALES = [
      ['en', 'EN', t(true, false)],
      ['uk', 'УКР', t(false, true)],
    ];
    const current = t('EN', 'УКР');
    // features/i18n LocaleToggle: shown from 360 px (`xs`).
    const toggle = `
      <div role="group" aria-label="${t('Language', 'Мова')}" class="hidden items-center gap-1 text-sm xs:flex">
        ${LOCALES.map(
          ([code, label, active]) =>
            `<a href="${query({ lang: code })}" lang="${code}" aria-pressed="${active}" class="${ui.button('ghost', 'sm', active ? 'font-semibold underline' : 'text-muted-foreground')}">${label}</a>`,
        ).join('')}
      </div>`;
    // 320–359 px (BRD FR-045, D34): the same two languages as a menu; a disclosure like ProfileMenu.
    const isOpen = menu === 'lang';
    const languageMenu = `
      <div class="relative xs:hidden">
        <a href="${query(isOpen ? {} : { menu: 'lang' })}" role="button" aria-expanded="${isOpen}" aria-controls="language-menu" aria-label="${t('Language', 'Мова')}: ${current}" class="${ui.button('ghost', 'sm', 'gap-1 px-1 font-semibold')}">
          <span lang="${t('en', 'uk')}">${current}</span>${ui.icon('chevron-down', 'size-4 text-muted-foreground')}
        </a>
        ${
          isOpen
            ? `<ul id="language-menu" class="absolute right-0 top-full z-30 mt-2 flex min-w-28 flex-col gap-1 rounded-lg border border-border bg-card p-1 text-card-foreground shadow-md">
                ${LOCALES.map(
                  ([code, label, active]) => `
                  <li><a href="${query({ lang: code })}" lang="${code}" ${active ? 'aria-current="true"' : ''} class="focus-ring flex items-center justify-between gap-3 rounded-md px-3 py-2 text-sm transition-colors ${
                    active
                      ? 'bg-primary-soft font-medium text-primary'
                      : 'text-foreground hover:bg-muted active:bg-pressed'
                  }">${label}${active ? ui.icon('check') : ''}</a></li>`,
                ).join('')}
              </ul>`
            : ''
        }
      </div>`;

    return `
    <div class="relative flex flex-1 flex-col">
      <header class="flex items-center gap-1 border-b bg-card px-2 py-2 xs:px-4">
        <button type="button" aria-label="${t('Menu', 'Меню')}" class="${ui.button('ghost', 'icon', 'shrink-0 xs:shrink md:hidden')}">${ui.icon('menu', 'size-5')}</button>
        <a href="#" class="${ui.button('ghost', 'default', 'px-1 text-xl font-semibold xs:px-2')}">
          <span class="inline-flex items-center gap-2 text-xl font-semibold">
            <svg aria-hidden="true" viewBox="0 0 32 24" fill="currentColor" class="h-6 w-8 text-accent-bright"><path d="M0 24 11 4l6 10 3-5 12 15z" /></svg>
            Archipelago
          </span>
          <span class="sr-only">, ${t('Dashboard', 'Дашборд')}</span>
        </a>
        <div class="ml-auto flex items-center gap-1 md:gap-3">
${toggle}${languageMenu}
          <div aria-hidden="true" class="hidden h-6 w-px bg-border md:block"></div>
          <button type="button" class="${ui.button('ghost', 'default', 'px-0 xs:px-1')}">
            <span aria-hidden="true" class="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-medium text-accent-foreground">AN</span>
            <span class="sr-only text-sm font-medium md:not-sr-only">Alla Nasypana</span>
            ${ui.icon('chevron-down', 'hidden size-4 md:block')}
          </button>
        </div>
      </header>
      <div class="flex flex-1">
        <nav class="hidden w-60 shrink-0 flex-col gap-4 border-r bg-card p-3 md:flex">
          <div class="flex flex-1 flex-col gap-6">
            ${group('main')}
            <div class="flex flex-col gap-2">
              <p class="px-3 text-xs text-muted-foreground">${t('Workspace', 'Робочий простір')}</p>
              ${group('workspace')}
            </div>
          </div>
          <button type="button" class="${ui.button('ghost', 'default', 'justify-start px-3 text-muted-foreground')}">${ui.icon('chevrons-left', 'size-5')}<span>${t('Collapse', 'Згорнути')}</span></button>
        </nav>
        <main class="min-w-0 flex-1 bg-background p-4 md:p-6">${content}</main>
      </div>
    </div>`;
  }

  // --- annotation bar: screen, URL and state (EPIC-02 §4: mandatory on every mockup) -----------
  function bar({ config, current, lang, query }) {
    const states = config.states
      .map(
        (s) =>
          `<a href="${query({ state: s.id })}" class="rounded-sm px-2 py-0.5 ${
            s.id === current.id ? 'bg-background font-semibold text-foreground' : 'hover:underline'
          }">${escape(s.label)}</a>`,
      )
      .join('');
    return `
    <aside aria-label="Mockup annotations" class="flex flex-col gap-1 bg-foreground px-4 py-2 font-mono text-xs text-background">
      <div class="flex flex-wrap items-center gap-x-4 gap-y-1">
        <a href="${config.index ?? 'index.html'}" class="underline">← ${escape(config.epic)}</a>
        <strong>${escape(config.screen)}</strong>
        <span>/${lang}${escape(current.url)}</span>
      </div>
      <div class="flex flex-wrap items-center gap-x-1 gap-y-1"><span class="pr-1">State:</span>${states}</div>
      ${current.note ? `<p class="max-w-4xl font-sans opacity-80">${escape(current.note).replaceAll('PROPOSAL', '<strong class="text-warning">PROPOSAL</strong>')}</p>` : ''}
    </aside>`;
  }

  window.Mockup = {
    ui,
    NOTES,
    /**
     * config: { epic, screen, nav, index?, shell?: false,
     *           states: [{ id, label, url, note?, shell?: false }], render({ state, t, lang, ui, query }) }
     * `?state=<id>&lang=en|uk` selects what is drawn; every control that changes it is a link.
     * `&menu=lang` opens the language menu of the narrow header; `&bar=0` hides the annotation bar
     * (a page shown inside a frame of fixed width, foundations/app-shell.html).
     */
    page(config) {
      const params = new URLSearchParams(location.search);
      const lang = params.get('lang') === 'uk' ? 'uk' : 'en';
      const current = config.states.find((s) => s.id === params.get('state')) ?? config.states[0];
      const t = (en, uk) => (lang === 'uk' ? uk : en);
      const hasBar = params.get('bar') !== '0';
      const query = (change) =>
        `?${new URLSearchParams({ state: current.id, lang, ...(hasBar ? {} : { bar: '0' }), ...change })}`;

      document.addEventListener('DOMContentLoaded', () => {
        const content = config.render({ state: current.id, t, lang, ui, query });
        document.documentElement.lang = lang;
        document.title = `${config.screen} · ${current.label} — mockup`;
        document.body.className = 'flex min-h-dvh flex-col';
        document.body.innerHTML =
          (hasBar ? bar({ config, current, lang, query }) : '') +
          (config.shell === false || current.shell === false
            ? `<main class="flex-1 bg-background p-4 md:p-6">${content}</main>`
            : shell({ nav: config.nav, t, query, content, menu: params.get('menu') }));
        window.lucide?.createIcons();
      });
    },
  };
})();
