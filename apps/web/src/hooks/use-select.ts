import {
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type PointerEvent,
  type Ref,
} from 'react';
import { adjacentTabbable } from '@/lib/utils/adjacent-tabbable';
import { isImeComposing } from '@/lib/utils/is-ime-composing';
import { visibleLabelText } from '@/lib/utils/visible-label-text';

type Direction = 'next' | 'previous';

type SelectSearch = {
  enabled: boolean;
  /** Chooses the option with this value. */
  onChoose: (value: string) => void;
};

/**
 * A select's open state and the keys where it differs from Radix: a held or Ctrl/Cmd Enter and a
 * printable key never act on the closed trigger, a held Enter chooses nothing in the list, Tab
 * closes the list and moves the focus on from the trigger (D-03-37, D-03-40). With `search`
 * enabled it also owns the query, its keys and where the focus goes (H1, P-5, P-6).
 */
export function useSelect(forwardedRef?: Ref<HTMLButtonElement>, search?: SelectSearch) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [dialogName, setDialogName] = useState<string>();
  const listboxId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const tabDirection = useRef<Direction | null>(null);
  const isTouchOpen = useRef(false);
  const focusFieldOnOpen = useRef(false);
  const activeSearch = search?.enabled ? search : undefined;

  useImperativeHandle(forwardedRef, () => triggerRef.current as HTMLButtonElement);

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      setQuery('');
      return;
    }
    const label = triggerRef.current?.labels?.[0];
    setDialogName(label ? visibleLabelText(label) : undefined);
    focusFieldOnOpen.current = activeSearch !== undefined && !isTouchOpen.current;
    isTouchOpen.current = false;
  }

  function handleTriggerPointerDown(event: PointerEvent) {
    isTouchOpen.current = event.pointerType === 'touch';
  }

  function handleTriggerKeyDown(event: KeyboardEvent) {
    isTouchOpen.current = false;
    const { key } = event;
    const isCommand = event.ctrlKey || event.metaKey;
    const isHeldOrSubmitEnter = key === 'Enter' && (event.repeat || isCommand);
    const isPrintable = key.length === 1 && key !== ' ' && !isCommand && !event.altKey;
    if (isHeldOrSubmitEnter || isPrintable) event.preventDefault();
  }

  function handleContentKeyDownCapture(event: KeyboardEvent) {
    if (event.key !== 'Enter' || !event.repeat) return;
    event.preventDefault();
    event.stopPropagation();
  }

  function handleContentKeyDown(event: KeyboardEvent) {
    if (event.key !== 'Tab' || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    tabDirection.current = event.shiftKey ? 'previous' : 'next';
    handleOpenChange(false);
  }

  function handleCloseAutoFocus(event: Event) {
    const direction = tabDirection.current;
    tabDirection.current = null;
    event.preventDefault();
    const node = triggerRef.current;
    if (!node) return;
    (direction ? (adjacentTabbable(node, direction) ?? node) : node).focus();
  }

  /** Radix's first focus of the list (on the chosen option or the list) hands over to the field. */
  function handleContentFocus() {
    if (!focusFieldOnOpen.current) return;
    focusFieldOnOpen.current = false;
    searchRef.current?.focus();
  }

  function handleQueryChange(event: ChangeEvent<HTMLInputElement>) {
    setQuery(event.target.value);
  }

  function handleSearchKeyDown(event: KeyboardEvent, firstListedValue?: string) {
    if (!activeSearch) return;
    const { key } = event;
    if (key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      if (isImeComposing(event) || query.trim() === '' || firstListedValue === undefined) return;
      activeSearch.onChoose(firstListedValue);
      handleOpenChange(false);
      return;
    }
    if (key === 'ArrowUp') {
      event.preventDefault();
      return;
    }
    if (key === 'ArrowDown' || key === 'Escape' || key === 'Tab') return;
    event.stopPropagation();
  }

  function handleOptionKeyDown(event: KeyboardEvent, isFirstListed: boolean) {
    if (!activeSearch) return;
    const { key } = event;
    if (key === 'ArrowUp' && isFirstListed) {
      event.preventDefault();
      searchRef.current?.focus();
      return;
    }
    const isPrintable =
      key.length === 1 && key !== ' ' && !event.ctrlKey && !event.metaKey && !event.altKey;
    if (!isPrintable) return;
    event.preventDefault();
    searchRef.current?.focus();
    setQuery((current) => current + key);
  }

  function handleOptionPointerLeave(event: PointerEvent) {
    if (!activeSearch) return;
    event.preventDefault();
    if (document.activeElement === event.currentTarget) searchRef.current?.focus();
  }

  return {
    open,
    onOpenChange: handleOpenChange,
    query,
    dialogName,
    listboxId,
    triggerRef,
    searchRef,
    handleTriggerPointerDown,
    handleTriggerKeyDown,
    handleContentKeyDown,
    handleContentKeyDownCapture,
    handleContentFocus,
    handleCloseAutoFocus,
    handleQueryChange,
    handleSearchKeyDown,
    handleOptionKeyDown,
    handleOptionPointerLeave,
  };
}
