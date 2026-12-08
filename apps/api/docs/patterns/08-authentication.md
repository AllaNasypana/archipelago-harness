# 8. Authentication of protected routes

Settled in US-01-01-api.

- A protected controller's module imports `IdentityModule`. The controller uses
  `@UseGuards(SessionGuard)` and reads the caller with `@CurrentPrincipal()`
  (`{ userId, sessionId }`). Both, and the `AuthenticatedPrincipal` type, come only from
  `modules/identity/contracts/`.
- Inside `identity` itself, controllers import `SessionGuard` and `CurrentPrincipal` from `presentation/` directly; `contracts/` is for other modules (US-01-13-api).
- A session past its 30-day absolute or 7-day idle limit is `401 session_expired`; any other guard
  failure is `401 session_invalid`; invalid wins when both hold (D-01-24, US-01-04-api).
  Authorization of the resource itself is still the owning module's job.
- Session lifetime rules live in the pure `domain/session-lifetime.ts` `sessionState`, never in
  SQL: the adapter reads the session row and the user's `sessionGeneration` with one statement
  and filters by no limit (US-01-04-api).
- An HTTP route that exists only for tests lives in `test/support/` and is never registered in
  `AppModule`.
- Sign-in runs no password verify on a throttled (`429`) attempt; every admitted attempt still runs exactly one verify, against a dummy hash when there is nothing to check (BR-005).
- Ending one session is a conditional write: `SessionRepository.revoke({ sessionId, currentHash, now })` sets only `revokedAt` where the id, the current hash and `revokedAt IS NULL` all match, and returns `false` when a concurrent refresh or revoke won. The use case revokes only a session that `sessionState` calls `active`, so an expired row is never stamped. A revoked row is already `invalid`, so the guard and refresh need no change. Sign-out never bumps `sessionGeneration`; that is only for revoking every session (ADR-010, US-01-05-api).
- A new user's first session carries `generation 0` (`users.session_generation` starts at 0, ADR-010), so `AccessTokenIssuer.verify` accepts any integer `gen >= 0`; revocation stays the guard's equality check against the session row and the user's current generation (US-01-03-api).
- Revoking every session of an account (sign-in, password reset) bumps `users.session_generation` and calls `SessionRepository.revokeOpen(userId, now, tx)` in the same transaction as the change that causes it; a password reset issues no session (ADR-010, US-01-10-api).
- A use case that touches Workspace data resolves it inside its Unit of Work with `CallerWorkspace.of(principal.userId, tx)` from `workspaces/contracts`. No Workspace id is accepted from the request. A missing membership is `MembershipMissingError` → `500` (ADR-011, US-02-01-api).
- A Workspace resource by ID is loaded by ID only (no Workspace or archive filter), then passed to `assertWorkspaceResource({ resourceType, resource: { id, ownerWorkspaceId } | null, caller })` from `workspaces/contracts`, also inside a write's transaction before it changes anything. No row → `WorkspaceResourceNotFoundError` → `404 <resource>_not_found`. Another Workspace → one `warn` `workspace resource access refused` from the helper, then `WorkspaceAccessDeniedError` → `403 forbidden`, mapped with `ApiErrorException` in the module's `presentation/`. A new resource type adds its member to `WorkspaceResourceType` (ADR-011, US-02-03-api).
- A reference to another module's parent, in a create request or in a mutation of an existing child that the parent's state can refuse, is resolved through the owner's contract inside the mutating Unit of Work (`lockForNewChild` for a new Goal, `lockOfChild` for an edit, US-03-06-api). The contract reads the parent row `FOR SHARE`, then calls `assertWorkspaceResource`, then returns the state the creator checks. A concurrent state transition (Archive) therefore serializes with the child's insert (D-03-14, `ProjectReferences.lockForNewChild`, US-03-01-api). A read that shows the parent's state next to its child (Goal Details) calls a non-locking method of the same contract in the read's Unit of Work, which still runs `assertWorkspaceResource` and returns a plain read model (`ProjectReferences.summaryOf`, US-03-02-api). A reference to a child whose parent's state can also refuse (a Goal under a Project) loads the child unlocked by ID, runs `assertWorkspaceResource`, locks the parent through the parent's contract (`lockOfChild`), then re-reads the child `FOR SHARE` and checks parent state before child state. This keeps the parent-then-child lock order of the child's transitions (`GoalReferences`, US-04-03-api).
