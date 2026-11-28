/*
 * Shared runtime of the HTML mockups (docs/design/README.md → "HTML mockups").
 *
 * A mockup page loads, in this order: apps/web/src/styles/theme.css (the real color tokens),
 * this file, the Tailwind browser build and lucide. It then calls `Mockup.page({...})`.
 * The class strings below are copies of apps/web (button-variants.ts, field-surface.ts,
 * utilities.css, components.css, components/layout); when one of those changes, change it here.
 * Nothing in this folder is application code and nothing in apps/ imports it.
 */
(() => {
  const TAILWIND = String.raw`
@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-primary-hover: var(--primary-hover);
  --color-primary-active: var(--primary-active);
  --color-primary-soft: var(--primary-soft);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-pressed: var(--pressed);
  --color-accent-bright: var(--accent-bright);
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
  --radius-sm: calc(var(--radius) - 4px);
  --radius-md: calc(var(--radius) - 2px);
  --radius-lg: var(--radius);
  --font-sans: 'Geist', ui-sans-serif, system-ui, sans-serif;
}

@utility focus-ring {
  @apply focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2;
}
@utility field-focus {
  @apply outline-none focus-visible:border-2 focus-visible:border-accent-bright focus-visible:pl-[calc(0.75rem-1px)] aria-invalid:focus-visible:border-destructive;
}
@utility link {
  @apply text-primary rounded-sm underline-offset-4 hover:underline active:text-primary-active focus-ring;
}

@layer components {
  .page-title { @apply text-2xl font-semibold tracking-tight text-foreground; }
  .page-subtitle { @apply mt-1 text-sm text-muted-foreground; }
  .card { @apply rounded-lg border border-border bg-card p-5 text-card-foreground; }
  .status-icon { @apply mx-auto mb-4 flex size-16 items-center justify-center rounded-full; }
  .section-title { @apply text-base font-semibold text-foreground; }
  .badge { @apply inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium; }
  .badge-neutral { @apply bg-muted text-muted-foreground; }
  .badge-accent { @apply bg-primary-soft text-accent-foreground; }
  .badge-success { @apply bg-success-soft text-success; }
  .badge-warning { @apply bg-warning-soft text-warning; }
  .badge-info { @apply bg-info-soft text-info; }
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
    // Save and Restore (EPIC-02), as in components/ui/error-toast.tsx.
    success: {
      icon: 'circle-check',
      box: 'border-success bg-success-soft text-foreground',
      tint: 'text-success',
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

    /** Label + control + error, as components/ui/field.tsx renders it. */
    field: ({ id, label, required, control, error, extra = '' }) => `
      <div class="flex flex-col gap-1.5">
        <label for="${id}" class="text-sm font-medium text-foreground">${label}${
          required ? '<span aria-hidden="true" class="text-primary"> *</span>' : ''
        }</label>
        ${control}
        ${error ? `<p id="${id}-error" class="text-sm text-destructive">${error}</p>` : ''}
        ${extra}
      </div>`,

    /** Back link, title with badges, subtitle and the page actions (design README → Page header). */
    pageHeader: ({ back, title, badges = '', subtitle, actions = '' }) => `
      <div class="flex flex-col gap-3">
        ${
          back
            ? `<a href="${back.href}" class="link inline-flex items-center gap-1 self-start text-sm">${ui.icon('arrow-left')}${back.label}</a>`
            : ''
        }
        <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div class="min-w-0">
            <h1 class="page-title flex flex-wrap items-center gap-x-3 gap-y-1" tabindex="-1">
              <span class="break-words">${title}</span>${badges}
            </h1>
            ${subtitle ? `<p class="page-subtitle">${subtitle}</p>` : ''}
          </div>
          ${actions ? `<div class="flex shrink-0 flex-col gap-3 sm:flex-row">${actions}</div>` : ''}
        </div>
      </div>`,

    /** Inline message inside the page (an alert that is not a toast). */
    banner: ({ tone, title, description = '', role = 'status' }) => {
      const { box, tint } = TOAST_TONES[tone];
      const icon = tone === 'warning' ? 'triangle-alert' : TOAST_TONES[tone].icon;
      return `
      <div role="${role}" class="flex items-start gap-2 rounded-md border p-3 text-sm ${box}">
        ${ui.icon(icon, `mt-0.5 size-4 ${tint}`)}
        <div class="min-w-0 flex-1"><p class="font-medium">${title}</p>${
          description ? `<p>${description}</p>` : ''
        }</div>
      </div>`;
    },

    /** components/ui/error-toast.tsx inside the Toaster: top right, at header level. */
    toast: ({ tone, title, description = '', close = 'Close' }) => {
      const { icon, box, tint } = TOAST_TONES[tone];
      return `
      <div class="pointer-events-none absolute inset-x-4 top-1.5 z-50 flex justify-end">
        <div role="status" class="pointer-events-auto flex w-[min(calc(100vw-2rem),24rem)] items-start gap-2 rounded-md border p-3 text-sm shadow-sm ${box}">
          ${ui.icon(icon, `mt-0.5 size-4 ${tint}`)}
          <div class="min-w-0 flex-1"><p class="font-medium">${title}</p>${
            description ? `<p>${description}</p>` : ''
          }</div>
          <button type="button" aria-label="${close}" class="${ui.button('ghost', 'iconSm', '-m-1')}">${ui.icon('x')}</button>
        </div>
      </div>`;
    },

    /** Centered confirmation dialog over a dimmed page. */
    dialog: ({ title, body, actions, icon = 'triangle-alert' }) => `
      <div class="fixed inset-0 z-40 flex items-center justify-center bg-foreground/40 p-4">
        <div role="alertdialog" aria-modal="true" aria-labelledby="dialog-title" class="w-full max-w-md rounded-lg border border-border bg-card p-6 text-card-foreground shadow-lg">
          <div class="flex items-start gap-3">
            <span class="flex size-10 shrink-0 items-center justify-center rounded-full bg-warning-soft text-warning">${ui.icon(icon, 'size-5')}</span>
            <h2 id="dialog-title" class="section-title pt-2">${title}</h2>
          </div>
          <div class="mt-4 flex flex-col gap-3 text-sm">${body}</div>
          <div class="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">${actions}</div>
        </div>
      </div>`,

    /** Empty, load-error and similar blocks that replace a list or a card body. */
    stateBlock: ({ icon, tone = 'bg-muted text-muted-foreground', title, text, action = '' }) => `
      <div class="card flex flex-col items-center px-6 py-12 text-center">
        <span class="status-icon ${tone}">${ui.icon(icon, 'size-7')}</span>
        <h2 class="section-title">${title}</h2>
        <p class="mt-1 max-w-sm text-sm text-muted-foreground">${text}</p>
        ${action ? `<div class="mt-5">${action}</div>` : ''}
      </div>`,

    skeleton: (cls) => `<span class="block animate-pulse rounded-sm bg-pressed ${cls}"></span>`,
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

  function shell({ nav, t, query, content }) {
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
    const locale = (code, label, active) =>
      `<a href="${query({ lang: code })}" lang="${code}" aria-pressed="${active}" class="${ui.button('ghost', 'sm', active ? 'font-semibold underline' : 'text-muted-foreground')}">${label}</a>`;

    return `
    <div class="relative flex flex-1 flex-col">
      <header class="flex items-center gap-1 border-b bg-card px-4 py-2">
        <button type="button" aria-label="${t('Menu', 'Меню')}" class="${ui.button('ghost', 'icon', 'md:hidden')}">${ui.icon('menu', 'size-5')}</button>
        <a href="#" class="${ui.button('ghost', 'default', 'px-2 text-xl font-semibold')}">
          <span class="inline-flex items-center gap-2 text-xl font-semibold">
            <svg aria-hidden="true" viewBox="0 0 32 24" fill="currentColor" class="h-6 w-8 text-accent-bright"><path d="M0 24 11 4l6 10 3-5 12 15z" /></svg>
            Archipelago
          </span>
        </a>
        <div class="ml-auto flex items-center gap-1 md:gap-3">
          <div role="group" class="flex items-center gap-1 text-sm">
            ${locale('en', 'EN', t(true, false))}${locale('uk', 'УКР', t(false, true))}
          </div>
          <div aria-hidden="true" class="hidden h-6 w-px bg-border md:block"></div>
          <button type="button" class="${ui.button('ghost', 'default', 'px-1')}">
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
      ${current.note ? `<p class="max-w-4xl font-sans opacity-80">${escape(current.note)}</p>` : ''}
    </aside>`;
  }

  window.Mockup = {
    ui,
    /**
     * config: { epic, screen, nav, index?, shell?: false,
     *           states: [{ id, label, url, note?, shell?: false }], render({ state, t, lang, ui, query }) }
     * `?state=<id>&lang=en|uk` selects what is drawn; every control that changes it is a link.
     */
    page(config) {
      const params = new URLSearchParams(location.search);
      const lang = params.get('lang') === 'uk' ? 'uk' : 'en';
      const current = config.states.find((s) => s.id === params.get('state')) ?? config.states[0];
      const t = (en, uk) => (lang === 'uk' ? uk : en);
      const query = (change) => `?${new URLSearchParams({ state: current.id, lang, ...change })}`;

      document.addEventListener('DOMContentLoaded', () => {
        const content = config.render({ state: current.id, t, lang, ui, query });
        document.documentElement.lang = lang;
        document.title = `${config.screen} · ${current.label} — mockup`;
        document.body.className = 'flex min-h-dvh flex-col';
        document.body.innerHTML =
          bar({ config, current, lang, query }) +
          (config.shell === false || current.shell === false
            ? `<main class="flex-1 bg-background p-4 md:p-6">${content}</main>`
            : shell({ nav: config.nav, t, query, content }));
        window.lucide?.createIcons();
      });
    },
  };
})();
