import { findFormFocusTarget, formFocusKey } from './form-focus-key';

let root: HTMLDivElement;

function build(checked: string | null = 'P2') {
  root.innerHTML = `
    <a href="#back">Back</a>
    <form>
      <input name="name" />
      <textarea name="description"></textarea>
      <input type="radio" name="priority" value="P1" ${checked === 'P1' ? 'checked' : ''} />
      <input type="radio" name="priority" value="P2" ${checked === 'P2' ? 'checked' : ''} />
      <input type="radio" name="priority" value="P3" ${checked === 'P3' ? 'checked' : ''} />
      <button type="button" data-date-picker-trigger="">Deadline</button>
      <button type="button" id="other">Other</button>
      <div class="form-actions"><a href="#cancel">Cancel</a><button type="submit">Save</button></div>
    </form>`;
}
const q = <T extends Element>(selector: string) => root.querySelector(selector) as T;

beforeEach(() => {
  root = document.createElement('div');
  document.body.append(root);
  build();
});
afterEach(() => {
  root.remove();
});

describe('formFocusKey (AC-3)', () => {
  it.each([
    ['a text input by its name', 'input[name=name]', { kind: 'field', name: 'name' }],
    ['a textarea by its name', 'textarea', { kind: 'field', name: 'description' }],
    ['a radio by its group name', 'input[value=P3]', { kind: 'field', name: 'priority' }],
    ['the Deadline trigger', 'button[data-date-picker-trigger]', { kind: 'date-picker' }],
    ['the Cancel link', '.form-actions a', { kind: 'cancel' }],
    ['the Save button', 'button[type=submit]', { kind: 'save' }],
  ])('keys %s (AC-3)', (_name, selector, key) => {
    expect(formFocusKey(q(selector))).toEqual(key);
  });

  it.each([
    ['a link outside the form actions', 'a[href="#back"]'],
    ['a button that is not Save or the picker', '#other'],
  ])('has no key for %s (AC-3)', (_name, selector) => {
    expect(formFocusKey(q(selector))).toBeNull();
  });
});

describe('findFormFocusTarget (AC-3)', () => {
  it.each([
    ['a field by name', { kind: 'field', name: 'name' }, 'input[name=name]'],
    ['a textarea by name', { kind: 'field', name: 'description' }, 'textarea'],
    ['the checked radio of the group', { kind: 'field', name: 'priority' }, 'input[value=P2]'],
    ['the Deadline trigger', { kind: 'date-picker' }, 'button[data-date-picker-trigger]'],
    ['the Cancel link', { kind: 'cancel' }, '.form-actions a'],
    ['the Save button', { kind: 'save' }, 'button[type=submit]'],
  ] as const)('finds %s (AC-3)', (_name, key, selector) => {
    expect(findFormFocusTarget(root, key)).toBe(q(selector));
  });

  it('finds the first radio of a group with none checked (AC-3)', () => {
    build(null);

    expect(findFormFocusTarget(root, { kind: 'field', name: 'priority' })).toBe(
      q('input[value=P1]'),
    );
  });

  it('finds nothing for a field the form no longer has (AC-3)', () => {
    expect(findFormFocusTarget(root, { kind: 'field', name: 'gone' })).toBeNull();
  });
});
