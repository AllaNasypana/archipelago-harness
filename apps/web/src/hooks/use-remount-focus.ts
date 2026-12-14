'use client';

import { useEffect, useRef, type FocusEvent, type FocusEventHandler, type RefObject } from 'react';
import { findFormFocusTarget, formFocusKey, type FormFocusKey } from '@/lib/utils/form-focus-key';

/**
 * Keeps the keyboard focus of a form that remounts on a newer `version` (`key={version}`): the
 * wrapper records the focused control and, after a newer version mounted, the same control gets
 * the focus back. Focus outside the form, or taken elsewhere, is left alone (D-05-23).
 */
export function useRemountFocus(
  version: number,
  isStale: boolean,
): {
  ref: RefObject<HTMLDivElement | null>;
  onFocus: FocusEventHandler;
  onBlur: FocusEventHandler;
} {
  const ref = useRef<HTMLDivElement | null>(null);
  const focused = useRef<FormFocusKey | null>(null);
  const mountedVersion = useRef<number | null>(null);

  useEffect(() => {
    const previous = mountedVersion.current;
    mountedVersion.current = version;
    const wrapper = ref.current;
    const key = focused.current;
    if (previous === null || version <= previous || isStale || !wrapper || !key) return;
    const active = document.activeElement;
    if (active !== document.body && !wrapper.contains(active)) return;
    findFormFocusTarget(wrapper, key)?.focus();
  }, [version, isStale]);

  function onFocus(event: FocusEvent) {
    focused.current = formFocusKey(event.target);
  }

  /** Focus to the body fires no focusin, so a blur with no target decides after a microtask. */
  function onBlur(event: FocusEvent) {
    const next = event.relatedTarget;
    if (next instanceof Node) {
      if (!event.currentTarget.contains(next)) focused.current = null;
      return;
    }
    const { target } = event;
    queueMicrotask(() => {
      const isRemoved = !(target instanceof Node) || !target.isConnected;
      if (!isRemoved && document.hasFocus()) focused.current = null;
    });
  }

  return { ref, onFocus, onBlur };
}
