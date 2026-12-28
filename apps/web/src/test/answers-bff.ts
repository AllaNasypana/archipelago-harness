export type Answers = {
  wentWell: string;
  didNotGoAsPlanned: string;
  willChangeNextWeek: string;
  version: number;
};

export const answers = (wentWell = '', version = 3, extra: Partial<Answers> = {}): Answers => ({
  wentWell,
  didNotGoAsPlanned: '',
  willChangeNextWeek: '',
  version,
  ...extra,
});

export const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
export const failure = (status: number, code: string) => () => json({ code }, status);
export const networkError = (): Response => {
  throw new TypeError('Failed to fetch');
};

type Method = 'GET' | 'PUT' | 'POST';
/** Answers one request; `apply` is what the BFF does when nothing goes wrong. */
type Reply = (apply: () => Response) => Response;

/** A BFF of one week's answers: it stores what is saved and refuses another version. */
export function answersBff(initial: Answers = answers()) {
  let stored = initial;
  const calls: { method: Method; url: string; init: RequestInit; body: Answers }[] = [];
  const replies: Record<Method, Reply[]> = { GET: [], PUT: [], POST: [] };
  const holds: Record<Method, Promise<Reply>[]> = { GET: [], PUT: [], POST: [] };
  const open = new Set<(reply?: Reply) => void>();

  const fetchMock = vi.fn<typeof fetch>(async (input, init = {}) => {
    const url = String(input);
    if (url.startsWith('/api/workspace/revision')) return new Response(null, { status: 204 });
    const method = (init.method ?? 'GET') as Method;
    const body = (init.body ? JSON.parse(String(init.body)) : null) as Answers;
    calls.push({ method, url, init, body });
    const apply = () => {
      if (method === 'GET') return json(stored);
      // The only POST of the page is Finalize Week, which changes no answer.
      if (method === 'POST') return new Response(null, { status: 204 });
      if (body.version !== stored.version) return json({ code: 'stale_write' }, 409);
      stored = { ...body, version: stored.version + 1 };
      return json({ version: stored.version });
    };
    const held = holds[method].shift();
    const reply = held ? await held : replies[method].shift();
    return reply ? reply(apply) : apply();
  });

  return {
    fetch: fetchMock,
    puts: () => calls.filter((call) => call.method === 'PUT'),
    gets: () => calls.filter((call) => call.method === 'GET'),
    posts: () =>
      calls
        .filter((call) => call.method === 'POST')
        .map(({ url, init, body }) => ({ url, init, body: body as unknown })),
    stored: () => stored,
    /** A change made elsewhere. */
    store: (next: Answers) => {
      stored = next;
    },
    /** The next request of the method is answered by `reply`. */
    reply: (method: Method, reply: Reply) => replies[method].push(reply),
    /** The next request of the method waits for the returned release. */
    hold: (method: Method) => {
      const held = Promise.withResolvers<Reply>();
      holds[method].push(held.promise);
      const release = (reply: Reply = (apply) => apply()) => {
        open.delete(release);
        held.resolve(reply);
      };
      open.add(release);
      return release;
    },
    /** For `afterEach`: no save of one test is still running in the next one. */
    releaseAll: () => {
      for (const release of open) release(() => json({ code: 'unexpected' }, 500));
    },
  };
}
