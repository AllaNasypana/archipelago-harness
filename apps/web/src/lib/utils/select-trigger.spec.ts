import { isSelectTrigger } from './select-trigger';

function el(html: string): HTMLElement {
  document.body.innerHTML = html;
  return document.body.firstElementChild as HTMLElement;
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('isSelectTrigger (AC-4, D-03-46)', () => {
  it('is true for a button with role combobox (AC-4)', () => {
    expect(isSelectTrigger(el('<button type="button" role="combobox"></button>'))).toBe(true);
  });

  it.each([
    ['a plain button', '<button type="button"></button>'],
    ['a submit button', '<button type="submit">Go</button>'],
    ['a button with another role', '<button role="menuitem"></button>'],
    ['a text input', '<input />'],
    ['a native select', '<select><option>a</option></select>'],
    ['a div with role combobox', '<div role="combobox"></div>'],
    ['a hidden select', '<select aria-hidden="true" tabindex="-1"></select>'],
  ])('is false for %s (AC-4)', (_name, html) => {
    expect(isSelectTrigger(el(html))).toBe(false);
  });

  it('is false for a target that is not an element (AC-4)', () => {
    expect(isSelectTrigger(window)).toBe(false);
  });
});
