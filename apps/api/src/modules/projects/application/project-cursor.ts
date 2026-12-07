import { decodeCursor, encodeCursor } from '../../../common/cursor.js';
import { PRIORITIES, type Priority } from '../../../common/priority.js';
import type { ProjectView } from './project-repository.js';

export type ProjectCursor = { priority: Priority; name: string; id: string };

const CONTROL_CHARACTER = /\p{Cc}/u;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The sort position of an item: `[priority 1|2|3, stored name, id]`. */
export function formatProjectCursor(item: ProjectView): string {
  return encodeCursor([
    PRIORITIES.indexOf(item.priority) + 1,
    item.name,
    item.id,
  ]);
}

export function parseProjectCursor(raw: string): ProjectCursor | null {
  const values = decodeCursor(raw);
  if (values?.length !== 3) return null;
  const [priority, name, id] = values;
  if (typeof priority !== 'number' || !Number.isInteger(priority)) return null;
  const parsedPriority = PRIORITIES[priority - 1];
  if (parsedPriority === undefined) return null;
  if (typeof name !== 'string' || CONTROL_CHARACTER.test(name)) return null;
  if (typeof id !== 'string' || !UUID.test(id)) return null;
  return { priority: parsedPriority, name, id };
}
