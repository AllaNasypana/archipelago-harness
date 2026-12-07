import { vi } from 'vitest';
import { FakeClock } from '../../../test/support/fake-clock.js';
import {
  PassThroughUnitOfWork,
  type CallLog,
} from '../../../test/support/identity-fakes.js';
import { Outbox, type NewOutboxEvent } from '../../common/outbox.js';
import type { TransactionContext } from '../../common/unit-of-work.js';
import {
  GoogleSignInFailedError,
  ThrottledError,
  type CreatedGoogleAccount,
  type GoogleSignIn,
  type PendingGoogleSignIn,
  type RegistrationCredentials,
  type SignedInAccount,
} from '../../modules/identity/contracts/index.js';
import type { WeekCalendar } from '../../modules/weeks/contracts/index.js';
import type { PersonalWorkspaces } from '../../modules/workspaces/contracts/index.js';
import { ContinueWithGoogle } from './continue-with-google.js';

const NOW = new Date('2026-01-01T00:00:00.000Z');
const PENDING = { token: 'pending' } as unknown as PendingGoogleSignIn;
const times = {
  createdAt: NOW,
  absoluteExpiresAt: new Date('2026-01-31T00:00:00.000Z'),
  lastActivityAt: NOW,
};
const KNOWN: SignedInAccount = {
  userId: 'user-known',
  session: {
    sessionId: 'session-2',
    generation: 4,
    refreshToken: 'refresh-known',
    times,
  },
};
const CREATED: CreatedGoogleAccount = {
  userId: 'user-new',
  timeZone: 'Asia/Tokyo',
  session: {
    sessionId: 'session-1',
    generation: 0,
    refreshToken: 'refresh-new',
    times,
  },
};
const LINKED: SignedInAccount = {
  userId: 'user-linked',
  session: {
    sessionId: 'session-3',
    generation: 9,
    refreshToken: 'refresh-linked',
    times,
  },
};
const CREDENTIALS: RegistrationCredentials = {
  accessToken: 'access',
  accessTokenExpiresAt: new Date('2026-01-01T00:15:00.000Z'),
  refreshToken: 'refresh',
  sessionExpiresAt: times.absoluteExpiresAt,
};
const COMMAND = {
  code: 'google-code',
  codeVerifier: 'v'.repeat(43),
  nonce: 'n'.repeat(22),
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
  const google = {
    begin: vi.fn((_command: unknown) => {
      log.push('begin');
      return Promise.resolve(PENDING);
    }),
    signInKnown: vi.fn(
      (
        _pending: PendingGoogleSignIn,
        _now: Date,
        _tx: TransactionContext,
      ): Promise<SignedInAccount | null> => {
        log.push('signInKnown');
        return Promise.resolve(null);
      },
    ),
    link: vi.fn(
      (
        _pending: PendingGoogleSignIn,
        _now: Date,
        _tx: TransactionContext,
      ): Promise<SignedInAccount | null> => {
        log.push('link');
        return Promise.resolve(null);
      },
    ),
    create: vi.fn(
      (
        _pending: PendingGoogleSignIn,
        _details: unknown,
        _tx: TransactionContext,
      ): Promise<CreatedGoogleAccount> => {
        log.push('create');
        return Promise.resolve(CREATED);
      },
    ),
    issueCredentials: vi.fn(
      (
        _account: SignedInAccount,
        _now: Date,
      ): Promise<RegistrationCredentials> => {
        log.push('issueCredentials');
        return Promise.resolve(CREDENTIALS);
      },
    ),
    abandon: vi.fn((_pending: PendingGoogleSignIn) => {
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
  const clock = new FakeClock(NOW);
  const now = vi.spyOn(clock, 'now');
  const workflow = new ContinueWithGoogle(
    new PassThroughUnitOfWork(log),
    clock,
    google as unknown as GoogleSignIn,
    workspaces as unknown as PersonalWorkspaces,
    weeks as unknown as WeekCalendar,
    outbox,
  );
  return { log, google, workspaces, weeks, outbox, now, workflow };
}

describe('ContinueWithGoogle.execute (AGENTS.md §3.9, §3.10)', () => {
  it('creates a new account: begin, then one transaction with the lookup, create, workspace and event, then the credentials after commit (AC-2)', async () => {
    const { log, workflow } = setup();

    const result = await workflow.execute(COMMAND);

    expect(log).toEqual([
      'begin',
      'uow.begin',
      'signInKnown',
      'link',
      'create',
      'createPersonal',
      'startHistory',
      'enqueue',
      'uow.commit',
      'issueCredentials',
    ]);
    expect(result).toEqual({
      userId: 'user-new',
      isNewAccount: true,
      credentials: CREDENTIALS,
    });
  });

  it('signs a known account in without creating a workspace or an event (AC-1)', async () => {
    const { log, google, workflow } = setup();
    google.signInKnown.mockResolvedValueOnce(KNOWN);

    const result = await workflow.execute(COMMAND);

    expect(log).toEqual([
      'begin',
      'uow.begin',
      'uow.commit',
      'issueCredentials',
    ]);
    expect(google.create).not.toHaveBeenCalled();
    expect(google.link).not.toHaveBeenCalled();
    expect(result).toEqual({
      userId: 'user-known',
      isNewAccount: false,
      credentials: CREDENTIALS,
    });
    expect(google.issueCredentials).toHaveBeenCalledExactlyOnceWith(KNOWN, NOW);
  });

  it('passes the command on and shares one transaction and one instant (AC-2, AC-5)', async () => {
    const { google, workspaces, outbox, now, workflow } = setup();

    await workflow.execute(COMMAND);

    expect(google.begin).toHaveBeenCalledExactlyOnceWith({
      code: COMMAND.code,
      codeVerifier: COMMAND.codeVerifier,
      nonce: COMMAND.nonce,
      clientKey: COMMAND.clientKey,
    });
    const [knownPending, knownNow, tx] = google.signInKnown.mock.calls[0]!;
    expect(knownPending).toBe(PENDING);
    expect(knownNow).toEqual(NOW);
    const [createPending, details, createTx] = google.create.mock.calls[0]!;
    expect(createPending).toBe(PENDING);
    expect(details).toEqual({ timeZone: 'Europe/Kyiv', now: NOW });
    expect(createTx).toBe(tx);
    expect(workspaces.createPersonal).toHaveBeenCalledExactlyOnceWith(
      'user-new',
      tx,
    );
    expect(outbox.events).toHaveLength(1);
    expect(outbox.events[0]!.tx).toBe(tx);
    expect(google.issueCredentials).toHaveBeenCalledExactlyOnceWith(
      CREATED,
      NOW,
    );
    expect(now).toHaveBeenCalledTimes(1);
  });

  it('takes the instant once, after begin (AC-5)', async () => {
    const { google, now, workflow } = setup();
    let callsWhenBeginRan = -1;
    google.begin.mockImplementationOnce(() => {
      callsWhenBeginRan = now.mock.calls.length;
      return Promise.resolve(PENDING);
    });

    await workflow.execute(COMMAND);

    expect(callsWhenBeginRan).toBe(0);
    expect(now).toHaveBeenCalledTimes(1);
  });

  it('starts the timezone history once, with the new Workspace, the zone create returned, the workflow instant and the same transaction (US-03-11-api AC-2)', async () => {
    const { google, weeks, workflow } = setup();

    await workflow.execute({ ...COMMAND, timeZone: 'Europe/Kyiv' });

    const tx = google.create.mock.calls[0]![2];
    expect(weeks.startHistory).toHaveBeenCalledExactlyOnceWith(
      'workspace-1',
      'Asia/Tokyo',
      NOW,
      tx,
    );
  });

  it('does not start a history when a known sub signs in (US-03-11-api AC-2)', async () => {
    const { google, weeks, workflow } = setup();
    google.signInKnown.mockResolvedValueOnce(KNOWN);

    await workflow.execute(COMMAND);

    expect(weeks.startHistory).not.toHaveBeenCalled();
  });

  it('does not start a history when an existing account is linked (US-03-11-api AC-2)', async () => {
    const { google, weeks, workflow } = setup();
    google.link.mockResolvedValueOnce(LINKED);

    await workflow.execute(COMMAND);

    expect(weeks.startHistory).not.toHaveBeenCalled();
  });

  it('enqueues identity.user_registered with only the user id and the locale (AC-2)', async () => {
    const { outbox, workflow } = setup();

    await workflow.execute(COMMAND);

    expect(outbox.events[0]!.event).toEqual({
      type: 'identity.user_registered',
      ids: { userId: 'user-new' },
      locale: 'uk',
    });
  });

  it.each([42, null, undefined, {}])(
    'passes a non-string locale %j on as undefined (AC-2)',
    async (locale) => {
      const { outbox, workflow } = setup();

      await workflow.execute({ ...COMMAND, locale });

      expect(outbox.events).toHaveLength(1);
      expect(outbox.events[0]!.event.locale).toBeUndefined();
    },
  );

  it('passes a string locale on unchanged for the outbox to normalize (AC-2)', async () => {
    const { outbox, workflow } = setup();

    await workflow.execute({ ...COMMAND, locale: 'fr' });

    expect(outbox.events[0]!.event.locale).toBe('fr');
  });

  it('rethrows a throttle refusal from begin without a transaction or an abandon (AC-5)', async () => {
    const { log, google, workflow } = setup();
    const refusal = new ThrottledError('client', 11, 30);
    google.begin.mockRejectedValueOnce(refusal);

    await expect(workflow.execute(COMMAND)).rejects.toBe(refusal);

    expect(log).toEqual([]);
    expect(google.abandon).not.toHaveBeenCalled();
  });

  it('rethrows an unexpected begin error without a transaction or an abandon (AC-5)', async () => {
    const { log, google, workflow } = setup();
    const failure = new Error('begin failed');
    google.begin.mockRejectedValueOnce(failure);

    await expect(workflow.execute(COMMAND)).rejects.toBe(failure);

    expect(log).toEqual([]);
    expect(google.abandon).not.toHaveBeenCalled();
  });

  it.each([
    'signInKnown',
    'link',
    'create',
    'createPersonal',
    'startHistory',
    'enqueue',
  ])(
    'abandons the reservation once and rethrows the same error when %s fails (AC-5)',
    async (step) => {
      const { google, workspaces, weeks, outbox, workflow } = setup();
      const failure = new Error(`${step} failed`);
      if (step === 'signInKnown')
        google.signInKnown.mockRejectedValueOnce(failure);
      if (step === 'link') google.link.mockRejectedValueOnce(failure);
      if (step === 'create') google.create.mockRejectedValueOnce(failure);
      if (step === 'createPersonal') {
        workspaces.createPersonal.mockRejectedValueOnce(failure);
      }
      if (step === 'startHistory') {
        weeks.startHistory.mockRejectedValueOnce(failure);
      }
      if (step === 'enqueue') outbox.failure = failure;

      await expect(workflow.execute(COMMAND)).rejects.toBe(failure);

      expect(google.abandon).toHaveBeenCalledExactlyOnceWith(PENDING);
    },
  );

  describe('the link branch (US-01-17-api AC-1)', () => {
    it('links an existing account: begin, then one transaction with the lookup and the link, then the credentials after commit; no workspace, no event (AC-1)', async () => {
      const { log, google, workspaces, outbox, workflow } = setup();
      google.link.mockImplementationOnce(() => {
        log.push('link');
        return Promise.resolve(LINKED);
      });

      const result = await workflow.execute(COMMAND);

      expect(log).toEqual([
        'begin',
        'uow.begin',
        'signInKnown',
        'link',
        'uow.commit',
        'issueCredentials',
      ]);
      expect(google.create).not.toHaveBeenCalled();
      expect(workspaces.createPersonal).not.toHaveBeenCalled();
      expect(outbox.events).toEqual([]);
      expect(result).toEqual({
        userId: 'user-linked',
        isNewAccount: false,
        credentials: CREDENTIALS,
      });
      expect(google.issueCredentials).toHaveBeenCalledExactlyOnceWith(
        LINKED,
        NOW,
      );
    });

    it('gives link the same pending sign-in, instant and transaction as the lookup (AC-1)', async () => {
      const { google, workflow } = setup();
      google.link.mockResolvedValueOnce(LINKED);

      await workflow.execute(COMMAND);

      const [knownPending, knownNow, tx] = google.signInKnown.mock.calls[0]!;
      const [linkPending, linkNow, linkTx] = google.link.mock.calls[0]!;
      expect(linkPending).toBe(knownPending);
      expect(linkNow).toEqual(knownNow);
      expect(linkNow).toEqual(NOW);
      expect(linkTx).toBe(tx);
    });

    it('falls through to create when link answers null (AC-1)', async () => {
      const { log, google, workflow } = setup();

      await workflow.execute(COMMAND);

      expect(log).toContain('link');
      expect(google.create).toHaveBeenCalledOnce();
    });

    it('keeps the reservation when link refuses with already_linked (AC-4)', async () => {
      const { log, google, workspaces, workflow } = setup();
      const refusal = new GoogleSignInFailedError('already_linked');
      google.link.mockRejectedValueOnce(refusal);

      await expect(workflow.execute(COMMAND)).rejects.toBe(refusal);

      expect(google.abandon).not.toHaveBeenCalled();
      expect(google.create).not.toHaveBeenCalled();
      expect(workspaces.createPersonal).not.toHaveBeenCalled();
      expect(log).not.toContain('issueCredentials');
    });
  });

  it('keeps the reservation when the transaction fails with a GoogleSignInFailedError (AC-3, AC-5)', async () => {
    const { log, google, workspaces, workflow } = setup();
    const refusal = new GoogleSignInFailedError('account_exists');
    google.create.mockRejectedValueOnce(refusal);

    await expect(workflow.execute(COMMAND)).rejects.toBe(refusal);

    expect(google.abandon).not.toHaveBeenCalled();
    expect(workspaces.createPersonal).not.toHaveBeenCalled();
    expect(log).not.toContain('issueCredentials');
  });

  it('does not abandon when issuing the token fails after the commit (AC-5)', async () => {
    const { log, google, workflow } = setup();
    const failure = new Error('signing failed');
    google.issueCredentials.mockRejectedValueOnce(failure);

    await expect(workflow.execute(COMMAND)).rejects.toBe(failure);

    expect(log).toContain('uow.commit');
    expect(google.abandon).not.toHaveBeenCalled();
  });
});
