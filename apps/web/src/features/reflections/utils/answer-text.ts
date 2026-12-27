import { dropControlCharacters } from '@/lib/utils/drop-control-characters';

/**
 * An answer as the field holds it: LF line breaks, no control character, and no half of an emoji,
 * which the api would store as another character.
 */
export function cleanAnswer(text: string): string {
  return dropControlCharacters(text.replace(/\r\n?/g, '\n')).replace(/\p{Cs}/gu, '');
}

/**
 * Writes a cleaned text back to the field with the caret where the text was entered, so React has
 * nothing to write and the caret does not jump to the end.
 */
export function cleanTextarea(element: HTMLTextAreaElement): string {
  const { value, selectionStart } = element;
  const text = cleanAnswer(value);
  if (text !== value) {
    const caret = cleanAnswer(value.slice(0, selectionStart)).length;
    element.value = text;
    element.setSelectionRange(caret, caret);
  }
  return text;
}
