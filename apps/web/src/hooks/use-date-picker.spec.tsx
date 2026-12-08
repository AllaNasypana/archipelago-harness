import { act, renderHook } from '@testing-library/react';
import type { KeyboardEvent } from 'react';
import { useDatePicker } from './use-date-picker';

// The hook is checked here for the decisions D5 names; the full keyboard behavior (arrows, focus,
// trap) is proved on the public surface in `components/ui/date-picker.spec.tsx`.

const onValueChange = vi.fn();

function setup(value = '') {
  return renderHook(() => useDatePicker({ value, today: '2026-11-28', onValueChange }));
}

function keyEvent(init: Partial<KeyboardEvent>) {
  const preventDefault = vi.fn();
  const event = { key: '', repeat: false, ctrlKey: false, metaKey: false, ...init, preventDefault };
  return { event: event as unknown as KeyboardEvent, preventDefault };
}

beforeEach(() => {
  onValueChange.mockReset();
});

describe('useDatePicker trigger keys (AC-3, D5)', () => {
  it('starts closed (AC-3)', () => {
    expect(setup().result.current.open).toBe(false);
  });

  it('Arrow Down opens the calendar and is prevented (AC-3)', () => {
    const { result } = setup();
    const { event, preventDefault } = keyEvent({ key: 'ArrowDown' });

    act(() => result.current.handleTriggerKeyDown(event));

    expect(preventDefault).toHaveBeenCalledOnce();
    expect(result.current.open).toBe(true);
  });

  it('a held Enter is prevented and opens nothing (AC-3, F10)', () => {
    const { result } = setup();
    const { event, preventDefault } = keyEvent({ key: 'Enter', repeat: true });

    act(() => result.current.handleTriggerKeyDown(event));

    expect(preventDefault).toHaveBeenCalledOnce();
    expect(result.current.open).toBe(false);
  });

  it.each([
    ['Ctrl+Enter', { ctrlKey: true }],
    ['Cmd+Enter', { metaKey: true }],
  ])(
    '%s is prevented, opens nothing and leaves submitting to the form (AC-3, AC-4)',
    (_n, init) => {
      const { result } = setup();
      const { event, preventDefault } = keyEvent({ key: 'Enter', ...init });

      act(() => result.current.handleTriggerKeyDown(event));

      expect(preventDefault).toHaveBeenCalledOnce();
      expect(result.current.open).toBe(false);
    },
  );

  it.each(['Enter', ' '])('%j is left to the native click that opens (AC-3)', (key) => {
    const { result } = setup();
    const { event, preventDefault } = keyEvent({ key });

    act(() => result.current.handleTriggerKeyDown(event));

    expect(preventDefault).not.toHaveBeenCalled();
  });
});
