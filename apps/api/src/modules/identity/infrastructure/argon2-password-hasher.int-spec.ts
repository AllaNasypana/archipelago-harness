import { Argon2PasswordHasher } from './argon2-password-hasher.js';

const CURRENT = { memoryKib: 19456, timeCost: 2, parallelism: 1 };

describe('Argon2PasswordHasher (ADR-009)', () => {
  let hasher: Argon2PasswordHasher;

  beforeAll(async () => {
    hasher = await Argon2PasswordHasher.create(CURRENT);
  });

  it('hashes to an argon2id PHC string with the configured parameters (AC-2)', async () => {
    const hash = await hasher.hash('correct horse');

    expect(hash).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
  });

  it('verifies the right password and refuses a wrong one (AC-2)', async () => {
    const hash = await hasher.hash('correct horse');

    await expect(hasher.verify(hash, 'correct horse')).resolves.toBe(true);
    await expect(hasher.verify(hash, 'wrong horse')).resolves.toBe(false);
  });

  it.each(['  Abcdef1!  ', 'пароль 🔑', ' ', 'x'])(
    'round-trips the password %j unchanged, with no trimming or normalization (AC-5)',
    async (password) => {
      const hash = await hasher.hash(password);

      await expect(hasher.verify(hash, password)).resolves.toBe(true);
      await expect(hasher.verify(hash, `${password} `)).resolves.toBe(false);
    },
  );

  it('exposes a dummy hash that is argon2id and matches nothing (AC-2, C1)', async () => {
    expect(hasher.dummyHash).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
    await expect(hasher.verify(hasher.dummyHash, 'anything')).resolves.toBe(
      false,
    );
    await expect(hasher.verify(hasher.dummyHash, '')).resolves.toBe(false);
  });

  it('needs no rehash for a hash made with the current parameters (AC-2)', async () => {
    expect(hasher.needsRehash(await hasher.hash('x'))).toBe(false);
  });

  it('needs a rehash for a hash made with a lower time cost (AC-2)', async () => {
    const weaker = await Argon2PasswordHasher.create({
      ...CURRENT,
      timeCost: 1,
    });

    expect(hasher.needsRehash(await weaker.hash('x'))).toBe(true);
  });

  it.each([
    '',
    'not-a-hash',
    '$argon2id$garbage',
    '$argon2id$v=19$m=19456,t=2,p=1$bad$bad',
  ])(
    'answers false, never throws, for the malformed stored hash %j (AC-2)',
    async (stored) => {
      await expect(hasher.verify(stored, 'x')).resolves.toBe(false);
    },
  );
});
