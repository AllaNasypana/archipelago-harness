import { act, renderHook } from '@testing-library/react';
import type { KeyboardEvent } from 'react';
import { useDatePicker } from './use-date-picker';

// The hook is checked here for the decisions D5 names; the full keyboard behavior (arrows, focus,
// trap) is proved on the public surface in `components/ui/date-picker/index.spec.tsx`.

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

describe('useDatePicker earliest and the open day (US-04-21-web AC-2, AC-6)', () => {
  const TODAY = '2026-11-28';
  // `earliest` is not returned yet at TEST_FIRST: read it without a stub.
  const earliestOf = (current: object) => (current as { earliest?: string }).earliest;
  const hook = (value: string, min?: string) =>
    renderHook(() => useDatePicker({ value, today: TODAY, min, onValueChange }));
  const focusOn = (result: ReturnType<typeof hook>['result']) => {
    const root = document.createElement('div');
    root.innerHTML =
      '<div data-day="2026-11-28"><button></button></div><div data-day="2026-09-15"><button></button></div>';
    const event = { preventDefault: vi.fn(), currentTarget: root } as unknown as Event;
    result.current.handleOpenAutoFocus(event);
    return root;
  };

  it('a value before min: earliest is the value, the calendar opens on min (AC-2)', () => {
    const { result } = hook('2026-09-15', TODAY);

    expect(earliestOf(result.current)).toBe('2026-09-15');
    expect(result.current.lowest).toBe(TODAY);
    act(() => result.current.handleOpenChange(true));
    expect(result.current.month).toBe(TODAY);
  });

  it('a value before min: the auto-focus targets the day of min (AC-2)', () => {
    const { result } = hook('2026-09-15', TODAY);
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');

    const root = focusOn(result);

    expect(focus.mock.contexts[0]).toBe(root.querySelector('[data-day="2026-11-28"] button'));
    focus.mockRestore();
  });

  it('a month change clamps at the month of the stored value (AC-2)', () => {
    const { result } = hook('2026-09-15', TODAY);

    act(() => result.current.handleMonthChange('2026-03-01'));

    expect(result.current.month.slice(0, 7)).toBe('2026-09');
  });

  it.each([
    ['equal to min', '2026-11-28', TODAY],
    ['after min', '2026-12-15', TODAY],
    ['empty', '', TODAY],
    ['with no min', '2020-01-10', undefined],
  ])('a value %s: earliest is lowest and the calendar opens as before (AC-6)', (_n, value, min) => {
    const { result } = hook(value, min);

    expect(earliestOf(result.current)).toBe(result.current.lowest);
    act(() => result.current.handleOpenChange(true));
    expect(result.current.month).toBe(value || TODAY);
  });

  it('a month change below min with an in-range value clamps at min (AC-6)', () => {
    const { result } = hook('2026-12-15', '2026-10-05');

    act(() => result.current.handleMonthChange('2026-03-01'));

    expect(result.current.month.slice(0, 7)).toBe('2026-10');
  });
});

describe('useDatePicker with a value after max (US-04-09-web AC-2, C4)', () => {
  const MAX = '2026-11-28';
  const hook = (value: string, max?: string) =>
    renderHook(() => useDatePicker({ value, today: MAX, max, onValueChange }));
  const focusOn = (result: ReturnType<typeof hook>['result']) => {
    const root = document.createElement('div');
    root.innerHTML =
      '<div data-day="2026-11-28"><button></button></div><div data-day="2026-12-13"><button></button></div>';
    result.current.handleOpenAutoFocus({
      preventDefault: vi.fn(),
      currentTarget: root,
    } as unknown as Event);
    return root;
  };

  it('a value after max: the calendar opens on the month of max (C4)', () => {
    const { result } = hook('2026-12-13', MAX);

    act(() => result.current.handleOpenChange(true));

    expect(result.current.month).toBe(MAX);
  });

  it('a value after max: the auto-focus targets the day of max (C4)', () => {
    const { result } = hook('2026-12-13', MAX);
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');

    const root = focusOn(result);

    expect(focus.mock.contexts[0]).toBe(root.querySelector('[data-day="2026-11-28"] button'));
    focus.mockRestore();
  });

  it('a month change reaches forward to the month of the value and no further (C4)', () => {
    const { result } = hook('2026-12-13', MAX);

    act(() => result.current.handleMonthChange('2027-03-01'));
    expect(result.current.month.slice(0, 7)).toBe('2026-12');

    act(() => result.current.handleMonthChange('2026-10-01'));
    expect(result.current.month.slice(0, 7)).toBe('2026-10');
  });

  it.each([
    ['equal to max', '2026-11-28'],
    ['before max', '2026-11-10'],
    ['empty', ''],
  ])(
    'a value %s: the calendar opens as before and a month change clamps at max (C4)',
    (_n, value) => {
      const { result } = hook(value, MAX);

      act(() => result.current.handleOpenChange(true));
      expect(result.current.month).toBe(value || MAX);

      act(() => result.current.handleMonthChange('2027-03-01'));
      expect(result.current.month.slice(0, 7)).toBe('2026-11');
    },
  );

  it('with no max the value is never after it and nothing changes (C4)', () => {
    const { result } = hook('2030-05-05');

    act(() => result.current.handleOpenChange(true));

    expect(result.current.month).toBe('2030-05-05');
  });
});
