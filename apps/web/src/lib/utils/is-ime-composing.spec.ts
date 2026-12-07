import type { KeyboardEvent } from 'react';
import { isImeComposing } from './is-ime-composing';

const key = (isComposing: boolean, keyCode: number) =>
  ({ nativeEvent: { isComposing }, keyCode }) as unknown as KeyboardEvent;

describe('isImeComposing', () => {
  it.each([
    ['isComposing', key(true, 13)],
    ['keyCode 229 (Safari)', key(false, 229)],
  ])('is true for %s', (_name, event) => {
    expect(isImeComposing(event)).toBe(true);
  });

  it('is false for a plain Enter', () => {
    expect(isImeComposing(key(false, 13))).toBe(false);
  });
});
