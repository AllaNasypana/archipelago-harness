type CookieOptions = Record<string, unknown>;
type SetCall = [name: string, value: string, options: CookieOptions | undefined];

/** In-memory stand-in for the `cookies()` store of `next/headers`; `setCalls` records every write. */
export function fakeCookies(initial: Record<string, string> = {}) {
  const jar = new Map(Object.entries(initial));
  const setCalls: SetCall[] = [];
  const store = {
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) as string } : undefined),
    has: (name: string) => jar.has(name),
    set: (name: string, value: string, options?: CookieOptions) => {
      setCalls.push([name, value, options]);
      jar.set(name, value);
    },
    delete: (name: string) => {
      jar.delete(name);
    },
  };
  return { store, setCalls };
}
