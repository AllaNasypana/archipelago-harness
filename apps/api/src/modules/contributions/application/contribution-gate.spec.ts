import type { TransactionContext } from '../../../common/unit-of-work.js';
import {
  GoalArchivedError,
  GoalCompletedError,
  GoalNotActiveOnDateError,
  GoalProjectArchivedError,
  type GoalReferences,
} from '../../goals/contracts/index.js';
import {
  WeekFinalizedError,
  type WeekCalendar,
  type WeekLock,
} from '../../weeks/contracts/index.js';
import { ContributionDateInFutureError } from '../domain/errors.js';
import { ContributionGate } from './contribution-gate.js';

const CALLER = { userId: 'user-1', workspaceId: 'ws-1' };
const GOAL_ID = '1c2d3e4f-8a6f-4c52-9b1a-2f7f2d0a1c22';
const PROJECT_ID = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11';
const TX: TransactionContext = { kind: 'transaction' };
const TODAY = '2026-03-18';
const MONDAYS: Record<string, string> = {
  '2026-03-10': '2026-03-09',
  '2026-03-18': '2026-03-16',
};

interface Options {
  today?: string;
  weekFinalized?: boolean;
  goalError?: Error;
}

function setup(options: Options = {}) {
  const log: string[] = [];
  const calls: { method: string; args: unknown[]; tx: unknown }[] = [];
  const record = (method: string, args: unknown[], tx: unknown) => {
    log.push(method);
    calls.push({ method, args, tx });
  };
  const weekCalendar = {
    today: (workspaceId: string, tx: unknown) => {
      record('today', [workspaceId], tx);
      return Promise.resolve(options.today ?? TODAY);
    },
    weekOf: (workspaceId: string, date: string, tx: unknown) => {
      record('weekOf', [workspaceId, date], tx);
      return Promise.resolve({ weekStart: MONDAYS[date]!, timeZone: 'UTC' });
    },
  } as unknown as WeekCalendar;
  const weekLock = {
    assertOpen: (workspaceId: string, weekStarts: string[], tx: unknown) => {
      record('assertOpen', [workspaceId, weekStarts], tx);
      return options.weekFinalized
        ? Promise.reject(new WeekFinalizedError(weekStarts[0]!))
        : Promise.resolve();
    },
  } as unknown as WeekLock;
  const lockWith = (method: string) => (ref: unknown, tx: unknown) => {
    record(method, [ref], tx);
    return options.goalError
      ? Promise.reject(options.goalError)
      : Promise.resolve({ goalId: GOAL_ID, projectId: PROJECT_ID });
  };
  const goalReferences = {
    lockForNew: lockWith('lockForNew'),
    lockForExisting: lockWith('lockForExisting'),
  } as unknown as GoalReferences;
  const writes: unknown[] = [];
  const write = (goal: unknown) => {
    log.push('write');
    writes.push(goal);
    return Promise.resolve('written');
  };
  return {
    log,
    calls,
    writes,
    write,
    gate: new ContributionGate(weekCalendar, weekLock, goalReferences),
  };
}

const input = {
  caller: CALLER,
  goalId: GOAL_ID,
  date: '2026-03-10' as string | null,
  weekDates: ['2026-03-10'] as readonly string[],
  goalState: 'new' as 'new' | 'existing',
};

describe('ContributionGate.run (US-04-04-api AC-3 to AC-7, D-04-12, D-04-23)', () => {
  it('runs today, weekOf, assertOpen, lockForNew and write last, and answers what write answers (AC-4, AC-7)', async () => {
    const { gate, log, write } = setup();

    const result = await gate.run(input, write, TX);

    expect(log).toEqual([
      'today',
      'weekOf',
      'assertOpen',
      'lockForNew',
      'write',
    ]);
    expect(result).toBe('written');
  });

  it('hands the lock answer to write and passes the caller transaction to every call (AC-7)', async () => {
    const { gate, calls, writes, write } = setup();

    await gate.run(input, write, TX);

    expect(writes).toEqual([{ goalId: GOAL_ID, projectId: PROJECT_ID }]);
    expect(calls.map((call) => call.tx)).toEqual([TX, TX, TX, TX]);
    expect(calls.map((call) => [call.method, call.args])).toEqual([
      ['today', ['ws-1']],
      ['weekOf', ['ws-1', '2026-03-10']],
      ['assertOpen', ['ws-1', ['2026-03-09']]],
      ['lockForNew', [{ goalId: GOAL_ID, date: '2026-03-10', caller: CALLER }]],
    ]);
  });

  it('accepts today itself (AC-2)', async () => {
    const { gate, log, write } = setup();

    await gate.run({ ...input, date: TODAY, weekDates: [TODAY] }, write, TX);

    expect(log).toContain('write');
  });

  it('refuses a date after today before any week or Goal call, and does not write (AC-4, D-04-23)', async () => {
    const { gate, log, write } = setup({ today: '2026-03-09' });

    await expect(gate.run(input, write, TX)).rejects.toBeInstanceOf(
      ContributionDateInFutureError,
    );

    expect(log).toEqual(['today']);
  });

  it('propagates WeekFinalizedError without a Goal lock or a write (AC-5, D-04-23)', async () => {
    const { gate, log, write } = setup({ weekFinalized: true });

    await expect(gate.run(input, write, TX)).rejects.toBeInstanceOf(
      WeekFinalizedError,
    );

    expect(log).toEqual(['today', 'weekOf', 'assertOpen']);
  });

  it.each([
    ['GoalProjectArchivedError', new GoalProjectArchivedError()],
    ['GoalArchivedError', new GoalArchivedError()],
    ['GoalCompletedError', new GoalCompletedError()],
    ['GoalNotActiveOnDateError', new GoalNotActiveOnDateError()],
    ['a not found failure', new Error('goal_not_found')],
  ])('propagates %s unchanged and does not write (AC-6)', async (_n, error) => {
    const { gate, log, write } = setup({ goalError: error });

    await expect(gate.run(input, write, TX)).rejects.toBe(error);

    expect(log).not.toContain('write');
  });

  it('uses lockForExisting and never lockForNew for an existing Goal (D-04-12)', async () => {
    const { gate, log, write } = setup();

    await gate.run({ ...input, goalState: 'existing' }, write, TX);

    expect(log).toContain('lockForExisting');
    expect(log).not.toContain('lockForNew');
    expect(log.at(-1)).toBe('write');
  });

  it('does not read today for a null date and passes null to the Goal lock (D-04-12 Delete)', async () => {
    const { gate, log, calls, write } = setup();

    await gate.run({ ...input, date: null, goalState: 'existing' }, write, TX);

    expect(log).not.toContain('today');
    expect(
      calls.find((call) => call.method === 'lockForExisting')!.args,
    ).toEqual([{ goalId: GOAL_ID, date: null, caller: CALLER }]);
  });

  it('asks assertOpen once with the Mondays of two dates in two weeks (D-04-12)', async () => {
    const { gate, calls, write } = setup();

    await gate.run(
      {
        ...input,
        goalState: 'existing',
        date: '2026-03-18',
        weekDates: ['2026-03-10', '2026-03-18'],
      },
      write,
      TX,
    );

    const asserts = calls.filter((call) => call.method === 'assertOpen');
    expect(asserts).toHaveLength(1);
    expect(asserts[0]!.args).toEqual(['ws-1', ['2026-03-09', '2026-03-16']]);
  });
});
