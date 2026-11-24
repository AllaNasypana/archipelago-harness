export interface GeneratedVerificationToken {
  token: string;
  hash: string;
}

export abstract class EmailVerificationTokenGenerator {
  abstract generate(): GeneratedVerificationToken;
  abstract hash(token: string): string;
}
