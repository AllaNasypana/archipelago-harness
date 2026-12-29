import type { TransactionContext } from '../../src/common/unit-of-work.js';
import { WeekCalendar } from '../../src/modules/weeks/application/week-calendar.js';
import { TimeZoneHistoryRepository } from '../../src/modules/weeks/application/time-zone-history-repository.js';
import { WeekRepository } from '../../src/modules/weeks/application/week-repository.js';
import type { TimeZoneEntry } from '../../src/modules/weeks/domain/week.js';
import type { WorkspaceRepository } from '../../src/modules/workspaces/application/workspace-repository.js';
import { CallerWorkspace } from '../../src/modules/workspaces/contracts/index.js';
import { FakeClock } from './fake-clock.js';
import { PassThroughUnitOfWork, type CallLog } from './identity-fakes.js';

export class RecordingHistory extends TimeZoneHistoryRepository {
  readonly listed: { workspaceId: string; tx: TransactionContext }[] = [];
  readonly inserts: unknown[] = [];

  constructor(private readonly entries: Record<string, TimeZoneEntry[]>) {
    super();
  }

  insert(entry: unknown): Promise<void> {
    this.inserts.push(entry);
    return Promise.resolve();
  }

  listOf(
    workspaceId: string,
    tx: TransactionContext,
  ): Promise<TimeZoneEntry[]> {
    this.listed.push({ workspaceId, tx });
    return Promise.resolve(this.entries[workspaceId] ?? []);
  }
}

/** Counts the reads of the finalized weeks; no week is finalized. */
export class CountingWeekRepository extends WeekRepository {
  readonly reads: { workspaceId: string; weekStarts: string[] }[] = [];

  lockForFinalization(): Promise<Date | null> {
    return Promise.reject(new Error('unused'));
  }

  markFinalized(): Promise<void> {
    return Promise.reject(new Error('unused'));
  }

  finalizedAmong(
    workspaceId: string,
    weekStarts: string[],
  ): Promise<{ weekStart: string; finalizedAt: Date }[]> {
    this.reads.push({ workspaceId, weekStarts: [...weekStarts] });
    return Promise.resolve([]);
  }

  lockShared(): Promise<{ weekStart: string; finalized: boolean }[]> {
    return Promise.reject(new Error('unused: a list read never locks'));
  }
}

/** The three collaborators of the two week reads, with real `WeekCalendar` and `CallerWorkspace` over fakes. */
export function weekReadSetup(options: {
  now?: Date;
  userId?: string;
  workspaceId?: string;
  history: TimeZoneEntry[];
}) {
  const userId = options.userId ?? 'user-1';
  const workspaceId = options.workspaceId ?? 'ws-1';
  const log: CallLog = [];
  const lookups: { userId: string; tx: TransactionContext }[] = [];
  const workspaces = {
    findWorkspaceIdOf: (id: string, tx: TransactionContext) => {
      lookups.push({ userId: id, tx });
      return Promise.resolve(id === userId ? workspaceId : null);
    },
  } as unknown as WorkspaceRepository;
  const history = new RecordingHistory({ [workspaceId]: options.history });
  const clock = new FakeClock(options.now ?? new Date('2026-03-18T12:00:00Z'));
  return {
    userId,
    workspaceId,
    log,
    lookups,
    history,
    clock,
    collaborators: [
      new PassThroughUnitOfWork(log),
      new CallerWorkspace(workspaces),
      new WeekCalendar(clock, history),
    ] as const,
  };
}

/** Independent of the code under test: Monday + 6 days by UTC calendar arithmetic. */
export function sundayAfter(monday: string): string {
  const date = new Date(`${monday}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 6);
  return date.toISOString().slice(0, 10);
}
