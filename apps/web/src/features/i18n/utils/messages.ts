import en from '../messages/en.json';
import uk from '../messages/uk.json';
import type { DeepPartial, Locale, Messages, PluralMessage } from '../types';

type Tree = { [key: string]: unknown };

function isTree(value: unknown): value is Tree {
  return typeof value === 'object' && value !== null;
}

const PLURAL_CATEGORIES: ReadonlySet<string> = new Set([
  'zero',
  'one',
  'two',
  'few',
  'many',
  'other',
]);

/** A message with one text per CLDR plural category and at least `other`. */
export function isPluralMessage(value: unknown): value is PluralMessage {
  return (
    isTree(value) &&
    typeof value.other === 'string' &&
    Object.keys(value).every((key) => PLURAL_CATEGORIES.has(key))
  );
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value !== '';
}

function mergePlural(base: PluralMessage, override: unknown): PluralMessage {
  if (!isTree(override) || !isText(override.other)) return base;
  const texts = Object.entries(override).filter(([, text]) => isText(text));
  return { ...base, ...Object.fromEntries(texts) };
}

function merge(base: Tree, override: unknown): Tree {
  const overrides = isTree(override) ? override : {};
  return Object.fromEntries(
    Object.entries(base).map(([key, value]) => {
      const next = overrides[key];
      if (isPluralMessage(value)) return [key, mergePlural(value, next)];
      if (isTree(value)) return [key, merge(value, next)];
      return [key, isText(next) ? next : value];
    }),
  );
}

/** Returns `base` with every non-empty `override` text applied; a missing or empty text keeps `base`. */
export function resolveMessages(base: Messages, override: DeepPartial<Messages>): Messages {
  return merge(base, override) as Messages;
}

const ukMessages = resolveMessages(en, uk);

export function getMessages(locale: Locale): Messages {
  return locale === 'uk' ? ukMessages : en;
}

/** Flattens nested message keys to dotted paths, e.g. `home.tagline`. */
export function messageKeys(messages: object, prefix = ''): string[] {
  return Object.entries(messages).flatMap(([key, value]) => {
    const path = `${prefix}${key}`;
    return isTree(value) && !isPluralMessage(value) ? messageKeys(value, `${path}.`) : [path];
  });
}
