export abstract class ThrottleKeyHasher {
  /** Keyed hash as 64 lowercase hex characters. */
  abstract hash(value: string): string;
}
