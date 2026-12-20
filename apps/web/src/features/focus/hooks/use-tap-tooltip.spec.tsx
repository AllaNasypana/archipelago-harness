import { act, renderHook } from '@testing-library/react';
import type { MouseEvent, PointerEvent } from 'react';
import { useTapTooltip } from './use-tap-tooltip';

const pointerEvent = () => ({ preventDefault: vi.fn() }) as unknown as PointerEvent;
const clickEvent = () => ({ preventDefault: vi.fn() }) as unknown as MouseEvent;

function setup() {
  return renderHook(() => useTapTooltip()).result;
}

describe('useTapTooltip (US-06-11-web AC-4)', () => {
  it('starts closed and follows onOpenChange (AC-4)', () => {
    const result = setup();
    expect(result.current.open).toBe(false);

    act(() => result.current.onOpenChange(true));
    expect(result.current.open).toBe(true);

    act(() => result.current.onOpenChange(false));
    expect(result.current.open).toBe(false);
  });

  it('opens on a tap: a press on a closed Tooltip, then its click (AC-4)', () => {
    const result = setup();
    const click = clickEvent();

    act(() => result.current.triggerProps.onPointerDown(pointerEvent()));
    act(() => result.current.triggerProps.onClick(click));

    expect(result.current.open).toBe(true);
    expect(click.preventDefault).toHaveBeenCalledTimes(1);
  });

  it('closes on a mouse press of a Tooltip that hover opened, once, not reopening it (AC-4)', () => {
    const result = setup();
    act(() => result.current.onOpenChange(true));

    act(() => result.current.triggerProps.onPointerDown(pointerEvent()));
    act(() => result.current.onOpenChange(false));
    act(() => result.current.triggerProps.onClick(clickEvent()));

    expect(result.current.open).toBe(false);
  });

  it('toggles the current state on a click without a press, as the keyboard does (AC-4)', () => {
    const result = setup();

    act(() => result.current.triggerProps.onClick(clickEvent()));
    expect(result.current.open).toBe(true);

    act(() => result.current.triggerProps.onClick(clickEvent()));
    expect(result.current.open).toBe(false);
  });

  it('does not reuse a press after its click: a keyboard click toggles the state then (AC-4)', () => {
    const result = setup();
    act(() => result.current.triggerProps.onPointerDown(pointerEvent()));
    act(() => result.current.triggerProps.onClick(clickEvent()));
    expect(result.current.open).toBe(true);

    act(() => result.current.onOpenChange(false));
    act(() => result.current.triggerProps.onClick(clickEvent()));

    expect(result.current.open).toBe(true);
  });

  it('leaves the pointer press to the Tooltip: it does not prevent its default (AC-4)', () => {
    const result = setup();
    const press = pointerEvent();

    act(() => result.current.triggerProps.onPointerDown(press));

    expect(press.preventDefault).not.toHaveBeenCalled();
  });
});
