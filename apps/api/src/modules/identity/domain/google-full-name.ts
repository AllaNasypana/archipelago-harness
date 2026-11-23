import type { GoogleIdTokenClaims } from './google-claims.js';
import { hasControlCharacter } from './full-name.js';

const MAX_UNITS = 100;
const MIN_UNITS = 2;

function text(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

/** Trim, cut to 100 UTF-16 units without splitting a surrogate pair, trim the end again. */
function fitted(candidate: string): string {
  const trimmed = candidate.trim();
  if (trimmed.length <= MAX_UNITS) return trimmed;
  const lastKept = trimmed.charCodeAt(MAX_UNITS - 1);
  const splitsPair = lastKept >= 0xd800 && lastKept <= 0xdbff;
  return trimmed.slice(0, splitsPair ? MAX_UNITS - 1 : MAX_UNITS).trimEnd();
}

/** GOOG-03 / BR-006: the first usable of name, given + family, email local part, whole email. */
export function googleFullName(
  claims: GoogleIdTokenClaims,
  email: string,
): string {
  const given = text(claims.given_name)?.trim();
  const family = text(claims.family_name)?.trim();
  const candidates = [
    text(claims.name),
    [given, family].filter(Boolean).join(' '),
    email.slice(0, email.lastIndexOf('@')),
    email,
  ];
  for (const candidate of candidates) {
    if (candidate === undefined) continue;
    const name = fitted(candidate);
    if (name.length >= MIN_UNITS && !hasControlCharacter(name)) return name;
  }
  return email;
}
