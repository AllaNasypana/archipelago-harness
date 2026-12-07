import { vi } from 'vitest';
import { FakeClock } from '../../../test/support/fake-clock.js';
import {
  PassThroughUnitOfWork,
  type CallLog,
} from '../../../test/support/identity-fakes.js';
import { Outbox, type NewOutboxEvent } from '../../common/outbox.js';
import type { TransactionContext } from '../../common/unit-of-work.js';
import {
  EmailAlreadyRegisteredError,
  ThrottledError,
  type AccountRegistration,
  type PendingAccount,
  type RegisteredAccount,
  type RegistrationCredentials,
} from '../../modules/identity/contracts/index.js';
import type { WeekCalendar } from '../../modules/weeks/contracts/index.js';
import type { PersonalWorkspaces } from '../../modules/workspaces/contracts/index.js';
import { RegisterAccount } from './register-account.js';

const NOW = new Date('2026-01-01T00:00:00.000Z');
const PENDING = { token: 'pending' } as unknown as PendingAccount;
const REGISTERED: RegisteredAccount = {
  userId: 'user-1',
  timeZone: 'Europe/Kyiv',
  session: {
    sessionId: 'session-1',
    refreshToken: 'refresh-token',
    times: {
      createdAt: NOW,
      absoluteExpiresAt: new Date('2026-01-31T00:00:00.000Z'),
      lastActivityAt: NOW,
    },
  },
};
const CREDENTIALS: RegistrationCredentials = {
  accessToken: 'access',
  accessTokenExpiresAt: new Date('2026-01-01T00:15:00.000Z'),
  refreshToken: 'refresh-token',
  sessionExpiresAt: new Date('2026-01-31T00:00:00.000Z'),
};
const COMMAND = {
  fullName: 'Ada Lovelace',
  email: 'ada@example.com',
  password: 'Abcdef1!',
  timeZone: 'Europe/Kyiv' as unknown,
  locale: 'uk' as unknown,
  clientKey: '203.0.113.7',
};

class FakeOutbox extends Outbox {
  readonly events: { event: NewOutboxEvent; tx: TransactionContext }[] = [];
  failure: Error | null = null;

  constructor(private readonly log: CallLog) {
    super();
  }

  enqueue(event: NewOutboxEvent, tx: TransactionContext): Promise<void> {
    this.log.push('enqueue');
    this.events.push({ event, tx });
    return this.failure ? Promise.reject(this.failure) : Promise.resolve();
  }
}

function setup() {
  const log: CallLog = [];
  const accounts = {
    begin: vi.fn((_command: { clientKey: string; password: string }) => {
      log.push('begin');
      return Promise.resolve(PENDING);
    }),
    create: vi.fn(
      (
        _pending: PendingAccount,
        _details: unknown,
        _tx: TransactionContext,
      ): Promise<RegisteredAccount> => {
        log.push('create');
        return Promise.resolve(REGISTERED);
      },
    ),
    issueCredentials: vi.fn(
      (
        _registered: RegisteredAccount,
        _now: Date,
      ): Promise<RegistrationCredentials> => {
        log.push('issueCredentials');
        return Promise.resolve(CREDENTIALS);
      },
    ),
    abandon: vi.fn((_pending: PendingAccount) => {
      log.push('abandon');
      return Promise.resolve();
    }),
  };
  const workspaces = {
    createPersonal: vi.fn((_userId: string, _tx: TransactionContext) => {
      log.push('createPersonal');
      return Promise.resolve({ workspaceId: 'workspace-1' });
    }),
  };
  const weeks = {
    startHistory: vi.fn(
      (
        _workspaceId: string,
        _timeZone: string,
        _at: Date,
        _tx: TransactionContext,
      ) => {
        log.push('startHistory');
        return Promise.resolve();
      },
    ),
  };
  const outbox = new FakeOutbox(log);
  const workflow = new RegisterAccount(
    new PassThroughUnitOfWork(log),
    new FakeClock(NOW),
    accounts as unknown as AccountRegistration,
    workspaces as unknown as PersonalWorkspaces,
    weeks as unknown as WeekCalendar,
    outbox,
  );
  return { log, accounts, workspaces, weeks, outbox, workflow };
}

describe('RegisterAccount.execute (AGENTS.md §3.9, §3.10)', () => {
  it('reserves and hashes before the transaction, writes inside it, issues the token after it commits (AC-1)', async () => {
    const { log, workflow } = setup();

    await workflow.execute(COMMAND);

    expect(log).toEqual([
      'begin',
      'uow.begin',
      'create',
      'createPersonal',
      'startHistory',
      'enqueue',
      'uow.commit',
      'issueCredentials',
    ]);
  });

  it('passes the command fields on and shares one transaction and one instant (AC-1)', async () => {
    const { accounts, workspaces, outbox, workflow } = setup();

    await workflow.execute(COMMAND);

    expect(accounts.begin).toHaveBeenCalledExactlyOnceWith({
      clientKey: COMMAND.clientKey,
      password: COMMAND.password,
    });
    const [pending, details, tx] = accounts.create.mock.calls[0]!;
    expect(pending).toBe(PENDING);
    expect(details).toEqual({
      fullName: 'Ada Lovelace',
      email: 'ada@example.com',
      timeZone: 'Europe/Kyiv',
      termsAcceptedAt: NOW,
    });
    expect(workspaces.createPersonal).toHaveBeenCalledExactlyOnceWith(
      'user-1',
      tx,
    );
    expect(outbox.events).toHaveLength(1);
    expect(outbox.events[0]!.tx).toBe(tx);
    expect(accounts.issueCredentials).toHaveBeenCalledExactlyOnceWith(
      REGISTERED,
      NOW,
    );
  });

  it('starts the timezone history once, with the new Workspace, the resolved zone, the workflow instant and the same transaction (US-03-11-api AC-1)', async () => {
    const { accounts, weeks, workflow } = setup();
    accounts.create.mockResolvedValueOnce({
      ...REGISTERED,
      timeZone: 'Asia/Tokyo',
    });

    await workflow.execute({ ...COMMAND, timeZone: 'Europe/Kyiv' });

    const tx = accounts.create.mock.calls[0]![2];
    expect(weeks.startHistory).toHaveBeenCalledExactlyOnceWith(
      'workspace-1',
      'Asia/Tokyo',
      NOW,
      tx,
    );
  });

  it('enqueues identity.user_registered with only the user id and the locale (AC-1)', async () => {
    const { outbox, workflow } = setup();

    await workflow.execute(COMMAND);

    expect(outbox.events[0]!.event).toEqual({
      type: 'identity.user_registered',
      ids: { userId: 'user-1' },
      locale: 'uk',
    });
  });

  it.each([42, null, undefined, {}])(
    'passes a non-string locale %j on as undefined (AC-1, Q10)',
    async (locale) => {
      const { outbox, workflow } = setup();

      await workflow.execute({ ...COMMAND, locale });

      expect(outbox.events[0]!.event.locale).toBeUndefined();
    },
  );

  it('passes a string locale on unchanged for the outbox to normalize (AC-1, Q10)', async () => {
    const { outbox, workflow } = setup();

    await workflow.execute({ ...COMMAND, locale: 'fr' });

    expect(outbox.events[0]!.event.locale).toBe('fr');
  });

  it('returns the user id and the credentials (AC-1)', async () => {
    const { workflow } = setup();

    await expect(workflow.execute(COMMAND)).resolves.toEqual({
      userId: 'user-1',
      credentials: CREDENTIALS,
    });
  });

  it('rethrows EmailAlreadyRegisteredError unchanged, keeps the reservation and writes nothing else (AC-3)', async () => {
    const { log, accounts, workflow } = setup();
    const taken = new EmailAlreadyRegisteredError();
    accounts.create.mockRejectedValueOnce(taken);

    await expect(workflow.execute(COMMAND)).rejects.toBe(taken);

    expect(accounts.abandon).not.toHaveBeenCalled();
    expect(log).not.toContain('createPersonal');
    expect(log).not.toContain('startHistory');
    expect(log).not.toContain('enqueue');
    expect(log).not.toContain('issueCredentials');
  });

  it('rethrows ThrottledError from begin without a transaction or an abandon (AC-4)', async () => {
    const { log, accounts, workflow } = setup();
    const refusal = new ThrottledError('client', 11, 30);
    accounts.begin.mockRejectedValueOnce(refusal);

    await expect(workflow.execute(COMMAND)).rejects.toBe(refusal);

    expect(log).toEqual([]);
    expect(accounts.abandon).not.toHaveBeenCalled();
  });

  it.each([
    ['create', 'create'],
    ['createPersonal', 'createPersonal'],
    ['startHistory', 'weeks'],
    ['enqueue', 'outbox'],
  ])(
    'abandons the reservation once and rethrows the same error when %s fails (AC-5)',
    async (step) => {
      const { accounts, workspaces, weeks, outbox, workflow } = setup();
      const failure = new Error(`${step} failed`);
      if (step === 'create') accounts.create.mockRejectedValueOnce(failure);
      if (step === 'createPersonal') {
        workspaces.createPersonal.mockRejectedValueOnce(failure);
      }
      if (step === 'startHistory') {
        weeks.startHistory.mockRejectedValueOnce(failure);
      }
      if (step === 'enqueue') outbox.failure = failure;

      await expect(workflow.execute(COMMAND)).rejects.toBe(failure);

      expect(accounts.abandon).toHaveBeenCalledExactlyOnceWith(PENDING);
    },
  );

  it('does not abandon when issuing the token fails after the commit (AC-5)', async () => {
    const { accounts, workflow } = setup();
    const failure = new Error('signing failed');
    accounts.issueCredentials.mockRejectedValueOnce(failure);

    await expect(workflow.execute(COMMAND)).rejects.toBe(failure);

    expect(accounts.abandon).not.toHaveBeenCalled();
  });
});
