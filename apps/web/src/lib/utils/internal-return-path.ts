const DUMMY_BASE = 'http://internal.invalid';
const CONTROL_CHARACTERS = /[\u0000-\u001F\u007F]/;

/** One leading `/`, so never `//host`. */
function startsWithSingleSlash(path: string): boolean {
  return path.startsWith('/') && !path.startsWith('//');
}

/** A same-origin path under a supported locale, or `null` (epic §6.4); the result is the resolved path. */
export function internalReturnPath(
  value: string | null,
  isLocale: (segment: string | undefined) => boolean,
): string | null {
  // Browsers read `\` as `/`, so a path with one is never what it looks like: refuse it outright.
  if (
    value === null ||
    value.includes('\\') ||
    !startsWithSingleSlash(value) ||
    CONTROL_CHARACTERS.test(value)
  ) {
    return null;
  }

  let resolved: URL;
  try {
    resolved = new URL(value, DUMMY_BASE);
  } catch {
    return null;
  }
  if (resolved.origin !== DUMMY_BASE) return null;

  // Resolution folds dot segments, so the check is repeated on the result.
  const { pathname, search } = resolved;
  if (!startsWithSingleSlash(pathname) || !isLocale(pathname.split('/')[1])) return null;
  return pathname + search;
}
