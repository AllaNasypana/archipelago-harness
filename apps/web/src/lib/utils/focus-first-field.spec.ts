import { focusFirstField } from './focus-first-field';

let root: HTMLElement;
beforeEach(() => {
  root = document.body.appendChild(document.createElement('div'));
});
afterEach(() => {
  root.remove();
});

describe('focusFirstField (AC-7)', () => {
  it('focuses the first enabled input in document order (AC-7)', () => {
    root.innerHTML =
      '<button type="button">Close</button><input aria-label="a" /><input aria-label="b" />';

    focusFirstField(root);

    expect(document.activeElement).toBe(root.querySelector('[aria-label="a"]'));
  });

  it('focuses a combobox (the Goal Select trigger) that comes first (AC-7)', () => {
    root.innerHTML =
      '<button type="button">Close</button><button role="combobox" aria-label="Goal"></button><input aria-label="b" />';

    focusFirstField(root);

    expect(document.activeElement).toBe(root.querySelector('[role="combobox"]'));
  });

  it('focuses a textarea when it is the first field (AC-7)', () => {
    root.innerHTML = '<textarea aria-label="t"></textarea><input aria-label="b" />';

    focusFirstField(root);

    expect(document.activeElement).toBe(root.querySelector('textarea'));
  });

  it('skips a disabled field (AC-7)', () => {
    root.innerHTML = '<input disabled aria-label="a" /><input aria-label="b" />';

    focusFirstField(root);

    expect(document.activeElement).toBe(root.querySelector('[aria-label="b"]'));
  });

  it('does nothing for a null root or a root without fields (AC-7)', () => {
    expect(() => focusFirstField(null)).not.toThrow();
    root.innerHTML = '<button type="button">Close</button>';

    focusFirstField(root);

    expect(document.activeElement).toBe(document.body);
  });
});
