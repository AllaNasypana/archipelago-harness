import { isHidden } from './is-hidden';

const BUTTON_TYPES = new Set(['button', 'submit', 'reset', 'image', 'hidden']);

type Field = HTMLInputElement | HTMLButtonElement | HTMLTextAreaElement;

/** One Tab stop: a field, or a radio group (focus goes to the checked radio, else the first). */
interface Stop {
  members: Field[];
  target: Field;
}

function isCandidate(field: Field): boolean {
  if (field instanceof HTMLInputElement && BUTTON_TYPES.has(field.type)) return false;
  if (field.matches(':disabled')) return false;
  if (!(field instanceof HTMLButtonElement) && field.readOnly) return false;
  return !isHidden(field);
}

function isNamedRadio(field: Field): field is HTMLInputElement {
  return field instanceof HTMLInputElement && field.type === 'radio' && field.name !== '';
}

function stopsOf(fields: Field[]): Stop[] {
  const stops: Stop[] = [];
  const seenGroups = new Set<string>();
  for (const field of fields) {
    if (!isNamedRadio(field)) {
      stops.push({ members: [field], target: field });
    } else if (!seenGroups.has(field.name)) {
      seenGroups.add(field.name);
      const members = fields.filter(
        (other): other is HTMLInputElement => isNamedRadio(other) && other.name === field.name,
      );
      stops.push({ members, target: members.find((radio) => radio.checked) ?? field });
    }
  }
  return stops;
}

/** The next field of `from`'s form to focus, or `null` after the last one. */
export function nextFormField(from: HTMLElement): HTMLElement | null {
  const form = (from as Field).form;
  if (!form) return null;
  const fields = Array.from(
    form.querySelectorAll<Field>(
      'input, textarea, button[role="combobox"], button[data-date-picker-trigger]',
    ),
  ).filter(isCandidate);
  const stops = stopsOf(fields);
  const current = stops.findIndex((stop) => stop.members.includes(from as Field));
  if (current >= 0) return stops[current + 1]?.target ?? null;
  const following = stops.find(
    (stop) => from.compareDocumentPosition(stop.members[0]!) & Node.DOCUMENT_POSITION_FOLLOWING,
  );
  return following?.target ?? null;
}
