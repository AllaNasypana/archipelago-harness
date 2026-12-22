import type { CarriedPlan, CarryForward, CreateBlock, RereadState } from '../types';
import { carriedEqual } from './carried-equal';

const pageOpened = (baseline: CarriedPlan): CreateBlock => ({
  kind: 'carried',
  baseline,
  isPageOpened: true,
});

/** Whether two carry outcomes are the same read: a re-read of an unchanged plan is no news. */
export function isSameCarry(a: CarryForward | null, b: CarryForward | null): boolean {
  if (a === null || b === null) return a === b;
  if (a.carried === null || b.carried === null) return a.carried === b.carried;
  return carriedEqual(a.carried, b.carried);
}

/**
 * What the block becomes when a carry read arrives (`null` = it failed) or a hold ends: the
 * Re-read table of US-06-09-web. `swap` tells that content the user may stand in was replaced.
 */
export function rereadCarry(
  { block, latest }: RereadState,
  carry: CarryForward | null,
  isHeld: boolean,
): RereadState & { swap: boolean } {
  if (carry === null) {
    return block.kind === 'empty'
      ? { block: { kind: 'failed' }, latest, swap: true }
      : { block, latest, swap: false };
  }
  if (block.kind === 'failed') {
    const opened = carry.carried ? pageOpened(carry.carried) : ({ kind: 'empty' } as const);
    return { block: opened, latest: carry, swap: false };
  }
  if (block.kind === 'empty') {
    return { block, latest: carry, swap: Boolean(latest?.carried) && !carry.carried };
  }
  if (block.kind !== 'carried' || isHeld || !block.isPageOpened) {
    return { block, latest: carry, swap: false };
  }
  if (!carry.carried) return { block: { kind: 'empty' }, latest: carry, swap: true };
  if (carriedEqual(block.baseline, carry.carried)) return { block, latest: carry, swap: false };
  return { block: pageOpened(carry.carried), latest: carry, swap: true };
}
