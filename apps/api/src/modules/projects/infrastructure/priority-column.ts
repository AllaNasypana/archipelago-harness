import { PRIORITIES, type Priority } from '../domain/priority.js';

/** D-02-06: P1/P2/P3 are stored as 1/2/3; the mapping lives only in the adapter. */
export function priorityToColumn(priority: Priority): number {
  return PRIORITIES.indexOf(priority) + 1;
}

export function priorityFromColumn(column: number): Priority {
  const priority = PRIORITIES[column - 1];
  if (priority === undefined) {
    throw new Error(`Unknown priority column value: ${column}`);
  }
  return priority;
}
