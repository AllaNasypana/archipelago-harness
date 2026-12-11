import type { InfiniteData } from '@tanstack/react-query';
import type { ContributionListItem, ContributionListPage, ReloadedRow } from '../types';
import { isEditableContribution } from './is-editable-contribution';

function findRow(
  data: InfiniteData<ContributionListPage>,
  id: string,
): ContributionListItem | null {
  for (const { items } of data.pages) {
    const row = items.find((item) => item.id === id);
    if (row) return row;
  }
  return null;
}

/**
 * What the list the page shows says of the row a save was made on. Missing data is `unchanged`,
 * never `gone`: an unread list is no proof of a deletion.
 */
export function toReloadedRow(
  id: string,
  version: number,
  data: InfiniteData<ContributionListPage> | undefined,
): ReloadedRow {
  if (!data) return { kind: 'unchanged' };
  const row = findRow(data, id);
  if (!row) return { kind: 'gone' };
  if (!isEditableContribution(row)) return { kind: 'locked', row };
  return row.version === version ? { kind: 'unchanged' } : { kind: 'fresh', row };
}
