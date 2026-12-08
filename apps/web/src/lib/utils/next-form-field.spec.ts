import { nextFormField } from './next-form-field';

function render(html: string) {
  document.body.innerHTML = html;
  const byId = (id: string) => document.getElementById(id) as HTMLElement;
  return { byId };
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('nextFormField (AC-1, AC-2)', () => {
  it.each([
    ['a text input', '<input id="b" />'],
    ['a date input', '<input id="b" type="date" />'],
    ['a Select trigger', '<button id="b" type="button" role="combobox"></button>'],
    ['a textarea', '<textarea id="b"></textarea>'],
    ['a checkbox', '<input id="b" type="checkbox" />'],
  ])('moves from a text input to %s (AC-1)', (_name, next) => {
    const { byId } = render(`<form><input id="a" />${next}</form>`);

    expect(nextFormField(byId('a'))).toBe(byId('b'));
  });

  it('moves from a text input to the checked radio of the next group (AC-1)', () => {
    const { byId } = render(
      `<form><input id="a" />
        <input id="r1" type="radio" name="p" /><input id="r2" type="radio" name="p" checked />
        <input id="r3" type="radio" name="p" /></form>`,
    );

    expect(nextFormField(byId('a'))).toBe(byId('r2'));
  });

  it('moves to the first radio when none is checked (AC-1)', () => {
    const { byId } = render(
      `<form><input id="a" /><input id="r1" type="radio" name="p" />
        <input id="r2" type="radio" name="p" /></form>`,
    );

    expect(nextFormField(byId('a'))).toBe(byId('r1'));
  });

  it('moves to the next enabled radio when the first is disabled (AC-1)', () => {
    const { byId } = render(
      `<form><input id="a" /><input id="r1" type="radio" name="p" disabled />
        <input id="r2" type="radio" name="p" /></form>`,
    );

    expect(nextFormField(byId('a'))).toBe(byId('r2'));
  });

  it('leaves the group from a radio instead of stepping to the next radio (AC-1)', () => {
    const { byId } = render(
      `<form><input id="r1" type="radio" name="p" /><input id="r2" type="radio" name="p" checked />
        <input id="r3" type="radio" name="p" /><textarea id="d"></textarea></form>`,
    );

    expect(nextFormField(byId('r2'))).toBe(byId('d'));
    expect(nextFormField(byId('r1'))).toBe(byId('d'));
  });

  it('treats radios with no name as separate stops (AC-1)', () => {
    const { byId } = render(
      '<form><input id="r1" type="radio" /><input id="r2" type="radio" /></form>',
    );

    expect(nextFormField(byId('r1'))).toBe(byId('r2'));
  });

  it.each([
    ['a disabled input', '<input disabled />'],
    ['a read-only input', '<input readonly />'],
    ['a hidden-attribute input', '<input hidden />'],
    ['an input in a hidden ancestor', '<div hidden><input /></div>'],
    ['an input in a display: none ancestor', '<div style="display: none"><input /></div>'],
    ['a type=hidden input', '<input type="hidden" />'],
    ['a button-type input', '<input type="button" /><input type="submit" /><input type="reset" />'],
    ['an image input', '<input type="image" />'],
    ['a button', '<button type="button">x</button>'],
    ['a link', '<a href="/x">x</a>'],
    ['a disabled fieldset', '<fieldset disabled><input /></fieldset>'],
  ])('skips %s (AC-1)', (_name, skipped) => {
    const { byId } = render(`<form><input id="a" />${skipped}<input id="b" /></form>`);

    expect(nextFormField(byId('a'))).toBe(byId('b'));
  });

  const TRIGGER = '<button id="t" type="button" role="combobox" aria-expanded="false"></button>';
  const HIDDEN_SELECT =
    '<select id="h" aria-hidden="true" tabindex="-1"><option value="">x</option></select>';

  it('moves Name to the Select trigger and on to the next field, skipping the hidden native select (AC-4)', () => {
    const { byId } = render(
      `<form><input id="a" />${TRIGGER}${HIDDEN_SELECT}<input id="b" /></form>`,
    );

    expect(nextFormField(byId('a'))).toBe(byId('t'));
    expect(nextFormField(byId('t'))).toBe(byId('b'));
  });

  it('returns null after a last Select trigger (AC-4)', () => {
    const { byId } = render(`<form><input id="a" />${TRIGGER}${HIDDEN_SELECT}</form>`);

    expect(nextFormField(byId('t'))).toBeNull();
  });

  it('skips a disabled or hidden Select trigger and lands on the next enabled one (AC-4)', () => {
    const { byId } = render(
      `<form><input id="a" /><button type="button" role="combobox" disabled></button>
        <div hidden><button type="button" role="combobox"></button></div>${TRIGGER}<input id="b" /></form>`,
    );

    expect(nextFormField(byId('a'))).toBe(byId('t'));
  });

  it('returns null after the last field (AC-2)', () => {
    const { byId } = render('<form><input id="a" /><input id="b" /><button>Go</button></form>');

    expect(nextFormField(byId('b'))).toBeNull();
  });

  it('returns null after a last radio group (AC-2)', () => {
    const { byId } = render(
      `<form><input id="a" /><input id="r1" type="radio" name="p" />
        <input id="r2" type="radio" name="p" /></form>`,
    );

    expect(nextFormField(byId('r1'))).toBeNull();
  });

  it('ignores the fields of another form (AC-1)', () => {
    const { byId } = render(
      '<form id="f1"><input id="a" /></form><form id="f2"><input id="b" /></form>',
    );

    expect(nextFormField(byId('a'))).toBeNull();
  });

  const DATE_TRIGGER =
    '<button id="d" type="button" data-date-picker-trigger>Select a date</button>';

  it('moves from the field before a DatePicker trigger to it, and from it to the field after (AC-4, FR-051)', () => {
    const { byId } = render(`<form><input id="a" />${DATE_TRIGGER}<input id="b" /></form>`);

    expect(nextFormField(byId('a'))).toBe(byId('d'));
    expect(nextFormField(byId('d'))).toBe(byId('b'));
  });

  it('returns null after a last DatePicker trigger, so Enter never leaves it (AC-4)', () => {
    const { byId } = render(`<form><input id="a" />${DATE_TRIGGER}<button>Go</button></form>`);

    expect(nextFormField(byId('d'))).toBeNull();
  });

  it('skips a disabled or hidden DatePicker trigger (AC-4)', () => {
    const { byId } = render(
      `<form><input id="a" /><button type="button" data-date-picker-trigger disabled></button>
        <div hidden><button type="button" data-date-picker-trigger></button></div><input id="b" /></form>`,
    );

    expect(nextFormField(byId('a'))).toBe(byId('b'));
  });
});
