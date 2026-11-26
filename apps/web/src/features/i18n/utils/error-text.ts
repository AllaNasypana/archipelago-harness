import type { Messages } from '../types';

/** The text of an api or client error code; an unknown code reads as `unexpected`. */
export function errorText(messages: Messages, code: string): string {
  const texts: Record<string, string> = messages.errors;
  return texts[code] ?? messages.errors.unexpected;
}
