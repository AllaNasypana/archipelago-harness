import type { LatestContributionsOutcome, ReloadedRow } from '../types';
import { isEditableContribution } from './is-editable-contribution';

/**
 * What the newest entries a Goal Details section shows say of a row the api reported stale. An
 * entry missing from a read that succeeded has `left` the five newest, never `gone`: five entries
 * are no proof of a deletion (C2). A missing or failed read is `unchanged`, no proof of anything.
 */
export function toReloadedLatestRow(
  id: string,
  version: number,
  data: LatestContributionsOutcome | undefined,
): ReloadedRow {
  if (data?.kind !== 'items') return { kind: 'unchanged' };
  const row = data.items.find((item) => item.id === id);
  if (!row) return { kind: 'left' };
  if (!isEditableContribution(row)) return { kind: 'locked', row };
  return row.version === version ? { kind: 'unchanged' } : { kind: 'fresh', row };
}
