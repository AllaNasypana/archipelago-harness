import type { CreateBlock, Guard } from '../types';

/** The same object when nothing changes, so a report of the same value never re-renders. */
export function guardWith(current: Guard, patch: Partial<Guard>): Guard {
  const next = { ...current, ...patch };
  return next.isDirty === current.isDirty && next.isSaving === current.isSaving ? current : next;
}

/** The page re-read waits while work may be lost: any form but an untouched page-opened one. */
export function isHeldBlock(block: CreateBlock, guard: Guard): boolean {
  if (block.kind === 'create') return true;
  return block.kind === 'carried' && (!block.isPageOpened || guard.isDirty || guard.isSaving);
}
