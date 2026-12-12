import { decodeCursor, encodeCursor } from '../../../common/cursor.js';

export type ProgressEventCursor = { occurredAt: Date; id: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The sort position of an Event: `[occurredAt, id]`; ms precision is that of `timestamptz(3)`. */
export function formatProgressEventCursor(item: ProgressEventCursor): string {
  return encodeCursor([item.occurredAt.toISOString(), item.id]);
}

export function parseProgressEventCursor(
  raw: string,
): ProgressEventCursor | null {
  const values = decodeCursor(raw);
  if (values?.length !== 2) return null;
  const [instant, id] = values;
  if (typeof instant !== 'string' || typeof id !== 'string') return null;
  if (!UUID.test(id)) return null;
  const occurredAt = new Date(instant);
  if (Number.isNaN(occurredAt.getTime())) return null;
  if (occurredAt.toISOString() !== instant) return null;
  return { occurredAt, id };
}
