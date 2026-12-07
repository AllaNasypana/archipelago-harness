import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { TestProviders } from '@/test/render-with-i18n';
import { Select, type SelectOption } from './select';

const NAMES = [
  'Alpha',
  'Beta',
  'Gamma',
  'Delta',
  'Epsilon',
  'Zeta',
  'Eta',
  'Theta',
  'Iota',
  'Kappa',
];
const optionsOf = (count: number): SelectOption[] =>
  NAMES.slice(0, count).map((label) => ({ value: label.toLowerCase(), label }));
const NINE = optionsOf(9);
const WITH_ALL_8: SelectOption[] = [{ value: '', label: 'All projects' }, ...optionsOf(7)];
const WITH_ALL_9: SelectOption[] = [{ value: '', label: 'All projects' }, ...optionsOf(8)];

type HarnessProps = {
  initial?: string;
  options?: SelectOption[];
  onValueChange?: (value: string) => void;
  onSubmit?: () => void;
  onFormKeyDown?: (key: string) => void;
  searchPlaceholder?: string;
};

/** A controlled labelled Select in a form with tabbable neighbours. */
function Harness({
  initial = '',
  options = NINE,
  onValueChange,
  onSubmit,
  onFormKeyDown,
  searchPlaceholder,
}: HarnessProps) {
  const [value, setValue] = useState(initial);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit?.();
      }}
      onKeyDown={(event) => onFormKeyDown?.(event.key)}
    >
      <button type="button">Before</button>
      <label htmlFor="project-field">Project</label>
      <Select
        id="project-field"
        placeholder="Select a project"
        options={options}
        searchPlaceholder={searchPlaceholder}
        value={value}
        onValueChange={(next) => {
          setValue(next);
          onValueChange?.(next);
        }}
      />
      <button type="button">After</button>
      <button type="submit">Save</button>
    </form>
  );
}

function setup(props: HarnessProps = {}) {
  const user = userEvent.setup({ pointerEventsCheck: 0 });
  const view = render(
    <TestProviders>
      <Harness {...props} />
    </TestProviders>,
  );
  return { user, ...view };
}

const trigger = () => screen.getByRole('combobox', { name: 'Project', hidden: true });
const search = () => screen.getByRole('textbox', { name: 'Search' });
const noSearch = () => screen.queryByRole('textbox', { name: 'Search' });
const list = () => screen.queryByRole('listbox');
const closed = () => waitFor(() => expect(list()).toBeNull());
const listed = () => screen.queryAllByRole('option').map((option) => option.textContent);
const allMounted = () =>
  within(screen.getByRole('listbox')).getAllByRole('option', { hidden: true });
const option = (name: string) => screen.getByRole('option', { name });
const focusTrigger = () => act(() => trigger().focus());

async function open(props: HarnessProps = {}) {
  const view = setup(props);
  focusTrigger();
  await view.user.keyboard('{Enter}');
  await screen.findByRole('listbox');
  return view;
}

/** Opens with the keyboard and waits for the search field to take the focus. */
async function openSearch(props: HarnessProps = {}) {
  const view = await open(props);
  await waitFor(() => expect(search()).toHaveFocus());
  return view;
}

describe('Select without a search field (AC-7, P-1, P-2)', () => {
  it.each([
    ['3 options', optionsOf(3)],
    ['4 options', optionsOf(4)],
    ['8 options', optionsOf(8)],
    ['"All ..." and 7 more', WITH_ALL_8],
  ])('shows no search field and keeps the plain listbox with %s (AC-7)', async (_name, options) => {
    await open({ options });

    expect(noSearch()).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(trigger()).not.toHaveAttribute('aria-haspopup', 'dialog');
    expect(list()).toBeInTheDocument();
    expect(listed()).toHaveLength(options.length);
  });

  it('keeps the focus on an option, not in a field, when the list opens (AC-7)', async () => {
    await open({ options: optionsOf(4) });

    await waitFor(() => expect(screen.getAllByRole('option')).toContain(document.activeElement));
  });
});

describe('Select search field markup (AC-7, P-1, accessibility)', () => {
  it.each([
    ['9 options', NINE],
    ['"All ..." and 8 more', WITH_ALL_9],
  ])('shows a labelled field in a dialog over a listbox with %s (AC-7)', async (_name, options) => {
    await open({ options });

    const dialog = screen.getByRole('dialog', { name: 'Project' });
    expect(trigger()).toHaveAttribute('aria-haspopup', 'dialog');
    expect(within(dialog).getByRole('textbox', { name: 'Search' })).toBe(search());
    expect(search()).toHaveAttribute('placeholder', 'Search');
    expect(search()).toHaveAttribute('type', 'text');
    expect(search()).toHaveAttribute('autocomplete', 'off');
    const listbox = within(dialog).getByRole('listbox');
    expect(listbox.id).not.toBe('');
    expect(search()).toHaveAttribute('aria-controls', listbox.id);
    expect(listbox.contains(search())).toBe(false);
    expect(within(listbox).getAllByRole('option')).toHaveLength(options.length);
  });

  it('draws a decorative search icon (AC-7)', async () => {
    await open();

    expect(search().parentElement?.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('shows the Ukrainian label with the uk locale (AC-7)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(
      <TestProviders locale="uk">
        <label htmlFor="p">Проєкт</label>
        <Select id="p" options={NINE} value="" onValueChange={() => {}} />
      </TestProviders>,
    );

    await user.click(screen.getByRole('combobox', { name: 'Проєкт', hidden: true }));

    expect(await screen.findByRole('textbox', { name: 'Пошук' })).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Проєкт' })).toBeInTheDocument();
  });
});

describe('Select search focus on open (AC-7)', () => {
  it('a keyboard open focuses the field (AC-7)', async () => {
    await openSearch();

    expect(list()).toBeInTheDocument();
  });

  it('a mouse open focuses the field (AC-7)', async () => {
    const { user } = setup();

    await user.click(trigger());
    await screen.findByRole('listbox');

    await waitFor(() => expect(search()).toHaveFocus());
  });

  it('a touch open does not focus the field, so no virtual keyboard rises (AC-7)', async () => {
    const { user } = setup();

    await user.pointer({ keys: '[TouchA]', target: trigger() });
    await screen.findByRole('listbox');
    await act(() => new Promise<void>((resolve) => setTimeout(resolve, 30)));

    expect(search()).not.toHaveFocus();
  });
});

describe('Select search typing (AC-7, P-3, P-4)', () => {
  it('narrows the options as you type and keeps the others mounted as hidden and disabled (AC-7, F8)', async () => {
    const onValueChange = vi.fn();
    const { user } = await openSearch({ onValueChange });

    await user.keyboard('eta');

    expect(listed()).toEqual(['Beta', 'Zeta', 'Eta', 'Theta']);
    expect(allMounted()).toHaveLength(9);
    for (const name of ['Alpha', 'Gamma', 'Delta', 'Epsilon', 'Iota']) {
      const hidden = allMounted().find((mounted) => mounted.textContent === name);
      expect(hidden).toHaveAttribute('hidden');
      expect(hidden).toHaveAttribute('data-disabled');
    }
    expect(onValueChange).not.toHaveBeenCalled();
    expect(trigger().textContent).toBe('Select a project');
  });

  it('matches case-insensitively and by substring (AC-7, P-3)', async () => {
    const { user } = await openSearch();

    await user.keyboard('ZET');

    expect(listed()).toEqual(['Zeta']);
  });

  it('trims the query (AC-7, P-3)', async () => {
    const { user } = await openSearch();

    await user.keyboard(' zet ');

    expect(listed()).toEqual(['Zeta']);
  });

  it('lists everything again for an empty query (AC-7, P-3)', async () => {
    const { user } = await openSearch();

    await user.keyboard('zet{Backspace}{Backspace}{Backspace}');

    expect(listed()).toHaveLength(9);
  });

  it('filters the "All ..." option like any other (AC-7, P-3)', async () => {
    const { user } = await openSearch({ options: WITH_ALL_9 });

    await user.keyboard('all');

    expect(listed()).toEqual(['All projects']);
  });

  it('says "No matches" in a status, lists no option and keeps the value (AC-7, P-4)', async () => {
    const onValueChange = vi.fn();
    const { user } = await openSearch({ initial: 'beta', onValueChange });

    await user.keyboard('qqq');

    expect(screen.getByRole('status')).toHaveTextContent('No matches');
    expect(listed()).toEqual([]);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(trigger().textContent).toBe('Beta');
  });

  it('removes "No matches" when something matches again (AC-7, P-4)', async () => {
    const { user } = await openSearch();
    await user.keyboard('qqq');
    expect(screen.getByRole('status')).toBeInTheDocument();

    await user.keyboard('{Backspace}{Backspace}{Backspace}');

    expect(screen.queryByRole('status')).toBeNull();
    expect(listed()).toHaveLength(9);
  });

  it('never shows "No matches" for a short list (AC-7)', async () => {
    await open({ options: optionsOf(4) });

    expect(screen.queryByRole('status')).toBeNull();
  });

  it('Home, End and Space edit the query and do not move Radix (AC-7)', async () => {
    const { user } = await openSearch();

    await user.keyboard('a b{Home}{End}');

    expect(search()).toHaveValue('a b');
    expect(search()).toHaveFocus();
    expect(listed()).toEqual([]);
  });

  it('keeps the chosen option checked while it is filtered out and again when it returns (AC-7)', async () => {
    const { user } = await openSearch({ initial: 'epsilon' });
    expect(option('Epsilon')).toHaveAttribute('aria-selected', 'true');

    await user.keyboard('zet');
    await user.keyboard('{Backspace}{Backspace}{Backspace}');

    expect(option('Epsilon')).toHaveAttribute('aria-selected', 'true');
  });

  it('F8: the field keeps the focus while the chosen option (the 5th of 9) is hidden and when it returns (AC-7)', async () => {
    const { user } = await openSearch({ initial: 'epsilon' });

    await user.keyboard('z');
    expect(screen.queryByRole('option', { name: 'Epsilon' })).toBeNull();
    expect(search()).toHaveFocus();

    await user.keyboard('et');
    expect(search()).toHaveValue('zet');
    expect(search()).toHaveFocus();

    await user.keyboard('{Backspace}{Backspace}{Backspace}');
    expect(option('Epsilon')).toBeInTheDocument();
    expect(search()).toHaveValue('');
    expect(search()).toHaveFocus();
    await act(() => new Promise<void>((resolve) => setTimeout(resolve, 30)));
    expect(search()).toHaveFocus();
  });
});

describe('Select search hand-off between field and options (AC-7)', () => {
  it('ArrowDown in the field focuses the first listed option (AC-7)', async () => {
    const { user } = await openSearch();
    await user.keyboard('eta');

    await user.keyboard('{ArrowDown}');

    expect(option('Beta')).toHaveFocus();
  });

  it('ArrowUp from the first listed option returns to the field (AC-7)', async () => {
    const { user } = await openSearch();
    await user.keyboard('eta{ArrowDown}');
    expect(option('Beta')).toHaveFocus();

    await user.keyboard('{ArrowUp}');

    expect(search()).toHaveFocus();
  });

  it('ArrowUp in the field stays in the field and does not reach the last option (AC-7)', async () => {
    const { user } = await openSearch();

    await user.keyboard('{ArrowUp}');

    expect(search()).toHaveFocus();
    expect(option('Iota')).not.toHaveFocus();
  });

  it('the Arrow keys stop at the last listed option and skip the hidden ones (AC-3, AC-7)', async () => {
    const { user } = await openSearch();
    await user.keyboard('eta{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}');

    expect(option('Theta')).toHaveFocus();
  });

  it('a letter on an option goes to the field and its query (AC-7)', async () => {
    const { user } = await openSearch();
    await user.keyboard('{ArrowDown}');
    expect(option('Alpha')).toHaveFocus();

    await user.keyboard('z');

    expect(search()).toHaveFocus();
    expect(search()).toHaveValue('z');
    expect(listed()).toEqual(['Zeta']);
  });

  it('F15: a letter that hides the focused option leaves the focus in the field (AC-7)', async () => {
    const { user } = await openSearch();
    await user.keyboard('{ArrowDown}');
    expect(option('Alpha')).toHaveFocus();

    await user.keyboard('q');

    expect(screen.queryByRole('option', { name: 'Alpha' })).toBeNull();
    expect(search()).toHaveFocus();
    expect(search()).toHaveValue('q');
  });

  it('a pointer leaving an option returns the focus to the field, not to the list (AC-7)', async () => {
    const { user } = await openSearch();
    await user.hover(option('Gamma'));
    await waitFor(() => expect(option('Gamma')).toHaveFocus());

    await user.unhover(option('Gamma'));

    await waitFor(() => expect(search()).toHaveFocus());
  });
});

describe('Select search Enter (AC-7, P-6, FR-051)', () => {
  it('chooses the first listed match, closes, focuses the select (AC-7, P-6)', async () => {
    const onValueChange = vi.fn();
    const { user } = await openSearch({ onValueChange });

    await user.keyboard('eta{Enter}');

    await closed();
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('beta');
    expect(trigger().textContent).toBe('Beta');
    await waitFor(() => expect(trigger()).toHaveFocus());
    expect(list()).toBeNull();
  });

  it('keeps the value when the list was empty-queried and Enter is pressed (AC-7, P-6)', async () => {
    const onValueChange = vi.fn();
    const { user } = await openSearch({ initial: 'gamma', onValueChange });

    await user.keyboard('{Enter}');

    expect(list()).toBeInTheDocument();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(trigger().textContent).toBe('Gamma');
    expect(search()).toHaveFocus();
  });

  it('chooses nothing when no option matches (AC-7, P-6)', async () => {
    const onValueChange = vi.fn();
    const { user } = await openSearch({ initial: 'gamma', onValueChange });

    await user.keyboard('qqq{Enter}');

    expect(list()).toBeInTheDocument();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(trigger().textContent).toBe('Gamma');
  });

  it('does not call onValueChange when the first match is the current value (AC-7, P-6)', async () => {
    const onValueChange = vi.fn();
    const { user } = await openSearch({ initial: 'zeta', onValueChange });

    await user.keyboard('zet{Enter}');

    await closed();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(trigger().textContent).toBe('Zeta');
  });

  it('a held Enter in the field chooses nothing (AC-7)', async () => {
    const onValueChange = vi.fn();
    const { user } = await openSearch({ onValueChange });
    await user.keyboard('zet');

    fireEvent.keyDown(search(), { key: 'Enter', repeat: true });
    fireEvent.keyDown(search(), { key: 'Enter', repeat: true });

    expect(onValueChange).not.toHaveBeenCalled();
    expect(list()).toBeInTheDocument();
  });

  it.each([
    ['Enter', '{Enter}'],
    ['Ctrl+Enter', '{Control>}{Enter}{/Control}'],
    ['Cmd+Enter', '{Meta>}{Enter}{/Meta}'],
  ])('%s in the field never reaches the form and submits nothing (AC-7)', async (_name, keys) => {
    const onFormKeyDown = vi.fn();
    const onSubmit = vi.fn();
    const { user } = await openSearch({ onFormKeyDown, onSubmit });
    await user.keyboard('zet');
    onFormKeyDown.mockClear();

    await user.keyboard(keys);

    expect(onFormKeyDown).not.toHaveBeenCalledWith('Enter');
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe('Select search choosing, closing, reopening (AC-3, AC-7, P-5)', () => {
  it('a click on a filtered option chooses it once (AC-7)', async () => {
    const onValueChange = vi.fn();
    const { user } = await openSearch({ onValueChange });
    await user.keyboard('eta');

    await user.click(option('Theta'));

    await closed();
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('theta');
    await waitFor(() => expect(trigger()).toHaveFocus());
  });

  it.each([
    ['Enter', '{Enter}'],
    ['Space', ' '],
  ])('%s on a highlighted option chooses it as in AC-3 (AC-7)', async (_name, keys) => {
    const onValueChange = vi.fn();
    const { user } = await openSearch({ onValueChange });
    await user.keyboard('eta{ArrowDown}{ArrowDown}');

    await user.keyboard(keys);

    await closed();
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('zeta');
    await waitFor(() => expect(trigger()).toHaveFocus());
  });

  it('Escape closes without a change and keeps the focus on the select (AC-7)', async () => {
    const onValueChange = vi.fn();
    const { user } = await openSearch({ initial: 'beta', onValueChange });
    await user.keyboard('zet');

    await user.keyboard('{Escape}');

    await closed();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(trigger().textContent).toBe('Beta');
    await waitFor(() => expect(trigger()).toHaveFocus());
  });

  it.each([
    ['Tab', '{Tab}', 'After'],
    ['Shift+Tab', '{Shift>}{Tab}{/Shift}', 'Before'],
  ])(
    '%s in the field closes without a change and moves the focus on (AC-7)',
    async (_name, keys, next) => {
      const onValueChange = vi.fn();
      const { user } = await openSearch({ onValueChange });
      await user.keyboard('zet');

      await user.keyboard(keys);

      await closed();
      expect(onValueChange).not.toHaveBeenCalled();
      await waitFor(() => expect(screen.getByRole('button', { name: next })).toHaveFocus());
    },
  );

  it('a tap outside closes without a change (AC-7)', async () => {
    const onValueChange = vi.fn();
    const { user } = await openSearch({ onValueChange });
    await user.keyboard('zet');

    await user.click(document.body);

    await closed();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('clears the query whenever the list closes: reopened it is empty and lists everything (P-5)', async () => {
    const { user } = await openSearch();
    await user.keyboard('zet{Escape}');
    await closed();

    await user.keyboard('{Enter}');
    await screen.findByRole('listbox');

    await waitFor(() => expect(search()).toHaveFocus());
    expect(search()).toHaveValue('');
    expect(listed()).toHaveLength(9);
  });

  it('clears the query after a choice (P-5)', async () => {
    const { user } = await openSearch();
    await user.keyboard('zet{Enter}');
    await closed();

    await user.click(trigger());
    await screen.findByRole('listbox');

    expect(search()).toHaveValue('');
    expect(listed()).toHaveLength(9);
  });
});

describe('Select searchable list size (AC-5, AC-7, P-7, P-11)', () => {
  const content = () => screen.getByRole('dialog');

  it('is a fixed clamped width, 20rem tall at most, padded, with no min-width (AC-5, P-11, P-7, P-8)', async () => {
    await open();

    expect(content()).toHaveClass(
      'w-[min(clamp(20rem,var(--radix-select-trigger-width),25rem),var(--radix-popper-available-width))]',
      'max-h-[min(20rem,var(--radix-select-content-available-height))]',
      'p-2',
    );
    expect(content().className).not.toMatch(/(^|\s)min-w-/);
    expect(content().className).not.toMatch(/(^|\s)max-w-/);
    expect(content().className).not.toContain('18rem');
  });

  it('keeps the field outside the scrolling Viewport, which has room for the focus ring (AC-5, F16)', async () => {
    await open();
    const viewport = screen.getByRole('listbox');

    expect(viewport).toHaveClass('overflow-y-auto', 'min-h-0', 'flex-1', '-m-1', 'p-1');
    expect(viewport).not.toHaveAttribute('data-radix-select-viewport');
    expect(viewport).not.toContainElement(search());
  });

  it('a short list has no fixed width class (AC-5, P-11)', async () => {
    await setup({ options: optionsOf(3) }).user.click(trigger());

    const short = await screen.findByRole('listbox');
    expect(short.className).not.toMatch(/(^|\s)w-\[min\(/);
  });
});

describe('Select search placeholder (AC-7, P-12)', () => {
  it('gives the field both placeholder and aria-label from searchPlaceholder (AC-7)', async () => {
    await open({ searchPlaceholder: 'Search projects\u2026' });

    const field = screen.getByRole('textbox', { name: 'Search projects\u2026' });
    expect(field).toHaveAttribute('placeholder', 'Search projects\u2026');
    expect(field).toHaveAttribute('aria-label', 'Search projects\u2026');
    expect(screen.queryByRole('textbox', { name: 'Search' })).toBeNull();
  });

  it('falls back to "Search" without the prop (AC-7)', async () => {
    await open();

    expect(search()).toHaveAttribute('placeholder', 'Search');
    expect(search()).toHaveAttribute('aria-label', 'Search');
  });

  it('keeps the field focused and filtering under the custom name (AC-7)', async () => {
    const { user } = await open({ searchPlaceholder: 'Search projects\u2026' });
    const field = screen.getByRole('textbox', { name: 'Search projects\u2026' });
    await waitFor(() => expect(field).toHaveFocus());

    await user.keyboard('gam');

    expect(listed()).toEqual(['Gamma']);
    expect(field).toHaveFocus();
  });
});

describe('Select searchable option look (AC-5, P-13)', () => {
  it('a chosen option is primary-soft with a trailing text-primary shrink-0 check, also while highlighted (AC-5)', async () => {
    await open({ initial: 'beta' });
    const chosen = option('Beta');

    expect(chosen).toHaveClass(
      'data-[state=checked]:bg-primary-soft',
      'data-[state=checked]:data-[highlighted]:bg-primary-soft',
      'items-start',
      'px-3',
      'py-2',
    );
    expect(chosen).toHaveAttribute('aria-selected', 'true');
    const check = chosen.querySelector('svg');
    expect(check).toHaveClass('size-4', 'shrink-0', 'text-primary');
    expect(check).toHaveAttribute('aria-hidden', 'true');
  });
});
