import { createElement } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { openSelectOnEnter } from './select-enter-keydown';

const proto = HTMLSelectElement.prototype as { showPicker?: () => void };
let showPicker: ReturnType<typeof vi.fn<() => void>>;

function renderSelect(
  onKeyDown: (e: React.KeyboardEvent<HTMLSelectElement>) => void = openSelectOnEnter,
) {
  const parentKeyDown = vi.fn();
  render(
    createElement(
      'div',
      { onKeyDown: parentKeyDown },
      createElement(
        'select',
        { 'aria-label': 'Kind', onKeyDown },
        createElement('option', { value: 'a' }, 'A'),
        createElement('option', { value: 'b' }, 'B'),
      ),
    ),
  );
  const select = screen.getByRole('combobox', { name: 'Kind' });
  select.focus();
  return { select, parentKeyDown };
}

beforeEach(() => {
  showPicker = vi.fn<() => void>();
  proto.showPicker = showPicker;
});
afterEach(() => {
  delete proto.showPicker;
});

describe('openSelectOnEnter (US-00-21-web)', () => {
  it.each([
    ['Enter', {}],
    ['Shift+Enter', { shiftKey: true }],
    ['Alt+Enter', { altKey: true }],
  ])('prevents %s and opens the list once, focus stays (AC-1)', (_n, init) => {
    const { select } = renderSelect();

    expect(fireEvent.keyDown(select, { key: 'Enter', ...init })).toBe(false);
    expect(showPicker).toHaveBeenCalledTimes(1);
    expect(select).toHaveFocus();
  });

  it('prevents a repeated Enter and does not open the list again (AC-1)', () => {
    const { select } = renderSelect();

    expect(fireEvent.keyDown(select, { key: 'Enter', repeat: true })).toBe(false);
    expect(showPicker).not.toHaveBeenCalled();
  });

  it('prevents Enter without throwing where showPicker is missing (AC-1)', () => {
    delete proto.showPicker;
    const { select } = renderSelect();

    expect(fireEvent.keyDown(select, { key: 'Enter' })).toBe(false);
    expect(select).toHaveFocus();
  });

  it('prevents Enter and swallows a NotAllowedError from showPicker (AC-1)', () => {
    showPicker.mockImplementation(() => {
      throw new DOMException('no', 'NotAllowedError');
    });
    const { select } = renderSelect();

    expect(fireEvent.keyDown(select, { key: 'Enter' })).toBe(false);
    expect(showPicker).toHaveBeenCalledTimes(1);
    expect(select).toHaveFocus();
  });

  it.each([
    ['ArrowUp', { key: 'ArrowUp' }],
    ['ArrowDown', { key: 'ArrowDown' }],
    ['Space', { key: ' ' }],
    ['Tab', { key: 'Tab' }],
    ['a', { key: 'a' }],
  ])('ignores %s (AC-3, AC-4)', (_n, init) => {
    const { select } = renderSelect();

    expect(fireEvent.keyDown(select, init)).toBe(true);
    expect(showPicker).not.toHaveBeenCalled();
  });

  it.each([
    ['Ctrl+Enter', { ctrlKey: true }],
    ['Cmd+Enter', { metaKey: true }],
    ['isComposing', { isComposing: true }],
    ['keyCode 229', { keyCode: 229 }],
  ])('leaves %s alone: not prevented, no picker (AC-4)', (_n, init) => {
    const { select } = renderSelect();

    expect(fireEvent.keyDown(select, { key: 'Enter', ...init })).toBe(true);
    expect(showPicker).not.toHaveBeenCalled();
  });

  it('never stops the event from bubbling (AC-4)', () => {
    const { select, parentKeyDown } = renderSelect();

    fireEvent.keyDown(select, { key: 'Enter' });

    expect(parentKeyDown).toHaveBeenCalledTimes(1);
  });
});
