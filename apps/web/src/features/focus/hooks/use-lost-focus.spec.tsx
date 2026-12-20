import { act, renderHook } from '@testing-library/react';
import { useLostFocus } from './use-lost-focus';

function button() {
  return document.body.appendChild(document.createElement('button'));
}

describe('useLostFocus (US-06-09-web AC-2, AC-7)', () => {
  it('is false when nothing was focused', () => {
    const { result } = renderHook(() => useLostFocus());

    expect(result.current()).toBe(false);
  });

  it('is false while the focused element is still in the page', () => {
    const { result } = renderHook(() => useLostFocus());
    const node = button();

    act(() => node.focus());

    expect(result.current()).toBe(false);
    node.remove();
  });

  it('is true once the focused element is removed from the page', () => {
    const { result } = renderHook(() => useLostFocus());
    const node = button();
    act(() => node.focus());

    node.remove();

    expect(result.current()).toBe(true);
  });

  it('follows the focus: false again after another element takes it', () => {
    const { result } = renderHook(() => useLostFocus());
    const first = button();
    const second = button();
    act(() => first.focus());
    first.remove();
    expect(result.current()).toBe(true);

    act(() => second.focus());

    expect(result.current()).toBe(false);
    second.remove();
  });

  it('listens no more once unmounted', () => {
    const { result, unmount } = renderHook(() => useLostFocus());
    const check = result.current;
    unmount();
    const node = button();

    act(() => node.focus());
    node.remove();

    expect(check()).toBe(false);
  });
});
