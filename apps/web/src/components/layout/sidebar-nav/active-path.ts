/** True for the item's own path or any path below it, within the locale prefix. */
export function isActivePath(pathname: string, locale: string, path: string): boolean {
  const base = `/${locale}${path}`;
  return pathname === base || pathname.startsWith(`${base}/`);
}
