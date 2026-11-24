import { randomBytes } from 'node:crypto';
import * as argon2 from 'argon2';
import { PasswordHasher } from '../application/password-hasher.js';

export interface Argon2Params {
  memoryKib: number;
  timeCost: number;
  parallelism: number;
}

/** Argon2id with the configured costs (ADR-009). */
export class Argon2PasswordHasher extends PasswordHasher {
  private constructor(
    private readonly options: argon2.HashOptions,
    readonly dummyHash: string,
  ) {
    super();
  }

  static async create(params: Argon2Params): Promise<Argon2PasswordHasher> {
    const options = {
      type: argon2.argon2id,
      hashLength: 32,
      memoryCost: params.memoryKib,
      timeCost: params.timeCost,
      parallelism: params.parallelism,
    } as const;
    const dummyHash = await argon2.hash(
      randomBytes(32).toString('base64url'),
      options,
    );
    return new Argon2PasswordHasher(options, dummyHash);
  }

  hash(password: string): Promise<string> {
    return argon2.hash(password, this.options);
  }

  async verify(hash: string, password: string): Promise<boolean> {
    try {
      return await argon2.verify(hash, password);
    } catch {
      return false;
    }
  }

  needsRehash(hash: string): boolean {
    return argon2.needsRehash(hash, this.options);
  }
}
