import { act, cleanup, render, renderHook, screen } from '@testing-library/react';
import { createRef, type ChangeEvent, type KeyboardEvent, type PointerEvent } from 'react';
import { useSelect } from './use-select';

type KeyInit = {
  key: string;
  repeat?: boolean;
  shiftKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  keyCode?: number;
};

function keyEvent({ isComposing = false, ...init }: KeyInit & { isComposing?: boolean }) {
  return {
    nativeEvent: { isComposing },
    keyCode: 0,
    repeat: false,
    shiftKey: false,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    preventDefault: vi.fn(),
    stopPropagation: vi.fn(),
    ...init,
  };
}
const asKey = (event: ReturnType<typeof keyEvent>) => event as unknown as KeyboardEvent;

describe('useSelect trigger keys (AC-1, D-03-37, D-03-40)', () => {
  it.each([
    ['a held Enter', { key: 'Enter', repeat: true }],
    ['Ctrl+Enter', { key: 'Enter', ctrlKey: true }],
    ['Cmd+Enter', { key: 'Enter', metaKey: true }],
    ['a letter', { key: 'a' }],
    ['an upper-case letter', { key: 'Z' }],
    ['a digit', { key: '7' }],
    ['a Cyrillic letter', { key: 'ї' }],
  ])('prevents %s on the closed trigger (AC-1)', (_name, init) => {
    const { result } = renderHook(() => useSelect());
    const event = keyEvent(init);

    result.current.handleTriggerKeyDown(asKey(event));

    expect(event.preventDefault).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['Enter', { key: 'Enter' }],
    ['Shift+Enter', { key: 'Enter', shiftKey: true }],
    ['Alt+Enter', { key: 'Enter', altKey: true }],
    ['Space', { key: ' ' }],
    ['Arrow Down', { key: 'ArrowDown' }],
    ['Arrow Up', { key: 'ArrowUp' }],
    ['Tab', { key: 'Tab' }],
    ['Escape', { key: 'Escape' }],
    ['Shift alone', { key: 'Shift', shiftKey: true }],
    ['Ctrl+A', { key: 'a', ctrlKey: true }],
    ['Cmd+A', { key: 'a', metaKey: true }],
    ['Alt+A', { key: 'a', altKey: true }],
  ])('leaves %s to Radix on the closed trigger (AC-1)', (_name, init) => {
    const { result } = renderHook(() => useSelect());
    const event = keyEvent(init);

    result.current.handleTriggerKeyDown(asKey(event));

    expect(event.preventDefault).not.toHaveBeenCalled();
  });
});

describe('useSelect open list keys (AC-1, AC-3)', () => {
  it('stops a held Enter in the capture phase so it chooses nothing (AC-1)', () => {
    const { result } = renderHook(() => useSelect());
    const event = keyEvent({ key: 'Enter', repeat: true });

    result.current.handleContentKeyDownCapture(asKey(event));

    expect(event.preventDefault).toHaveBeenCalledTimes(1);
    expect(event.stopPropagation).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['a first Enter', { key: 'Enter' }],
    ['a repeated arrow', { key: 'ArrowDown', repeat: true }],
    ['a repeated Space', { key: ' ', repeat: true }],
  ])('lets %s through the capture phase (AC-3)', (_name, init) => {
    const { result } = renderHook(() => useSelect());
    const event = keyEvent(init);

    result.current.handleContentKeyDownCapture(asKey(event));

    expect(event.preventDefault).not.toHaveBeenCalled();
    expect(event.stopPropagation).not.toHaveBeenCalled();
  });

  it.each([
    ['Tab', { key: 'Tab' }],
    ['Shift+Tab', { key: 'Tab', shiftKey: true }],
  ])('%s prevents the default and closes the list (AC-3)', (_name, init) => {
    const { result } = renderHook(() => useSelect());
    act(() => result.current.onOpenChange(true));
    expect(result.current.open).toBe(true);
    const event = keyEvent(init);

    act(() => result.current.handleContentKeyDown(asKey(event)));

    expect(event.preventDefault).toHaveBeenCalledTimes(1);
    expect(result.current.open).toBe(false);
  });

  it.each([
    ['Ctrl+Tab', { key: 'Tab', ctrlKey: true }],
    ['Alt+Tab', { key: 'Tab', altKey: true }],
    ['Cmd+Tab', { key: 'Tab', metaKey: true }],
    ['an arrow', { key: 'ArrowDown' }],
    ['Home', { key: 'Home' }],
    ['Escape', { key: 'Escape' }],
  ])('leaves %s in the list to Radix (AC-3)', (_name, init) => {
    const { result } = renderHook(() => useSelect());
    act(() => result.current.onOpenChange(true));
    const event = keyEvent(init);

    act(() => result.current.handleContentKeyDown(asKey(event)));

    expect(event.preventDefault).not.toHaveBeenCalled();
    expect(result.current.open).toBe(true);
  });
});

describe('useSelect focus after the list closes (AC-3, pattern 09a)', () => {
  let forwarded: ReturnType<typeof createRef<HTMLButtonElement>>;
  let hook: ReturnType<typeof useSelect>;

  function Harness() {
    hook = useSelect(forwarded);
    return (
      <>
        <button>Before</button>
        <button ref={hook.triggerRef} aria-label="Trigger" />
        <button>After</button>
      </>
    );
  }
  const trigger = () => screen.getByRole('button', { name: 'Trigger' });
  const closeEvent = () => ({ preventDefault: vi.fn() });

  beforeEach(() => {
    forwarded = createRef<HTMLButtonElement>();
    render(<Harness />);
  });

  it('keeps the trigger node on the caller ref as well (AC-1)', () => {
    expect(forwarded.current).toBe(trigger());
  });

  it('focuses the trigger after Escape or a tap outside, and takes Radix focus over (AC-3)', () => {
    const event = closeEvent();

    act(() => hook.handleCloseAutoFocus(event as unknown as Event));

    expect(event.preventDefault).toHaveBeenCalledTimes(1);
    expect(trigger()).toHaveFocus();
  });

  it('moves the focus to the next tabbable element after Tab (AC-3)', () => {
    act(() => hook.handleContentKeyDown(asKey(keyEvent({ key: 'Tab' }))));

    act(() => hook.handleCloseAutoFocus(closeEvent() as unknown as Event));

    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
  });

  it('moves the focus to the previous tabbable element after Shift+Tab (AC-3)', () => {
    act(() => hook.handleContentKeyDown(asKey(keyEvent({ key: 'Tab', shiftKey: true }))));

    act(() => hook.handleCloseAutoFocus(closeEvent() as unknown as Event));

    expect(screen.getByRole('button', { name: 'Before' })).toHaveFocus();
  });

  it('forgets the Tab direction: the next plain close focuses the trigger (AC-3)', () => {
    act(() => hook.handleContentKeyDown(asKey(keyEvent({ key: 'Tab' }))));
    act(() => hook.handleCloseAutoFocus(closeEvent() as unknown as Event));

    act(() => hook.handleCloseAutoFocus(closeEvent() as unknown as Event));

    expect(trigger()).toHaveFocus();
  });
});

describe('useSelect search (AC-3, AC-7, P-5, P-6)', () => {
  type Hook = ReturnType<typeof useSelect>;
  let hook: Hook;
  let onChoose: ReturnType<typeof vi.fn<(value: string) => void>>;

  function Harness({
    enabled = true,
    withSearch = true,
  }: {
    enabled?: boolean;
    withSearch?: boolean;
  }) {
    hook = useSelect(undefined, withSearch ? { enabled, onChoose } : undefined);
    return (
      <>
        <label htmlFor="trigger">Project</label>
        <button id="trigger" ref={hook.triggerRef} />
        <input aria-label="Search" ref={hook.searchRef} />
        <button aria-label="Option">Option</button>
      </>
    );
  }
  const field = () => screen.getByRole('textbox', { name: 'Search' });
  const typed = (value: string) =>
    act(() => hook.handleQueryChange({ target: { value } } as ChangeEvent<HTMLInputElement>));
  const opened = () => act(() => hook.onOpenChange(true));
  const searchKey = (init: KeyInit & { isComposing?: boolean }, first?: string) => {
    const event = keyEvent(init);
    act(() => hook.handleSearchKeyDown(asKey(event), first));
    return event;
  };
  const optionKey = (init: KeyInit, isFirst: boolean) => {
    const event = keyEvent(init);
    act(() => hook.handleOptionKeyDown(asKey(event), isFirst));
    return event;
  };

  beforeEach(() => {
    onChoose = vi.fn();
    render(<Harness />);
  });

  it('starts with an empty query (AC-7)', () => {
    expect(hook.query).toBe('');
  });

  it('keeps what is typed in the query (AC-7)', () => {
    typed('zet');

    expect(hook.query).toBe('zet');
  });

  it('clears the query whenever the list closes (P-5)', () => {
    opened();
    typed('zet');

    act(() => hook.onOpenChange(false));

    expect(hook.query).toBe('');
    expect(hook.open).toBe(false);
  });

  it('clears the query when Tab closes the list (P-5)', () => {
    opened();
    typed('zet');

    act(() => hook.handleContentKeyDown(asKey(keyEvent({ key: 'Tab' }))));

    expect(hook.query).toBe('');
  });

  it.each([
    ['Enter', { key: 'Enter' }],
    ['Ctrl+Enter', { key: 'Enter', ctrlKey: true }],
    ['Cmd+Enter', { key: 'Enter', metaKey: true }],
  ])(
    '%s in the field with a query chooses the first listed option and closes (AC-7, P-6)',
    (_name, init) => {
      opened();
      typed('zet');

      const event = searchKey(init, 'zeta');

      expect(event.preventDefault).toHaveBeenCalledTimes(1);
      expect(event.stopPropagation).toHaveBeenCalledTimes(1);
      expect(onChoose).toHaveBeenCalledExactlyOnceWith('zeta');
      expect(hook.open).toBe(false);
    },
  );

  it.each([
    ['an empty query', '', 'zeta'],
    ['a whitespace-only query', '   ', 'zeta'],
    ['no listed option', 'qqq', undefined],
  ])(
    'Enter in the field with %s chooses nothing, keeps the list open and never reaches the form (AC-7, P-6)',
    (_name, query, first) => {
      opened();
      typed(query);

      const event = searchKey({ key: 'Enter' }, first);

      expect(event.preventDefault).toHaveBeenCalledTimes(1);
      expect(event.stopPropagation).toHaveBeenCalledTimes(1);
      expect(onChoose).not.toHaveBeenCalled();
      expect(hook.open).toBe(true);
    },
  );

  it.each([
    ['isComposing', { isComposing: true }],
    ['keyCode 229 (Safari)', { keyCode: 229 }],
  ])('Enter during IME composition (%s) chooses nothing (AC-7)', (_name, init) => {
    opened();
    typed('zet');

    const event = searchKey({ key: 'Enter', ...init }, 'zeta');

    expect(onChoose).not.toHaveBeenCalled();
    expect(hook.open).toBe(true);
    expect(event.stopPropagation).toHaveBeenCalledTimes(1);
  });

  it('ArrowUp in the field is prevented so Radix does not jump to the last option (AC-7)', () => {
    const event = searchKey({ key: 'ArrowUp' });

    expect(event.preventDefault).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['ArrowDown', { key: 'ArrowDown' }],
    ['Escape', { key: 'Escape' }],
    ['Tab', { key: 'Tab' }],
    ['Shift+Tab', { key: 'Tab', shiftKey: true }],
  ])('%s in the field is left to Radix and the existing rules (AC-3, AC-7)', (_name, init) => {
    const event = searchKey(init);

    expect(event.preventDefault).not.toHaveBeenCalled();
    expect(event.stopPropagation).not.toHaveBeenCalled();
  });

  it.each([
    ['a letter', { key: 'a' }],
    ['a Cyrillic letter', { key: 'ї' }],
    ['Space', { key: ' ' }],
    ['Backspace', { key: 'Backspace' }],
    ['Delete', { key: 'Delete' }],
    ['ArrowLeft', { key: 'ArrowLeft' }],
    ['ArrowRight', { key: 'ArrowRight' }],
    ['Home', { key: 'Home' }],
    ['End', { key: 'End' }],
  ])('%s in the field edits the query and is kept from Radix (AC-7)', (_name, init) => {
    const event = searchKey(init);

    expect(event.stopPropagation).toHaveBeenCalledTimes(1);
    expect(event.preventDefault).not.toHaveBeenCalled();
  });

  it('ArrowUp on the first listed option is prevented and moves the focus to the field (AC-7)', () => {
    const event = optionKey({ key: 'ArrowUp' }, true);

    expect(event.preventDefault).toHaveBeenCalledTimes(1);
    expect(field()).toHaveFocus();
  });

  it.each([
    ['ArrowUp on another option', { key: 'ArrowUp' }, false],
    ['ArrowDown on the first option', { key: 'ArrowDown' }, true],
    ['Enter', { key: 'Enter' }, true],
    ['Space', { key: ' ' }, true],
    ['Ctrl+A', { key: 'a', ctrlKey: true }, true],
    ['Cmd+A', { key: 'a', metaKey: true }, true],
    ['Alt+A', { key: 'a', altKey: true }, true],
  ])('%s is left to Radix (AC-7)', (_name, init, isFirst) => {
    const event = optionKey(init, isFirst);

    expect(event.preventDefault).not.toHaveBeenCalled();
    expect(field()).not.toHaveFocus();
  });

  it.each([['z'], ['Z'], ['ї'], ['7']])(
    'the printable key "%s" on an option is prevented, goes to the field and is appended to the query (AC-7)',
    (key) => {
      opened();
      typed('a');

      const event = optionKey({ key }, false);

      expect(event.preventDefault).toHaveBeenCalledTimes(1);
      expect(field()).toHaveFocus();
      expect(hook.query).toBe(`a${key}`);
    },
  );

  it('moves the focus to the field before the query changes, so the focused option may be hidden by it (F15)', () => {
    const order: string[] = [];
    field().addEventListener('focus', () => order.push('focus'));

    optionKey({ key: 'z' }, false);
    order.push(`query:${hook.query}`);

    expect(order).toEqual(['focus', 'query:z']);
  });

  it('a pointer leaving an option is prevented and returns the focus to the field when the option has it (AC-7)', () => {
    const option = screen.getByRole('button', { name: 'Option' });
    act(() => option.focus());
    const event = { preventDefault: vi.fn(), currentTarget: option, target: option };

    act(() => hook.handleOptionPointerLeave(event as unknown as PointerEvent));

    expect(event.preventDefault).toHaveBeenCalledTimes(1);
    expect(field()).toHaveFocus();
  });

  it('a pointer leaving an option that has no focus leaves the focus where it is (AC-7)', () => {
    const option = screen.getByRole('button', { name: 'Option' });
    const event = { preventDefault: vi.fn(), currentTarget: option, target: option };

    act(() => hook.handleOptionPointerLeave(event as unknown as PointerEvent));

    expect(event.preventDefault).toHaveBeenCalledTimes(1);
    expect(field()).not.toHaveFocus();
  });

  it('reads the select label text as the dialog name when the list opens (AC-7)', () => {
    opened();

    expect(hook.dialogName).toBe('Project');
  });

  describe('focus on the first Radix focus of the list (AC-7)', () => {
    const contentFocus = () => act(() => hook.handleContentFocus());

    it('moves the focus to the field after a keyboard or mouse open, once (AC-7)', () => {
      opened();

      contentFocus();
      expect(field()).toHaveFocus();

      act(() => field().blur());
      contentFocus();
      expect(field()).not.toHaveFocus();
    });

    it('does not move the focus after a touch open (AC-7)', () => {
      act(() => hook.handleTriggerPointerDown({ pointerType: 'touch' } as unknown as PointerEvent));
      opened();

      contentFocus();

      expect(field()).not.toHaveFocus();
    });

    it('moves the focus again after a mouse open that follows a touch open (AC-7)', () => {
      act(() => hook.handleTriggerPointerDown({ pointerType: 'touch' } as unknown as PointerEvent));
      act(() => hook.onOpenChange(false));
      act(() => hook.handleTriggerPointerDown({ pointerType: 'mouse' } as unknown as PointerEvent));
      opened();

      contentFocus();

      expect(field()).toHaveFocus();
    });

    it('does nothing while the list is not being opened (AC-7)', () => {
      contentFocus();

      expect(field()).not.toHaveFocus();
    });
  });

  describe.each([
    ['without a search option', { withSearch: false }],
    ['with search disabled', { enabled: false }],
  ])('%s (each rule is inert)', (_name, props) => {
    beforeEach(() => {
      cleanup();
      render(<Harness {...props} />);
    });

    it('does not stop or prevent keys of the field or of an option (AC-7)', () => {
      const fieldKey = searchKey({ key: 'a' }, 'zeta');
      const enter = searchKey({ key: 'Enter' }, 'zeta');
      const up = optionKey({ key: 'ArrowUp' }, true);
      const letter = optionKey({ key: 'z' }, false);

      for (const event of [fieldKey, enter, up, letter]) {
        expect(event.preventDefault).not.toHaveBeenCalled();
        expect(event.stopPropagation).not.toHaveBeenCalled();
      }
      expect(onChoose).not.toHaveBeenCalled();
      expect(field()).not.toHaveFocus();
    });

    it('does not move the focus to the field when the list opens (AC-7)', () => {
      opened();

      act(() => hook.handleContentFocus());

      expect(field()).not.toHaveFocus();
    });
  });
});
