import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { fieldSurface } from '@/components/ui/field-surface';
import { Select, type SelectOption } from './index';

const OPTIONS: SelectOption[] = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta' },
  { value: 'c', label: 'Gamma' },
];
const WITH_ALL: SelectOption[] = [{ value: '', label: 'All projects' }, ...OPTIONS];

type Extra = Partial<React.ComponentProps<typeof Select>> & { onSubmit?: () => void };

/** A controlled Select in a form with a Submit button and tabbable neighbours. */
function Harness({
  initial = '',
  options = OPTIONS,
  onValueChange,
  onSubmit,
  ...rest
}: Extra & { initial?: string; onValueChange?: (value: string) => void }) {
  const [value, setValue] = useState(initial);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit?.();
      }}
    >
      <button type="button">Before</button>
      <Select
        aria-label="Project"
        placeholder="Select a project"
        {...rest}
        options={options}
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

function setup(props: Parameters<typeof Harness>[0] = {}) {
  const user = userEvent.setup({ pointerEventsCheck: 0 });
  const view = render(<Harness {...props} />);
  return { user, ...view };
}

// Radix hides everything but the open list from assistive tech, the trigger too.
const trigger = () => screen.getByRole('combobox', { name: 'Project', hidden: true });
const list = () => screen.queryByRole('listbox');
const optionNames = () => screen.getAllByRole('option').map((option) => option.textContent);
const focusTrigger = () => act(() => trigger().focus());
const closed = () => waitFor(() => expect(list()).toBeNull());
const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 30)));
const classesOf = (root: Element) => [root, ...root.querySelectorAll('*')];
const anyHasClass = (root: Element, className: string) =>
  classesOf(root).some((element) => element.classList.contains(className));

describe('Select closed trigger (AC-1, AC-5, D-03-46)', () => {
  it('is a button combobox that forwards ref, id, aria props, data-filter and className (AC-1)', () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <Select
        ref={ref}
        id="project-field"
        aria-label="Project"
        aria-invalid
        aria-describedby="hint"
        data-filter="projectId"
        className="extra"
        options={OPTIONS}
        value="a"
        onValueChange={() => {}}
      />,
    );

    const select = screen.getByRole('combobox', { name: 'Project' });
    expect(select.tagName).toBe('BUTTON');
    expect(select).toHaveAttribute('type', 'button');
    expect(select).toHaveAttribute('id', 'project-field');
    expect(select).toHaveAttribute('aria-invalid', 'true');
    expect(select).toHaveAttribute('aria-describedby', 'hint');
    expect(select).toHaveAttribute('data-filter', 'projectId');
    expect(select).toHaveClass('extra');
    expect(ref.current).toBe(select);
    expect(select).toHaveAttribute('aria-expanded', 'false');
  });

  it('maps required to aria-required and disabled to a disabled trigger (AC-1)', () => {
    const { rerender } = render(
      <Select aria-label="Project" required options={OPTIONS} value="" onValueChange={() => {}} />,
    );
    expect(trigger()).toHaveAttribute('aria-required', 'true');

    rerender(
      <Select aria-label="Project" disabled options={OPTIONS} value="" onValueChange={() => {}} />,
    );
    expect(trigger()).toBeDisabled();
  });

  it('wears the field surface, h-10, room for the chevron and no focus ring (AC-5)', () => {
    setup({ initial: 'a' });

    expect(trigger().tagName).toBe('BUTTON');
    expect(trigger()).toHaveClass(...fieldSurface.split(/\s+/).filter(Boolean), 'h-10', 'pr-9');
    expect(trigger().className).not.toContain('focus-ring');
  });

  it('draws a decorative chevron that assistive tech skips (AC-5)', () => {
    setup();

    const chevron = trigger().querySelector('svg');
    expect(chevron).not.toBeNull();
    expect(chevron).toHaveAttribute('aria-hidden', 'true');
  });

  it('shows the chosen label, and a muted placeholder for no choice (AC-6)', () => {
    const { unmount } = setup({ initial: 'b' });
    expect(trigger().textContent).toBe('Beta');
    expect(trigger()).not.toHaveAttribute('data-placeholder');
    unmount();

    setup();
    expect(trigger().textContent).toBe('Select a project');
    expect(trigger()).toHaveAttribute('data-placeholder');
    expect(trigger()).toHaveClass('data-[placeholder]:text-muted-foreground');
  });

  it('shows the label of an empty-valued option as a real choice, never muted (AC-6)', () => {
    setup({ options: WITH_ALL, initial: '' });

    expect(trigger().textContent).toBe('All projects');
    expect(trigger()).not.toHaveAttribute('data-placeholder');
  });
});

describe('Select opens from the keyboard (AC-1, D-03-37, D-03-40)', () => {
  it.each([
    ['Enter', '{Enter}'],
    ['Shift+Enter', '{Shift>}{Enter}{/Shift}'],
    ['Alt+Enter', '{Alt>}{Enter}{/Alt}'],
    ['Space', ' '],
    ['Arrow Down', '{ArrowDown}'],
    ['Arrow Up', '{ArrowUp}'],
  ])('%s opens the list and submits no form (AC-1)', async (_name, keys) => {
    const onSubmit = vi.fn();
    const onValueChange = vi.fn();
    const { user } = setup({ onSubmit, onValueChange });
    focusTrigger();

    await user.keyboard(keys);

    expect(await screen.findByRole('listbox')).toBeInTheDocument();
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    expect(optionNames()).toEqual(['Alpha', 'Beta', 'Gamma']);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('a held Enter on the closed trigger does not open the list (AC-1)', () => {
    setup();
    focusTrigger();
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');

    const notPrevented = fireEvent.keyDown(trigger(), { key: 'Enter', repeat: true });

    expect(notPrevented).toBe(false);
    expect(list()).toBeNull();
  });

  it('a held Enter opens the list once and chooses nothing (AC-1)', async () => {
    const onValueChange = vi.fn();
    const { user } = setup({ onValueChange });
    focusTrigger();
    await user.keyboard('{Enter}');
    await screen.findByRole('listbox');

    fireEvent.keyDown(document.activeElement as Element, { key: 'Enter', repeat: true });
    fireEvent.keyDown(document.activeElement as Element, { key: 'Enter', repeat: true });

    expect(onValueChange).not.toHaveBeenCalled();
    expect(list()).toBeInTheDocument();
    expect(trigger().textContent).toBe('Select a project');
  });

  it.each([
    ['Ctrl+Enter', { ctrlKey: true }],
    ['Cmd+Enter', { metaKey: true }],
  ])('%s opens no list and bubbles to the form (AC-1)', (_name, init) => {
    const parent = vi.fn();
    render(
      <div onKeyDown={parent}>
        <Select aria-label="Project" options={OPTIONS} value="" onValueChange={() => {}} />
      </div>,
    );
    focusTrigger();
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');

    fireEvent.keyDown(trigger(), { key: 'Enter', ...init });

    expect(list()).toBeNull();
    expect(parent).toHaveBeenCalledTimes(1);
  });

  it('calls a caller onKeyDown once and still opens the list (AC-1)', async () => {
    const onKeyDown = vi.fn();
    const { user } = setup({ onKeyDown });
    focusTrigger();

    await user.keyboard('{Enter}');

    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole('listbox')).toBeInTheDocument();
  });

  it.each([
    ['without a value', ''],
    ['with a value', 'a'],
  ])('a letter on the closed select never changes it, %s (AC-1)', async (_name, initial) => {
    const onValueChange = vi.fn();
    const { user } = setup({ initial, onValueChange });
    const before = trigger().textContent;
    focusTrigger();
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');

    await user.keyboard('bg');

    expect(onValueChange).not.toHaveBeenCalled();
    expect(trigger().textContent).toBe(before);
    expect(list()).toBeNull();
  });

  it('opens on a pointer tap and on a touch tap (AC-5)', async () => {
    const { user } = setup();

    await user.click(trigger());
    expect(await screen.findByRole('listbox')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    await closed();

    await user.pointer({ keys: '[TouchA]', target: trigger() });
    expect(await screen.findByRole('listbox')).toBeInTheDocument();
  });
});

describe('Select open list (AC-3)', () => {
  async function open(initial = '') {
    const onValueChange = vi.fn();
    const view = setup({ initial, onValueChange });
    focusTrigger();
    await view.user.keyboard('{Enter}');
    await screen.findByRole('listbox');
    return { ...view, onValueChange };
  }

  it.each([
    ['Enter', '{Enter}'],
    ['Space', ' '],
  ])(
    'Arrow Down then %s chooses, closes, focuses the select and does not reopen (AC-3)',
    async (_name, keys) => {
      const { user, onValueChange } = await open();

      await user.keyboard(`{ArrowDown}${keys}`);

      await closed();
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith('b');
      expect(trigger().textContent).toBe('Beta');
      await waitFor(() => expect(trigger()).toHaveFocus());
      await settle();
      expect(list()).toBeNull();
      expect(trigger()).toHaveFocus();
    },
  );

  it('Enter on the first highlighted option chooses it (AC-3)', async () => {
    const { user, onValueChange } = await open();

    await user.keyboard('{Enter}');

    await closed();
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('a');
  });

  it('a click chooses an option and returns the focus to the select (AC-3)', async () => {
    const { user, onValueChange } = await open();

    await user.click(screen.getByRole('option', { name: 'Gamma' }));

    await closed();
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('c');
    await waitFor(() => expect(trigger()).toHaveFocus());
  });

  it('Escape closes without a change and keeps the focus on the select (AC-3)', async () => {
    const { user, onValueChange } = await open('b');
    await user.keyboard('{ArrowDown}');

    await user.keyboard('{Escape}');

    await closed();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(trigger().textContent).toBe('Beta');
    await waitFor(() => expect(trigger()).toHaveFocus());
  });

  it('a tap outside closes without a change (AC-5)', async () => {
    const { user, onValueChange } = await open();

    await user.click(document.body);

    await closed();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(trigger().textContent).toBe('Select a project');
  });

  it('the Arrow keys stop at the first and the last option (AC-3)', async () => {
    const { user } = await open();

    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}');
    expect(screen.getByRole('option', { name: 'Gamma' })).toHaveFocus();

    await user.keyboard('{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}');
    expect(screen.getByRole('option', { name: 'Alpha' })).toHaveFocus();
  });

  it('Home and End go to the first and the last option (AC-3)', async () => {
    const { user } = await open('b');

    await user.keyboard('{End}');
    expect(screen.getByRole('option', { name: 'Gamma' })).toHaveFocus();
    await user.keyboard('{Home}');
    expect(screen.getByRole('option', { name: 'Alpha' })).toHaveFocus();
  });

  it('typeahead moves the highlight and chooses nothing (AC-3)', async () => {
    const { user, onValueChange } = await open();

    await user.keyboard('g');

    expect(screen.getByRole('option', { name: 'Gamma' })).toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(list()).toBeInTheDocument();
  });

  it('Tab closes without a change and moves the focus to the next tabbable element (AC-3)', async () => {
    const { user, onValueChange } = await open();

    await user.keyboard('{Tab}');

    await closed();
    expect(onValueChange).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.getByRole('button', { name: 'After' })).toHaveFocus());
  });

  it('Shift+Tab closes without a change and moves the focus to the previous tabbable element (AC-3)', async () => {
    const { user, onValueChange } = await open();

    await user.keyboard('{Shift>}{Tab}{/Shift}');

    await closed();
    expect(onValueChange).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Before' })).toHaveFocus());
  });

  it('opening and closing without a choice fires no onValueChange (AC-3)', async () => {
    const { user, onValueChange } = await open();
    await user.keyboard('{ArrowDown}{Escape}');
    await closed();

    await user.click(trigger());
    await screen.findByRole('listbox');
    await user.click(document.body);
    await closed();

    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('every option is reachable by touch (AC-5)', async () => {
    const { user } = setup();
    await user.pointer({ keys: '[TouchA]', target: trigger() });
    await screen.findByRole('listbox');

    await user.pointer({
      keys: '[TouchA]',
      target: screen.getByRole('option', { name: 'Gamma' }),
    });

    await closed();
    expect(trigger().textContent).toBe('Gamma');
  });
});

describe('Select open list look (AC-5)', () => {
  async function openAt(initial: string) {
    const { user } = setup({ initial });
    focusTrigger();
    await user.keyboard('{Enter}');
    return { user, listbox: await screen.findByRole('listbox') };
  }

  it('is at least as wide as the select, never wider than the viewport, capped in height, padded and scrolls inside itself (AC-5, P-7, P-8)', async () => {
    const { listbox } = await openAt('');

    expect(listbox).toHaveClass(
      'min-w-[var(--radix-select-trigger-width)]',
      'max-w-[var(--radix-popper-available-width)]',
      'max-h-[min(18rem,var(--radix-select-content-available-height))]',
      'p-2',
    );
    expect(listbox).not.toHaveClass('p-1');
    const viewport = listbox.querySelector('.overflow-y-auto');
    expect(viewport).not.toBeNull();
    expect(viewport).toHaveClass('min-h-0', 'flex-1');
    expect(viewport).not.toHaveAttribute('data-radix-select-viewport');
  });

  it('wraps a long option name with wrap-anywhere, never break-words (AC-5)', async () => {
    const long = `Project ${'x'.repeat(120)}`;
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(
      <Select
        aria-label="Project"
        options={[{ value: 'l', label: long }]}
        value=""
        onValueChange={() => {}}
      />,
    );
    await user.click(trigger());

    const option = await screen.findByRole('option', { name: long });
    const label = within(option).getByText(long);
    expect(label).toHaveClass('wrap-anywhere');
    expect(anyHasClass(option, 'break-words')).toBe(false);
  });

  it('marks the chosen option with a check and aria-selected while another one is highlighted (AC-5, GOAL-AC-42)', async () => {
    const { user } = await openAt('b');
    await user.keyboard('{ArrowUp}');
    expect(screen.getByRole('option', { name: 'Alpha' })).toHaveFocus();

    const chosen = screen.getByRole('option', { name: 'Beta' });
    expect(chosen).toHaveAttribute('aria-selected', 'true');
    expect(chosen.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    for (const name of ['Alpha', 'Gamma']) {
      const other = screen.getByRole('option', { name });
      expect(other).toHaveAttribute('aria-selected', 'false');
      expect(other.querySelector('svg')).toBeNull();
    }
  });

  it('gives each option a 36 px target and the padded menu item look (AC-5, P-8, WCAG 2.5.8)', async () => {
    const { listbox } = await openAt('');

    for (const option of within(listbox).getAllByRole('option')) {
      expect(option).toHaveClass('min-h-9', 'px-3', 'py-2');
      expect(option).not.toHaveClass('px-2');
    }
  });
});

describe('Select short list and option look (AC-5, P-7, P-8, P-11, P-13)', () => {
  async function openAt(initial: string) {
    const { user } = setup({ initial });
    focusTrigger();
    await user.keyboard('{Enter}');
    return { user, listbox: await screen.findByRole('listbox') };
  }

  it('a short list keeps the trigger-wide min width and 18rem cap, with no fixed width (AC-5, P-11)', async () => {
    const { listbox } = await openAt('');

    expect(listbox).toHaveClass(
      'min-w-[var(--radix-select-trigger-width)]',
      'max-w-[var(--radix-popper-available-width)]',
      'max-h-[min(18rem,var(--radix-select-content-available-height))]',
    );
    expect(listbox.className).not.toMatch(/(^|\s)w-\[min\(/);
    expect(listbox.className).not.toContain('20rem');
  });

  it('the Viewport scrolls and leaves room for the focus ring (AC-5, F16)', async () => {
    const { listbox } = await openAt('');
    const viewport = listbox.querySelector('.overflow-y-auto');

    expect(viewport).toHaveClass('min-h-0', 'flex-1', '-m-1', 'p-1');
    expect(viewport).not.toHaveAttribute('data-radix-select-viewport');
  });

  it('options align their text to the top, so a long label wraps beside the check (AC-5, P-13)', async () => {
    const { listbox } = await openAt('');

    for (const option of within(listbox).getAllByRole('option')) {
      expect(option).toHaveClass('items-start', 'px-3', 'py-2', 'justify-between');
      expect(option).not.toHaveClass('items-center');
    }
  });

  it('the chosen option is primary-soft, also highlighted, with a trailing text-primary shrink-0 check (AC-5, P-13)', async () => {
    const { listbox } = await openAt('b');
    const chosen = within(listbox).getByRole('option', { name: 'Beta' });

    expect(chosen).toHaveAttribute('data-highlighted');
    expect(chosen).toHaveClass(
      'data-[state=checked]:bg-primary-soft',
      'data-[state=checked]:data-[highlighted]:bg-primary-soft',
    );
    const check = chosen.querySelector('svg');
    expect(check).toHaveClass('size-4', 'shrink-0', 'text-primary');
    expect(chosen.lastElementChild).toContainElement(check as SVGElement);
  });

  it('the chosen option keeps its look after the highlight moves on; others have no check or primary-soft (AC-5, P-13)', async () => {
    const { user, listbox } = await openAt('b');
    await user.keyboard('{ArrowDown}');

    const chosen = within(listbox).getByRole('option', { name: 'Beta' });
    expect(chosen).not.toHaveAttribute('data-highlighted');
    expect(chosen).toHaveClass('data-[state=checked]:bg-primary-soft');
    const gamma = within(listbox).getByRole('option', { name: 'Gamma' });
    expect(gamma).toHaveAttribute('data-highlighted');
    expect(gamma).toHaveClass('data-[highlighted]:bg-muted');
    expect(gamma.className).not.toContain('bg-primary-soft');
    expect(gamma.querySelector('svg')).toBeNull();
  });
});

describe('Select empty value and placeholder (AC-6, D-03-46)', () => {
  it('lists the empty-valued option as a real choice and maps it back to "" (AC-6)', async () => {
    const onValueChange = vi.fn();
    const { user } = setup({ options: WITH_ALL, initial: 'b', onValueChange });
    await user.click(trigger());

    const all = await screen.findByRole('option', { name: 'All projects' });
    expect(optionNames()).toEqual(['All projects', 'Alpha', 'Beta', 'Gamma']);
    await user.click(all);

    await closed();
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('');
    expect(trigger().textContent).toBe('All projects');
    expect(trigger()).not.toHaveAttribute('data-placeholder');
  });

  it('marks the empty-valued option chosen while the value is "" (AC-6)', async () => {
    const { user } = setup({ options: WITH_ALL, initial: '' });

    await user.click(trigger());

    expect(await screen.findByRole('option', { name: 'All projects' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  it('never hands an internal stand-in for "" to the caller (AC-6)', async () => {
    const onValueChange = vi.fn();
    const { user } = setup({ options: WITH_ALL, initial: '', onValueChange });

    await user.click(trigger());
    await user.click(await screen.findByRole('option', { name: 'Beta' }));
    await closed();
    await user.click(trigger());
    await user.click(await screen.findByRole('option', { name: 'All projects' }));
    await closed();

    expect(onValueChange.mock.calls).toEqual([['b'], ['']]);
  });

  it('shows the placeholder for "" without an empty-valued option, and lists it as no option (AC-6)', async () => {
    const { user } = setup();

    expect(trigger().textContent).toBe('Select a project');
    await user.click(trigger());

    await screen.findByRole('listbox');
    expect(optionNames()).toEqual(['Alpha', 'Beta', 'Gamma']);
  });
});

describe('Select in the server HTML (AC-6, D-03-46)', () => {
  const tree = (value: string, options = OPTIONS) => (
    <form>
      <Select
        aria-label="Project"
        placeholder="Select a project"
        options={options}
        value={value}
        onValueChange={() => {}}
      />
    </form>
  );

  async function hydrateWith(value: string, options = OPTIONS) {
    const container = document.createElement('div');
    container.innerHTML = renderToString(tree(value, options));
    document.body.append(container);
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    let root: Root | undefined;
    const shown = () => within(container).getByRole('combobox', { name: 'Project' });
    const before = shown().textContent;
    try {
      await act(async () => {
        root = hydrateRoot(container, tree(value, options));
      });
      return { before, after: shown().textContent, errors: consoleError.mock.calls.length };
    } finally {
      consoleError.mockRestore();
      act(() => root?.unmount());
      container.remove();
    }
  }

  it.each([
    ['a chosen option', 'b', OPTIONS, 'Beta'],
    ['the empty-valued option', '', WITH_ALL, 'All projects'],
    ['the placeholder', '', OPTIONS, 'Select a project'],
  ])(
    'shows the label of %s before hydration and keeps it after, with no hydration error (AC-6)',
    async (_name, value, options, label) => {
      const result = await hydrateWith(value, options);

      expect(result.before).toBe(label);
      expect(result.after).toBe(label);
      expect(result.errors).toBe(0);
    },
  );
});

describe('Select with a value that has no option (US-04-09-web AC-7c, C3.3)', () => {
  it('shows the placeholder muted, not a blank trigger, for a non-empty value with no option (AC-7c)', () => {
    setup({ initial: 'zzz' });

    expect(trigger()).toHaveTextContent('Select a project');
    expect(trigger()).toHaveAttribute('data-placeholder');
  });

  it('still shows the "All …" label for "" and the option label for a known value (AC-7c)', () => {
    setup({ options: WITH_ALL, initial: '' });
    expect(trigger()).toHaveTextContent('All projects');
    expect(trigger()).not.toHaveAttribute('data-placeholder');
  });

  it('selects no listed option for it (AC-7c)', async () => {
    const { user } = setup({ initial: 'zzz' });

    await user.click(trigger());

    for (const option of await screen.findAllByRole('option')) {
      expect(option).not.toHaveAttribute('aria-selected', 'true');
    }
  });

  it('keeps a blank trigger when there is no placeholder to show (AC-7c)', () => {
    setup({ initial: 'zzz', placeholder: undefined });

    expect(trigger()).toHaveTextContent('');
  });
});
