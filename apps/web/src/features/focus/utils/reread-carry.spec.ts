import { planGoal } from '@/test/fixtures/weekly-plan';
import type { CarriedPlan, CarryForward, CreateBlock } from '../types';
import { rereadCarry } from './reread-carry';

const PLAN: CarriedPlan = {
  weekStart: '2026-11-16',
  weekEnd: '2026-11-22',
  version: 2,
  goals: [
    planGoal({ goalId: 'goal-2', name: 'Ship the app', plannedAttention: 40 }),
    planGoal({ goalId: 'goal-1', name: 'Read books', plannedAttention: 60 }),
  ],
};
/** The same version, with Read books archived since. */
const ARCHIVED: CarriedPlan = {
  ...PLAN,
  goals: [PLAN.goals[0]!, { ...PLAN.goals[1]!, archived: true }],
};
const NEWER: CarriedPlan = { ...PLAN, version: 3, weekStart: '2026-11-09', weekEnd: '2026-11-15' };
const read = (carried: CarriedPlan | null): CarryForward => ({ carried });
const pageOpened = (baseline: CarriedPlan = PLAN): CreateBlock => ({
  kind: 'carried',
  baseline,
  isPageOpened: true,
});
const clickOpened: CreateBlock = { kind: 'carried', baseline: PLAN, isPageOpened: false };

describe('rereadCarry: no form open (US-06-09-web AC-7)', () => {
  it('opens as a first load on a plan: the page-opened carried draft, no swap', () => {
    const next = rereadCarry({ block: { kind: 'failed' }, latest: null }, read(PLAN), false);

    expect(next).toEqual({ block: pageOpened(), latest: read(PLAN), swap: false });
  });

  it('opens Empty on nothing to carry, no swap', () => {
    const next = rereadCarry({ block: { kind: 'failed' }, latest: null }, read(null), false);

    expect(next).toEqual({ block: { kind: 'empty' }, latest: read(null), swap: false });
  });

  it('stays the Load error on a failure and keeps the latest read', () => {
    const latest = read(PLAN);

    const next = rereadCarry({ block: { kind: 'failed' }, latest }, null, false);

    expect(next).toEqual({ block: { kind: 'failed' }, latest, swap: false });
  });

  it('Empty with a success on a plan: the latest read only, no swap', () => {
    const next = rereadCarry({ block: { kind: 'empty' }, latest: read(null) }, read(PLAN), false);

    expect(next).toEqual({ block: { kind: 'empty' }, latest: read(PLAN), swap: false });
  });

  it('Empty with a success on nothing to carry: the offer disappears, so a swap', () => {
    const next = rereadCarry({ block: { kind: 'empty' }, latest: read(PLAN) }, read(null), false);

    expect(next).toEqual({ block: { kind: 'empty' }, latest: read(null), swap: true });
  });

  it('Empty without an offer and nothing to carry again: no swap', () => {
    const next = rereadCarry({ block: { kind: 'empty' }, latest: read(null) }, read(null), false);

    expect(next.swap).toBe(false);
  });

  it('Empty with a failure becomes the Load error and keeps the latest read, a swap', () => {
    const latest = read(PLAN);

    const next = rereadCarry({ block: { kind: 'empty' }, latest }, null, false);

    expect(next).toEqual({ block: { kind: 'failed' }, latest, swap: true });
  });
});

describe('rereadCarry: untouched page-opened carried draft, not held (US-06-09-web AC-2)', () => {
  const state = { block: pageOpened(), latest: read(PLAN) };

  it('keeps the draft when the read equals its baseline, and takes the read as the latest', () => {
    const same = read({ ...PLAN, goals: PLAN.goals.map((goal) => ({ ...goal })) });

    const next = rereadCarry(state, same, false);

    expect(next).toEqual({ block: pageOpened(), latest: same, swap: false });
  });

  it.each([
    ['a newer version', NEWER],
    ['the same version with a Goal archived since', ARCHIVED],
    [
      'the same version with a renamed Goal',
      { ...PLAN, goals: [PLAN.goals[0]!, { ...PLAN.goals[1]!, name: 'Read more' }] },
    ],
    [
      'the same version with a renamed Project',
      {
        ...PLAN,
        goals: [
          PLAN.goals[0]!,
          { ...PLAN.goals[1]!, project: { name: 'Reading', archived: false } },
        ],
      },
    ],
  ])('draws the draft anew from %s: new baseline, a swap', (_name, plan: CarriedPlan) => {
    const next = rereadCarry(state, read(plan), false);

    expect(next).toEqual({ block: pageOpened(plan), latest: read(plan), swap: true });
  });

  it('becomes Empty, Create only, when nothing is carried any more: a swap', () => {
    const next = rereadCarry(state, read(null), false);

    expect(next).toEqual({ block: { kind: 'empty' }, latest: read(null), swap: true });
  });

  it('compares with the baseline, not with an earlier read', () => {
    const drifted = { block: pageOpened(PLAN), latest: read(ARCHIVED) };

    const next = rereadCarry(drifted, read(PLAN), false);

    expect(next.block).toEqual(pageOpened());
    expect(next.swap).toBe(false);
  });

  it('keeps the draft and the latest read on a failure', () => {
    const next = rereadCarry(state, null, false);

    expect(next).toEqual({ block: pageOpened(), latest: read(PLAN), swap: false });
  });

  it('draws anew from the latest read when a hold ends (read as the carry), no further read', () => {
    const held = { block: pageOpened(PLAN), latest: read(ARCHIVED) };

    const next = rereadCarry(held, held.latest, false);

    expect(next).toEqual({ block: pageOpened(ARCHIVED), latest: read(ARCHIVED), swap: true });
  });

  it('keeps the draft when a hold ends and the latest read equals its baseline', () => {
    const held = { block: pageOpened(PLAN), latest: read(PLAN) };

    const next = rereadCarry(held, held.latest, false);

    expect(next).toEqual({ block: pageOpened(PLAN), latest: read(PLAN), swap: false });
  });
});

describe('rereadCarry: a held draft (US-06-09-web AC-2, AC-4)', () => {
  it.each([
    ['an edited or Saving page-opened carried draft', pageOpened()],
    ['a click-opened carried draft', clickOpened],
    ['a Create form', { kind: 'create' } as CreateBlock],
  ])('%s keeps its block and only takes the read as the latest, no swap', (_name, block) => {
    const state = { block, latest: read(PLAN) };

    expect(rereadCarry(state, read(NEWER), true)).toEqual({
      block,
      latest: read(NEWER),
      swap: false,
    });
    expect(rereadCarry(state, read(null), true)).toEqual({
      block,
      latest: read(null),
      swap: false,
    });
  });

  it.each([
    ['a page-opened carried draft', pageOpened()],
    ['a click-opened carried draft', clickOpened],
    ['a Create form', { kind: 'create' } as CreateBlock],
  ])('%s is unchanged by a failure, with the latest read kept', (_name, block) => {
    const latest = read(PLAN);

    expect(rereadCarry({ block, latest }, null, true)).toEqual({ block, latest, swap: false });
  });
});
