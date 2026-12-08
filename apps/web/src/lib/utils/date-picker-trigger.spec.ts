import { isDatePickerTrigger } from './date-picker-trigger';

afterEach(() => {
  document.body.innerHTML = '';
});

function html(markup: string): HTMLElement {
  document.body.innerHTML = markup;
  return document.body.firstElementChild as HTMLElement;
}

describe('isDatePickerTrigger (AC-4)', () => {
  it('accepts a button with data-date-picker-trigger', () => {
    expect(
      isDatePickerTrigger(html('<button type="button" data-date-picker-trigger></button>')),
    ).toBe(true);
  });

  it.each([
    ['a plain button', '<button type="button"></button>'],
    ['a Select trigger', '<button type="button" role="combobox"></button>'],
    ['an input with the attribute', '<input data-date-picker-trigger />'],
    ['a div with the attribute', '<div data-date-picker-trigger></div>'],
  ])('rejects %s', (_name, markup) => {
    expect(isDatePickerTrigger(html(markup))).toBe(false);
  });
});
