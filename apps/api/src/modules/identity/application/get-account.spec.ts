import {
  FakeAccountRepository,
  PassThroughUnitOfWork,
  type CallLog,
} from '../../../../test/support/identity-fakes.js';
import { SessionInvalidError } from '../domain/errors.js';
import { GetAccount } from './get-account.js';

function setup() {
  const log: CallLog = [];
  const accounts = new FakeAccountRepository(log);
  const useCase = new GetAccount(new PassThroughUnitOfWork(log), accounts);
  return { log, accounts, useCase };
}

const verifiedAt = new Date('2026-01-01T00:00:00.000Z');

describe('GetAccount', () => {
  it.each([
    ['null (Unverified)', null, false],
    ['a date (Verified)', verifiedAt, true],
  ])(
    'reports emailVerified from emailVerifiedAt %s (AC-3)',
    async (_name, emailVerifiedAt, emailVerified) => {
      const { accounts, useCase } = setup();
      accounts.profiles['user-1'] = {
        fullName: 'Ада Lovelace',
        email: 'Mixed.Case@Example.com',
        emailVerifiedAt,
      };

      await expect(useCase.execute('user-1')).resolves.toEqual({
        fullName: 'Ада Lovelace',
        email: 'Mixed.Case@Example.com',
        emailVerified,
      });
    },
  );

  it('looks the account up by the given user id in one transaction (AC-3)', async () => {
    const { log, accounts, useCase } = setup();
    accounts.profiles['user-1'] = {
      fullName: 'A',
      email: 'a@example.com',
      emailVerifiedAt: null,
    };
    accounts.profiles['user-2'] = {
      fullName: 'B',
      email: 'b@example.com',
      emailVerifiedAt: null,
    };

    await useCase.execute('user-2');

    expect(accounts.profileLookups).toEqual(['user-2']);
    expect(log).toEqual(['uow.begin', 'findAccount', 'uow.commit']);
  });

  it('rejects with SessionInvalidError when the user row does not exist (AC-6)', async () => {
    const { useCase } = setup();

    await expect(useCase.execute('missing')).rejects.toBeInstanceOf(
      SessionInvalidError,
    );
  });
});
