/* Pieces the system-page mockups share: the page-level state block and the frame without the app shell. */
(() => {
  const { ui } = window.Mockup;

  /**
   * A state that replaces the whole page: status icon, code, h1, text and at most two actions.
   * The same block is used inside the app shell and inside the frame below.
   */
  const pageState = ({
    icon,
    tone = 'bg-muted text-muted-foreground',
    code,
    title,
    text,
    actions = '',
    surface = true,
  }) => `
    <div class="${surface ? 'card ' : ''}flex flex-col items-center px-6 ${surface ? 'py-12' : 'py-2'} text-center">
      <span class="status-icon ${tone}">${ui.icon(icon, 'size-7')}</span>
      ${code ? `<p class="numeric text-sm font-medium text-muted-foreground">${code}</p>` : ''}
      <h1 class="page-title mt-1" tabindex="-1">${title}</h1>
      <p class="mt-2 max-w-sm text-sm text-muted-foreground">${text}</p>
      ${actions ? `<div class="mt-6 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:justify-center">${actions}</div>` : ''}
    </div>`;

  /** The page column of the app shell (design README → Page column). */
  const inShell = (content) =>
    `<div class="mx-auto flex w-full max-w-6xl flex-col gap-6">${content}</div>`;

  /** components/layout/auth-layout.tsx: no sidebar, a centered card with the logo. */
  const frame = ({ content, toggle = '' }) => `
    <div class="mx-auto flex w-full max-w-md justify-end">${toggle}</div>
    <div class="mx-auto w-full max-w-md pt-8">
      <div class="card flex w-full flex-col gap-6">
        <div class="flex justify-center">
          <span class="inline-flex items-center gap-2 text-xl font-semibold">
            <svg aria-hidden="true" viewBox="0 0 32 24" fill="currentColor" class="h-6 w-8 text-accent-bright"><path d="M0 24 11 4l6 10 3-5 12 15z" /></svg>
            Archipelago
          </span>
        </div>
        ${content}
      </div>
    </div>`;

  const localeToggle = ({ t, query }) => {
    const item = (code, label, active) =>
      `<a href="${query({ lang: code })}" lang="${code}" aria-pressed="${active}" class="${ui.button('ghost', 'sm', active ? 'font-semibold underline' : 'text-muted-foreground')}">${label}</a>`;
    return `<div role="group" class="flex items-center gap-1 text-sm">${item('en', 'EN', t(true, false))}${item('uk', 'УКР', t(false, true))}</div>`;
  };

  const action = (variant, icon, label, extra = '') =>
    `<a href="#" class="${ui.button(variant, 'default', extra)}">${icon ? ui.icon(icon) : ''}${label}</a>`;

  window.SystemPages = { pageState, inShell, frame, localeToggle, action };
})();
