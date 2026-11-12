// Mailpit HTTP API (local `pnpm db:up`). Never deletes mail: each test uses a unique recipient.
const baseUrl = (): string =>
  process.env.MAILPIT_API_URL ?? 'http://127.0.0.1:8025';

export interface MailpitMessage {
  From: { Name: string; Address: string };
  To: { Name: string; Address: string }[];
  Subject: string;
  Text: string;
  HTML: string;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(`${baseUrl()}${path}`);
  if (!response.ok)
    throw new Error(`Mailpit ${path} answered ${response.status}`);
  return (await response.json()) as T;
}

/** Polls every 100 ms for up to 5 s: delivery is not synchronous with `sendMail` resolving. */
export async function findMessagesTo(
  address: string,
): Promise<MailpitMessage[]> {
  const deadline = Date.now() + 5_000;
  for (;;) {
    const found = await getJson<{ messages: { ID: string }[] }>(
      `/api/v1/search?query=${encodeURIComponent(`to:"${address}"`)}`,
    );
    if (found.messages.length > 0 || Date.now() >= deadline) {
      return Promise.all(
        found.messages.map((m) =>
          getJson<MailpitMessage>(`/api/v1/message/${m.ID}`),
        ),
      );
    }
    await sleep(100);
  }
}
