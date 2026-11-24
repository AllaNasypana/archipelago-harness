# ADR-009 — Password hashing

- **Status:** Accepted (2026-11-13)
- **Deciders:** project owner
- **Related:** AGENTS.md §7 ("adaptive password hashes, algorithm and parameters per the approved
  ADR"); EPIC-01 §7.2, §9.5; BRD BR-002 (8–128 characters), BR-005; ADR-007 (logging);
  EPIC-01 backlog Open questions (first needed by US-01-01-api; later US-01-03-api,
  US-01-10-api)

## Context

US-01-01-api stores and verifies the first password hashes; registration, password reset and
change password follow. The epic names Argon2id as an example and leaves algorithm and parameters
to an ADR. The MVP runs on a single VPS (AGENTS.md §2) for about 20–100 users, so a hash may take
tens of milliseconds without harm, while login abuse is limited separately (US-01-12-api).

## Options

|       | Option                                   | For                                                               | Against                                             |
| ----- | ---------------------------------------- | ----------------------------------------------------------------- | --------------------------------------------------- |
| **A** | Argon2id (`argon2` npm, prebuilt binary) | Current OWASP first choice; memory-hard; PHC string; rehash check | Native dependency                                   |
| **B** | scrypt (Node `crypto`, no dependency)    | No dependency                                                     | Own PHC-style encoding and rehash logic to maintain |
| **C** | bcrypt                                   | Widely known                                                      | 72-byte input limit below BR-002's 128 characters   |

## Decision

**Option A — Argon2id with the `argon2` package** (exact version pinned in the first story's
plan).

- **Parameters** (OWASP minimum for Argon2id): memory 19 MiB (`memoryCost: 19456` KiB),
  `timeCost: 2`, `parallelism: 1`, 16-byte random salt, 32-byte hash. They come from validated
  configuration with these values as defaults, so they can be raised without a code change.
- **Storage:** the encoded PHC string (`$argon2id$v=19$m=…,t=…,p=…$salt$hash`) in one nullable
  column of the identity account; `null` means "no password" (e.g. Google-only, GOOG-08). The
  password itself is never stored, logged, returned or sent anywhere (NFR-004, ADR-007).
- **Port:** a `PasswordHasher` port in `identity` (`hash(password)`, `verify(hash, password)`,
  `needsRehash(hash)`); the domain never imports `argon2`. Tests may use a fast fake; one
  integration test runs the real adapter.
- **Rehash on sign-in:** after a successful verification, if `needsRehash` reports older
  parameters, the new hash is stored in the same request.
- **Dummy verification (BR-005):** the adapter builds one dummy hash with the current parameters
  at startup; a sign-in for an unknown email or an account without a password verifies against it,
  so every failing path costs one verification (US-01-01-api C1).
- **Input:** passwords are hashed as given (no trimming, no Unicode normalization); the length
  limit (BR-002, max 128) is enforced by DTO validation before hashing where a new password is
  set. Sign-in applies no strength rule (PWD-02); how it treats unusual input is the sign-in
  story's spec, not this ADR.

## Consequences

- US-01-01-api adds the dependency, the port, the adapter, configuration and the dummy hash.
- US-01-03-api, US-01-10-api and Change Password reuse the port unchanged.
- Raising parameters later needs only configuration; existing hashes upgrade on next sign-in.
