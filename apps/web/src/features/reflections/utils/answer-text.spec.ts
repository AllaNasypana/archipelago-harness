import { cleanAnswer, cleanTextarea } from './answer-text';

/** The two halves of an emoji, each alone. */
const HIGH = String.fromCharCode(0xd83d);
const LOW = String.fromCharCode(0xde00);

describe('cleanAnswer (AC-1)', () => {
  it.each([
    ['half of an emoji at the end', 'a' + HIGH, 'a'],
    ['half of an emoji at the start', LOW + 'a', 'a'],
    ['a whole emoji', 'a😀', 'a😀'],
    ['NUL, DEL and NEL', 'a\x00b\x7fc\x85d', 'abcd'],
    ['a tab and LF', 'a\tb\nc', 'a\tb\nc'],
    ['CR + LF and CR', 'a\r\nb\rc', 'a\nb\nc'],
    ['spaces at both ends', '  a  ', '  a  '],
  ])('handles %s (AC-1)', (_name, typed, kept) => {
    expect(cleanAnswer(typed)).toBe(kept);
  });
});

describe('cleanTextarea (AC-1)', () => {
  it('writes the clean text back with the caret where the text was entered (AC-1)', () => {
    const element = document.createElement('textarea');
    element.value = 'ab\x00cd';
    element.setSelectionRange(4, 4);

    expect(cleanTextarea(element)).toBe('abcd');
    expect(element.value).toBe('abcd');
    expect(element.selectionStart).toBe(3);
  });
});
